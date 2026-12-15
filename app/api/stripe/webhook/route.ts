import { NextRequest, NextResponse } from "next/server";
import Stripe from "stripe";
import { getAdminDb } from "@/lib/admin-firestore";

export const dynamic = 'force-dynamic';

// Period end lives on the subscription ITEM in newer Stripe API versions
// (top-level on older ones). Probe both so either shape works.
function subscriptionPeriodEnd(
  sub: Stripe.Subscription | Stripe.Response<Stripe.Subscription>
): number | null {
  const item = sub.items?.data?.[0] as { current_period_end?: number | null } | undefined;
  const legacy = (sub as unknown as { current_period_end?: number | null }).current_period_end;
  return item?.current_period_end ?? legacy ?? null;
}

// Server-authoritative subscription write (spec §5.6) — the ONLY writer
// besides /api/ios/entitlements; clients lost write access in Task 6.
// renewalDate is the subscription's REAL current_period_end when the
// caller has it (weekly ≠ annual); +30d is only the defensive fallback.
async function writeSubscription(
  subscriptionId: string,
  uid: string,
  planId: string,
  active: boolean,
  renewalDate?: string | null
): Promise<void> {
  const renewal =
    renewalDate ?? new Date(Date.now() + 30 * 24 * 60 * 60 * 1000).toISOString();
  const db = await getAdminDb();
  // Nested map, NOT dotted field names: the Admin SDK treats
  // `subscriptions.${planId}.active` as a LITERAL flat field name, while
  // every reader (web client, /api/ios/entitlements checks, budget
  // resolution) expects a nested subscriptions map — dotted writes were
  // invisible (verified on prod 2026-11-04: users doc carried flat
  // "subscriptions.x.active" keys and data.subscriptions stayed undefined).
  // set + merge deep-merges the map, so other plans' entries survive.
  await db.collection("users").doc(uid).set(
    {
      subscriptions: {
        [planId]: {
          active,
          ...(active && { renewalDate: renewal }),
        },
      },
    },
    { merge: true }
  );
  console.log(`Subscription ${subscriptionId} → users/${uid}.${planId}.active=${active}`);
}

// Stripe webhook handler for subscription events
export async function POST(request: NextRequest) {
  const stripeSecretKey = process.env.STRIPE_SECRET_KEY;
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;

  if (!stripeSecretKey || !webhookSecret) {
    if (process.env.NODE_ENV === "production") {
      console.error("Stripe webhook secret missing in production — refusing to ACK");
      return NextResponse.json({ error: "Webhook misconfigured" }, { status: 500 });
    }
    console.log("Stripe not configured (dev), skipping webhook");
    return NextResponse.json({ received: true });
  }

  try {
    const stripe = new Stripe(stripeSecretKey);
    const body = await request.text();
    const signature = request.headers.get("stripe-signature");
    if (!signature) {
      return NextResponse.json({ error: "Missing signature" }, { status: 400 });
    }

    let event;
    try {
      event = stripe.webhooks.constructEvent(body, signature, webhookSecret);
    } catch (err: any) {
      console.error("Webhook signature verification failed:", err.message);
      return NextResponse.json({ error: "Invalid signature" }, { status: 400 });
    }

    // Handle the event
    switch (event.type) {
      case "checkout.session.completed": {
        const session = event.data.object as Stripe.Checkout.Session;
        const uid = session.metadata?.uid;
        const planId = session.metadata?.planId;
        if (!uid || !planId || !session.subscription) {
          console.error("Webhook: session missing uid/planId/subscription", session.id);
          break;
        }
        // Map subscription → uid so lifecycle events resolve the account.
        const db = await getAdminDb();
        await db.collection("stripeSubscriptions").doc(String(session.subscription)).set(
          { uid, planId, updatedAt: new Date().toISOString() },
          { merge: true }
        );
        // Real period end from the subscription itself (weekly vs annual).
        let periodEnd: number | null = null;
        try {
          const sub = await stripe.subscriptions.retrieve(String(session.subscription));
          periodEnd = subscriptionPeriodEnd(sub);
        } catch {
          // writeSubscription falls back to +30d
        }
        await writeSubscription(
          String(session.subscription),
          uid,
          planId,
          true,
          periodEnd ? new Date(periodEnd * 1000).toISOString() : null
        );
        break;
      }
      case "customer.subscription.updated":
      case "customer.subscription.deleted": {
        const subscription = event.data.object as Stripe.Subscription;
        const db = await getAdminDb();
        const mapping = await db
          .collection("stripeSubscriptions")
          .doc(subscription.id)
          .get();
        const { uid, planId } = mapping.data() ?? {};
        if (!uid || !planId) {
          console.log("Webhook: no mapping for subscription", subscription.id);
          break;
        }
        const active =
          event.type === "customer.subscription.updated" &&
          (subscription.status === "active" || subscription.status === "trialing");
        await writeSubscription(
          subscription.id,
          uid,
          planId,
          active,
          (() => {
            const end = subscriptionPeriodEnd(subscription);
            return end ? new Date(end * 1000).toISOString() : null;
          })()
        );
        break;
      }
      case "invoice.payment_failed": {
        const invoice = event.data.object as Stripe.Invoice;
        console.log("Payment failed:", invoice.id);
        break;
      }
      default:
        console.log("Unhandled event type:", event.type);
    }

    return NextResponse.json({ received: true });
  } catch (error: any) {
    console.error("Webhook error:", error);
    return NextResponse.json({ error: error.message }, { status: 500 });
  }
}
