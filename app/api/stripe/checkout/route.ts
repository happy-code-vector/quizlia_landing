import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { verifyIdToken } from "@/lib/token-verify";
import { getAdminDb } from "@/lib/admin-firestore";
import { isSubscriptionEntryActive, type SubscriptionEntry } from "@/lib/quota";
import { SUPPORT_EMAIL } from "@/lib/support";

export const dynamic = 'force-dynamic';

// Stripe checkout session creation
export async function POST(request: NextRequest) {
  try {
    // planId is NEVER taken from the body for the real checkout — the demo
    // branch below is its only consumer (no money moves in demo mode).
    const { priceId, profileId, planId: demoPlanId } = await request.json();

    // Trial length by plan, mirroring the iOS intro offers (7-day trial
    // on both reused annual products; none on weekly).
    const trialDaysByPlan: Record<string, number> = {
      individual_yearly: 7,
      family_yearly: 7,
    };

    // A missing price is a client bug, never a reason to hand out a free
    // "success" redirect: the old demo branch fired on !priceId alone —
    // before any auth check — even with live keys configured.
    if (!priceId) {
      return NextResponse.json({ error: "Missing plan price" }, { status: 400 });
    }

    // Demo mode (no Stripe key) is for local development only. In production
    // it must fail closed instead of simulating a paid checkout.
    const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
    if (!stripeSecretKey) {
      if (process.env.NODE_ENV === "production") {
        console.error("STRIPE_SECRET_KEY missing in production — refusing checkout");
        return NextResponse.json(
          { error: "Checkout is unavailable right now. Please try again later." },
          { status: 503 }
        );
      }
      return NextResponse.json({
        url: `/note/subscription/success?session_id=demo_${Date.now()}&profile_id=${profileId}&plan_id=${demoPlanId}`,
        demo: true,
      });
    }

    // Initialize Stripe
    const stripe = new Stripe(stripeSecretKey);

    // Real checkout requires a verified signed-in user — the webhook
    // writes subscriptions for this uid later (spec §5.6).
    const authHeader = request.headers.get("authorization") || "";
    const idToken = authHeader.startsWith("Bearer ") ? authHeader.slice(7) : null;
    const caller = idToken ? await verifyIdToken(idToken) : null;
    if (!caller) {
      return NextResponse.json({ error: "Sign in required" }, { status: 401 });
    }

    // Derive the plan from the priceId SERVER-SIDE (final-review Critical #1:
    // a client-supplied planId rode unvalidated into the webhook's
    // authoritative write — cheapest-price + family-planId = zero-payment
    // family tier). The body's planId is never trusted.
    const priceToPlan: Record<string, string> = {};
    if (process.env.NEXT_PUBLIC_STRIPE_PRICE_WEEKLY) {
      priceToPlan[process.env.NEXT_PUBLIC_STRIPE_PRICE_WEEKLY] = "weekly";
    }
    if (process.env.NEXT_PUBLIC_STRIPE_PRICE_INDIVIDUAL_YEARLY) {
      priceToPlan[process.env.NEXT_PUBLIC_STRIPE_PRICE_INDIVIDUAL_YEARLY] = "individual_yearly";
    }
    if (process.env.NEXT_PUBLIC_STRIPE_PRICE_FAMILY_YEARLY) {
      priceToPlan[process.env.NEXT_PUBLIC_STRIPE_PRICE_FAMILY_YEARLY] = "family_yearly";
    }
    const planId = priceToPlan[priceId];
    if (!planId) {
      return NextResponse.json({ error: "Unknown price" }, { status: 400 });
    }

    // One subscription per account (agreed 2026-11-09, option 1): refuse a
    // second checkout while any plan is active — the old flow let a paid
    // profile buy Family alongside Weekly/Individual (double billing).
    // Plan changes go through support. This read also feeds the trial
    // dedupe below, so it is fetched once; unlike the old trial-only read
    // (fail-open), a read error now fails CLOSED — checkout must not
    // proceed when the account's subscription status cannot be verified.
    let subs: Record<string, unknown> | undefined;
    try {
      const db = await getAdminDb();
      const snap = await db.collection("users").doc(caller.uid).get();
      subs = (snap.data() as Record<string, unknown> | undefined)?.subscriptions as
        | Record<string, unknown>
        | undefined;
    } catch {
      return NextResponse.json(
        { error: "Could not verify your subscription status. Please try again." },
        { status: 503 }
      );
    }
    const hasActive = Object.values(subs ?? {}).some((s) =>
      isSubscriptionEntryActive(s as SubscriptionEntry | null)
    );
    if (hasActive) {
      return NextResponse.json(
        { error: `You already have an active subscription. To change plans, email ${SUPPORT_EMAIL}.`, support: true },
        { status: 409 }
      );
    }

    // Trial dedupe: Stripe never limits trials per customer — cancel and
    // resubscribe would earn another free week. Any prior subscription
    // footprint on this account drops the trial (annual trials are for
    // first-time buyers only).
    let trialDays = trialDaysByPlan[planId] ?? 0;
    if (trialDays > 0 && subs && Object.values(subs).some((s) => s != null)) {
      trialDays = 0;
    }

    // Allowlist redirect origins to prevent open-redirect phishing via spoofed Origin headers.
    const allowedOrigins = new Set([
      "https://www.quizliai.com",
      "https://quizliai.com",
      ...(process.env.NODE_ENV !== "production" ? ["http://localhost:3000"] : []),
    ]);
    const rawOrigin = request.headers.get("origin") || "";
    const origin = allowedOrigins.has(rawOrigin) ? rawOrigin : "https://www.quizliai.com";

    // 30-second idempotency window prevents duplicate checkout sessions on slow-network double-taps.
    const idempotencyBucket = Math.floor(Date.now() / 30_000);
    const idempotencyKey = `checkout_${caller.uid}_${planId}_${idempotencyBucket}`;

    // Create Stripe checkout session
    const session = await stripe.checkout.sessions.create(
      {
        mode: "subscription",
        line_items: [
          {
            price: priceId,
            quantity: 1,
          },
        ],
        subscription_data: trialDays ? { trial_period_days: trialDays } : undefined,
        success_url: `${origin}/note/subscription/success?session_id={CHECKOUT_SESSION_ID}&profile_id=${profileId}`,
        cancel_url: `${origin}/note?canceled=true`,
        metadata: {
          uid: caller.uid,
          profileId: String(profileId),
          planId,
        },
      },
      { idempotencyKey }
    );

    return NextResponse.json({ url: session.url });
  } catch (error: any) {
    console.error("Stripe checkout error:", error);
    return NextResponse.json(
      { error: error.message || "Failed to create checkout session" },
      { status: 500 }
    );
  }
}
