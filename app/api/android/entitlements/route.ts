import { NextRequest, NextResponse } from "next/server";
import {
  verifyAppCheck,
  appCheckErrorResponse,
  resolveAccountCaller,
  resolveDeviceCaller,
} from "@/lib/caller";
import {
  setDeviceEntitlement,
  syncFreeUsedAcrossLink,
} from "@/lib/devices";
import { getAdminDb } from "@/lib/admin-firestore";
import {
  PLAY_PRODUCT_MAP,
  verifyGooglePlaySubscription,
  playSubscriptionToDeviceEntitlement,
} from "@/lib/play-verify";

export const dynamic = "force-dynamic";

/**
 * Google Play Billing receipt intake + device↔account linking (Android counterpart of /api/ios/entitlements).
 *   signed-out: verify purchaseToken via Google Play Developer API → cache devices/{deviceId}.entitlement
 *   signed-in:  verify purchaseToken → ADMIN-merge users/{uid}.subscriptions.{productField} + link device
 */
export async function POST(request: NextRequest) {
  let body: { purchaseToken?: string; productId?: string };
  try {
    body = await request.json();
  } catch {
    return NextResponse.json(
      { error: { code: 400, message: "Invalid JSON" } },
      { status: 400 }
    );
  }

  const purchaseToken = String(body.purchaseToken ?? "").trim();
  const productId = String(body.productId ?? "").trim();
  if (!purchaseToken || !productId || !PLAY_PRODUCT_MAP[productId]) {
    return NextResponse.json(
      { error: { code: 400, message: "Missing or invalid purchaseToken / productId" } },
      { status: 400 }
    );
  }

  try {
    await verifyAppCheck(request);
    const account = await resolveAccountCaller(request);
    const device = await resolveDeviceCaller(request);
    if (!account && !device) {
      return NextResponse.json(
        { error: { code: 401, message: "Not authenticated" } },
        { status: 401 }
      );
    }

    const verified = await verifyGooglePlaySubscription(purchaseToken, productId);
    const entitlement = playSubscriptionToDeviceEntitlement(verified);

    if (device) {
      await setDeviceEntitlement(device.deviceId, entitlement);
    }

    if (account) {
      const db = await getAdminDb();
      if (entitlement) {
        await db
          .collection("users")
          .doc(account.uid)
          .set(
            {
              subscriptions: {
                [entitlement.productField]: {
                  active: true,
                  renewalDate: entitlement.expiresAt,
                  platform: "android",
                  ...(entitlement.originalTransactionId && {
                    originalTransactionId: entitlement.originalTransactionId,
                  }),
                },
              },
            },
            { merge: true }
          );
      }
      if (device) {
        await db
          .collection("devices")
          .doc(device.deviceId)
          .set(
            { linkedUid: account.uid, updatedAt: new Date().toISOString() },
            { merge: true }
          );
        await syncFreeUsedAcrossLink(device.deviceId, account.uid);
      }
    }

    const plan = entitlement ? entitlement.plan : "free";
    return NextResponse.json({ plan, linked: !!account });
  } catch (error) {
    const appCheck = appCheckErrorResponse(error);
    if (appCheck) return appCheck;
    console.error("[android-entitlements] error:", error);
    return NextResponse.json(
      { error: { code: 500, message: "Android entitlement sync failed, try again." } },
      { status: 500 }
    );
  }
}
