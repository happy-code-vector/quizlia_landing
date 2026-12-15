import { NextRequest, NextResponse } from "next/server";
import { FieldValue } from "firebase-admin/firestore";
import { resolveCaller } from "@/lib/token-verify";
import { getAdminDb } from "@/lib/admin-firestore";

export const dynamic = 'force-dynamic';

// Server-side promo redemption. The Firestore rules lock the promo grant
// fields (freePlanActive & co.) to Admin-SDK-only writes — a client writing
// its own grant was one devtools edit away from a free Pro month. Same
// validation semantics as the old client path (lib/firebaseSubscription
// applyPromoCode): code doc exists, isActive, unexpired, one redemption
// per user in usersUsed. Admin SDK bypasses rules, so the grant sticks.
// Caller resolution accepts the web's Bearer ID token or the iOS proxy's
// X-Firebase-Refresh header (same as every /api/ios route).
export async function POST(request: NextRequest) {
  const caller = await resolveCaller(
    request.headers.get("authorization") || "",
    request.headers.get("x-firebase-refresh")
  );
  if (!caller) {
    return NextResponse.json({ success: false, reason: "not_signed_in", message: "Sign in to redeem a promo code." });
  }

  const body = await request.json().catch(() => ({}));
  const code = String(body?.code ?? "").trim().toUpperCase();
  if (!code) {
    return NextResponse.json({ success: false, reason: "empty", message: "Enter a promo code." });
  }

  try {
    const db = await getAdminDb();

    // Brute-force dam: 20 code attempts per signed-in caller per hour.
    // Counts every attempt (hit or miss) so guessing cannot run hot.
    const attemptRef = db.collection("promoAttempts").doc(caller.uid);
    const attemptSnap = await attemptRef.get();
    const attempt = attemptSnap.data() ?? {};
    const windowStart = typeof attempt.windowStart === "string" ? Date.parse(attempt.windowStart) : 0;
    const inWindow = Date.now() - windowStart < 3_600_000;
    if (inWindow && (attempt.attempts ?? 0) >= 20) {
      return NextResponse.json({ success: false, reason: "rate_limited", message: "Too many attempts. Try again later." }, { status: 429 });
    }
    await attemptRef.set(
      {
        attempts: inWindow ? (attempt.attempts ?? 0) + 1 : 1,
        ...(inWindow ? {} : { windowStart: new Date().toISOString() }),
      },
      { merge: true }
    );

    const codeRef = db.collection("promoCodes").doc(code);
    const userRef = db.collection("users").doc(caller.uid);

    // Atomic transaction prevents concurrent double-redemption and array clobbering.
    const outcome = await db.runTransaction(async (tx) => {
      const codeSnap = await tx.get(codeRef);
      if (!codeSnap.exists) {
        return { success: false, reason: "invalid", message: "Invalid promo code." };
      }
      const data = codeSnap.data() ?? {};
      if (data.isActive !== true) {
        return { success: false, reason: "inactive", message: "This promo code is no longer active." };
      }
      const expiration = typeof data.expirationDate === "string" ? new Date(data.expirationDate) : null;
      if (!expiration || expiration < new Date()) {
        return { success: false, reason: "expired", message: "This promo code has expired." };
      }
      const usersUsed: string[] = Array.isArray(data.usersUsed) ? data.usersUsed : [];
      if (usersUsed.includes(caller.uid)) {
        return { success: false, reason: "already_used", message: "You have already used this promo code." };
      }

      // Grant one free month. getFirebaseSubscription reads freePlanActive +
      // freePlanExpiresAt (both Timestamp and ISO-string shapes parse there).
      const now = new Date();
      const expiryDate = new Date(now);
      expiryDate.setMonth(expiryDate.getMonth() + 1);

      tx.update(codeRef, { usersUsed: FieldValue.arrayUnion(caller.uid) });
      tx.set(
        userRef,
        {
          promoApplied: code,
          promoAppliedAt: now.toISOString(),
          promoExpiresAt: expiryDate.toISOString(),
          freePlanActive: true,
          freePlanExpiresAt: expiryDate.toISOString(),
        },
        { merge: true }
      );
      return { success: true, reason: "ok", message: "Promo code applied! You have 1 month of Pro access." };
    });

    return NextResponse.json(outcome);
  } catch (error: any) {
    console.error("Promo redemption error:", error?.message ?? error);
    return NextResponse.json({ success: false, reason: "error", message: "Failed to apply promo code" });
  }
}
