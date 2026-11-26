import { NextRequest, NextResponse } from "next/server";
import {
  verifyAppCheck,
  appCheckErrorResponse,
  resolveAccountCaller,
  resolveDeviceCaller,
} from "@/lib/caller";
import { setDeviceEntitlement, syncFreeUsedAcrossLink, type DeviceEntitlement } from "@/lib/devices";
import { getAdminDb } from "@/lib/admin-firestore";
import type { PlanKind } from "@/lib/quota";

export const dynamic = "force-dynamic";

const ANDROID_PACKAGE_NAME = "com.artcbrands.quizliai";

const PLAY_PRODUCT_MAP: Record<string, { plan: "individual" | "family"; productField: string }> = {
  quizliai_family_yearly: { plan: "family", productField: "family_yearly" },
  quizliai_individual_yearly: { plan: "individual", productField: "individual_yearly" },
  quizliai_weekly: { plan: "individual", productField: "weekly" },
};

async function verifyGooglePlaySubscription(
  purchaseToken: string,
  productId: string
): Promise<{
  active: boolean;
  plan: "individual" | "family";
  productField: string;
  productId: string;
  transactionId: string;
  expiryTime?: string;
} | null> {
  const mapped = PLAY_PRODUCT_MAP[productId];
  if (!mapped) return null;

  const accessToken = process.env.GOOGLE_PLAY_ACCESS_TOKEN;
  // Use Google Play Developer API v3 (subscriptionsv2) when a service account / OAuth token is available.
  // If GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is configured, mint an OAuth2 access token via google-auth-library
  // or firebase-admin's credential; otherwise fail closed in production.
  let bearer = accessToken || "";
  if (!bearer && process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON) {
    try {
      const { cert } = await import("firebase-admin/app");
      const parsed = JSON.parse(process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON);
      const tokenResp = await cert(parsed).getAccessToken();
      bearer = tokenResp.access_token;
    } catch (err) {
      console.error("[android-entitlements] failed to obtain Play Developer API token:", err);
      return null;
    }
  }
  if (!bearer) {
    console.error("[android-entitlements] GOOGLE_PLAY_SERVICE_ACCOUNT_JSON not configured");
    return null;
  }

  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    ANDROID_PACKAGE_NAME
  )}/purchases/subscriptionsv2/tokens/${encodeURIComponent(purchaseToken)}`;

  const resp = await fetch(url, {
    headers: { Authorization: `Bearer ${bearer}` },
    signal: AbortSignal.timeout(10_000),
  });
  if (!resp.ok) {
    console.warn(`[android-entitlements] Play API returned ${resp.status}`);
    return null;
  }

  const data = (await resp.json()) as {
    subscriptionState?: string;
    latestOrderId?: string;
    lineItems?: Array<{ productId?: string; expiryTime?: string }>;
  };

  const activeStates = new Set([
    "SUBSCRIPTION_STATE_ACTIVE",
    "SUBSCRIPTION_STATE_IN_GRACE_PERIOD",
  ]);
  const isActive = Boolean(data.subscriptionState && activeStates.has(data.subscriptionState));
  const lineItem = data.lineItems?.find((item) => item.productId === productId) ?? data.lineItems?.[0];
  const resolvedProductId = lineItem?.productId || productId;
  const resolvedProduct = PLAY_PRODUCT_MAP[resolvedProductId] ?? mapped;

  return {
    active: isActive,
    plan: resolvedProduct.plan,
    productField: resolvedProduct.productField,
    productId: resolvedProductId,
    transactionId: data.latestOrderId || purchaseToken.slice(0, 64),
    expiryTime: lineItem?.expiryTime,
  };
}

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
    return NextResponse.json({ error: { code: 400, message: "Invalid JSON" } }, { status: 400 });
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
      return NextResponse.json({ error: { code: 401, message: "Not authenticated" } }, { status: 401 });
    }

    const verified = await verifyGooglePlaySubscription(purchaseToken, productId);
    const expiresAt =
      verified?.expiryTime ??
      new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString();
    const entitlement: DeviceEntitlement | null =
      verified && verified.active
        ? {
            plan: verified.plan,
            productField: verified.productField,
            productId: verified.productId,
            transactionId: verified.transactionId,
            expiresAt,
            renewalDate: expiresAt,
            verifiedAt: new Date().toISOString(),
          }
        : null;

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
          .set({ linkedUid: account.uid, updatedAt: new Date().toISOString() }, { merge: true });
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
