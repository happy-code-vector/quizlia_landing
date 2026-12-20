// Google Play Developer API v3 (subscriptionsv2) verifier for QuizliAI Android.
//
// Mints an RS256 OAuth2 access token directly via Node's built-in `node:crypto`
// scoped explicitly to `https://www.googleapis.com/auth/androidpublisher` (avoiding
// firebase-admin's credential token, which lacks the androidpublisher scope and
// fails with 403 Insufficient Permission, and avoiding extra external packages
// that break Netlify's inline webpack bundle).

import { createHash, createSign } from "node:crypto";
import type { DeviceEntitlement } from "@/lib/devices";

export const ANDROID_PACKAGE_NAME = "com.artcbrands.quizliai";
export const ANDROID_PUBLISHER_SCOPE =
  "https://www.googleapis.com/auth/androidpublisher";
const DEFAULT_TOKEN_URI = "https://oauth2.googleapis.com/token";

export const PLAY_PRODUCT_MAP: Record<
  string,
  { plan: "individual" | "family"; productField: string }
> = {
  quizliai_family_yearly: { plan: "family", productField: "family_yearly" },
  quizliai_individual_yearly: {
    plan: "individual",
    productField: "individual_yearly",
  },
  quizliai_weekly: { plan: "individual", productField: "weekly" },
};

const ACTIVE_SUBSCRIPTION_STATES = new Set([
  "SUBSCRIPTION_STATE_ACTIVE",
  "SUBSCRIPTION_STATE_IN_GRACE_PERIOD",
]);

export interface ServiceAccountCredentials {
  client_email: string;
  private_key: string;
  token_uri?: string;
}

export interface VerifiedPlaySubscription {
  active: boolean;
  plan: "individual" | "family";
  productField: string;
  productId: string;
  transactionId: string;
  originalTransactionId: string;
  expiryTime?: string;
}

interface CachedToken {
  accessToken: string;
  expiresAtMs: number;
}

const tokenCache = new Map<string, CachedToken>();

/** Test hook to isolate cached OAuth tokens across test cases. */
export function clearPlayTokenCache(): void {
  tokenCache.clear();
}

function base64UrlEncode(input: string | Buffer): string {
  return Buffer.from(input)
    .toString("base64")
    .replace(/\+/g, "-")
    .replace(/\//g, "_")
    .replace(/=+$/g, "");
}

/**
 * Builds a signed RS256 OAuth2 JWT assertion for Google Play Developer API.
 * Exported for unit testing.
 */
export function buildServiceAccountJwt(
  creds: ServiceAccountCredentials,
  nowSec = Math.floor(Date.now() / 1000)
): string {
  const tokenUri = creds.token_uri || DEFAULT_TOKEN_URI;
  const header = { alg: "RS256", typ: "JWT" };
  const payload = {
    iss: creds.client_email,
    sub: creds.client_email,
    scope: ANDROID_PUBLISHER_SCOPE,
    aud: tokenUri,
    iat: nowSec,
    exp: nowSec + 3600,
  };
  const signingInput = `${base64UrlEncode(JSON.stringify(header))}.${base64UrlEncode(
    JSON.stringify(payload)
  )}`;
  const signer = createSign("RSA-SHA256");
  signer.update(signingInput);
  signer.end();
  const signature = signer.sign(creds.private_key);
  return `${signingInput}.${base64UrlEncode(signature)}`;
}

/**
 * Resolves raw service-account JSON for minting an `androidpublisher`-scoped
 * OAuth2 token. Prefers an explicit override or dedicated
 * `GOOGLE_PLAY_SERVICE_ACCOUNT_JSON`, and falls back to the existing
 * `FIREBASE_SERVICE_ACCOUNT_B64` / `FIREBASE_SERVICE_ACCOUNT` credential
 * already deployed on Netlify for `www.quizliai.com`.
 */
function resolvePlayServiceAccountJson(explicit?: string): string {
  if (explicit !== undefined) return explicit.trim();

  const dedicated = (process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON ?? "").trim();
  if (dedicated) return dedicated;

  const firebaseB64 = (process.env.FIREBASE_SERVICE_ACCOUNT_B64 ?? "").trim();
  if (firebaseB64) {
    try {
      return Buffer.from(firebaseB64, "base64").toString("utf8").trim();
    } catch {
      console.error("[play-verify] invalid base64 in FIREBASE_SERVICE_ACCOUNT_B64");
      return "";
    }
  }

  return (process.env.FIREBASE_SERVICE_ACCOUNT ?? "").trim();
}

/**
 * Exchanges a service account JSON for an `androidpublisher`-scoped OAuth2
 * bearer token, caching in memory until 5 minutes before expiry.
 */
export async function getGooglePlayAccessToken(options?: {
  accessTokenOverride?: string;
  serviceAccountJson?: string;
  fetchImpl?: typeof fetch;
  nowMs?: number;
}): Promise<string | null> {
  const override = (
    options?.accessTokenOverride ??
    process.env.GOOGLE_PLAY_ACCESS_TOKEN ??
    ""
  ).trim();
  if (override) return override;

  const rawJson = resolvePlayServiceAccountJson(options?.serviceAccountJson);
  if (!rawJson) return null;

  let creds: ServiceAccountCredentials;
  try {
    const parsed = JSON.parse(rawJson) as Partial<ServiceAccountCredentials>;
    if (!parsed.client_email || !parsed.private_key) {
      console.error(
        "[play-verify] GOOGLE_PLAY_SERVICE_ACCOUNT_JSON missing client_email or private_key"
      );
      return null;
    }
    creds = {
      client_email: parsed.client_email,
      private_key: parsed.private_key.replace(/\\n/g, "\n"),
      token_uri: parsed.token_uri || DEFAULT_TOKEN_URI,
    };
  } catch (err) {
    console.error("[play-verify] invalid GOOGLE_PLAY_SERVICE_ACCOUNT_JSON:", err);
    return null;
  }

  const nowMs = options?.nowMs ?? Date.now();
  const cached = tokenCache.get(creds.client_email);
  if (cached && cached.expiresAtMs - 300_000 > nowMs) {
    return cached.accessToken;
  }

  const assertion = buildServiceAccountJwt(creds, Math.floor(nowMs / 1000));
  const tokenUri = creds.token_uri || DEFAULT_TOKEN_URI;
  const fetchFn = options?.fetchImpl ?? fetch;

  try {
    const resp = await fetchFn(tokenUri, {
      method: "POST",
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
      body: new URLSearchParams({
        grant_type: "urn:ietf:params:oauth:grant-type:jwt-bearer",
        assertion,
      }).toString(),
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.error(`[play-verify] OAuth token exchange returned ${resp.status}`);
      return null;
    }
    const tokenResp = (await resp.json()) as {
      access_token?: string;
      expires_in?: number;
    };
    if (!tokenResp.access_token) {
      console.error("[play-verify] OAuth token exchange missing access_token");
      return null;
    }
    const expiresInSec =
      typeof tokenResp.expires_in === "number" && tokenResp.expires_in > 0
        ? tokenResp.expires_in
        : 3600;
    tokenCache.set(creds.client_email, {
      accessToken: tokenResp.access_token,
      expiresAtMs: nowMs + expiresInSec * 1000,
    });
    return tokenResp.access_token;
  } catch (err) {
    console.error("[play-verify] OAuth token exchange failed:", err);
    return null;
  }
}

/** Stable non-secret budget key anchored to the Google Play purchase token. */
function stablePlayBudgetId(purchaseToken: string, latestOrderId?: string): string {
  // Strip Google Play renewal suffix ("GPA.1234-5678..2" -> "GPA.1234-5678") if present.
  if (latestOrderId && latestOrderId.trim()) {
    return `play_${latestOrderId.trim().replace(/\.\.\d+$/, "")}`;
  }
  const digest = createHash("sha256").update(purchaseToken).digest("hex").slice(0, 24);
  return `play_${digest}`;
}

/**
 * Verifies a Google Play subscription purchaseToken via Android Publisher API v3
 * (`subscriptionsv2`). `expectedProductId` is optional so signed-out requests
 * carrying only `X-Play-Purchase-Token` can still resolve their product from Play.
 */
export async function verifyGooglePlaySubscription(
  purchaseToken: string,
  expectedProductId?: string,
  options?: {
    accessTokenOverride?: string;
    serviceAccountJson?: string;
    fetchImpl?: typeof fetch;
    nowMs?: number;
  }
): Promise<VerifiedPlaySubscription | null> {
  const trimmedToken = purchaseToken.trim();
  if (!trimmedToken) return null;
  if (expectedProductId && !PLAY_PRODUCT_MAP[expectedProductId]) return null;

  const bearer = await getGooglePlayAccessToken(options);
  if (!bearer) {
    console.error(
      "[play-verify] GOOGLE_PLAY_SERVICE_ACCOUNT_JSON / FIREBASE_SERVICE_ACCOUNT_B64 not configured"
    );
    return null;
  }

  const url = `https://androidpublisher.googleapis.com/androidpublisher/v3/applications/${encodeURIComponent(
    ANDROID_PACKAGE_NAME
  )}/purchases/subscriptionsv2/tokens/${encodeURIComponent(trimmedToken)}`;
  const fetchFn = options?.fetchImpl ?? fetch;

  try {
    const resp = await fetchFn(url, {
      headers: { Authorization: `Bearer ${bearer}` },
      signal: AbortSignal.timeout(10_000),
    });
    if (!resp.ok) {
      console.warn(`[play-verify] Play API returned ${resp.status}`);
      return null;
    }

    const data = (await resp.json()) as {
      subscriptionState?: string;
      latestOrderId?: string;
      lineItems?: Array<{ productId?: string; expiryTime?: string }>;
    };

    const lineItem =
      (expectedProductId
        ? data.lineItems?.find((item) => item.productId === expectedProductId)
        : undefined) ?? data.lineItems?.[0];
    const resolvedProductId = lineItem?.productId || expectedProductId || "";
    const resolvedProduct = PLAY_PRODUCT_MAP[resolvedProductId];
    if (!resolvedProduct) {
      console.warn(`[play-verify] unrecognized Play productId: ${resolvedProductId}`);
      return null;
    }

    const isActive = Boolean(
      data.subscriptionState && ACTIVE_SUBSCRIPTION_STATES.has(data.subscriptionState)
    );

    return {
      active: isActive,
      plan: resolvedProduct.plan,
      productField: resolvedProduct.productField,
      productId: resolvedProductId,
      transactionId: data.latestOrderId || trimmedToken.slice(0, 64),
      originalTransactionId: stablePlayBudgetId(trimmedToken, data.latestOrderId),
      expiryTime: lineItem?.expiryTime,
    };
  } catch (err) {
    console.warn("[play-verify] Play API request failed:", err);
    return null;
  }
}

export function playSubscriptionToDeviceEntitlement(
  verified: VerifiedPlaySubscription | null,
  nowMs = Date.now()
): DeviceEntitlement | null {
  if (!verified || !verified.active) return null;
  const expiresAt =
    verified.expiryTime ??
    new Date(nowMs + 7 * 24 * 60 * 60 * 1000).toISOString();
  return {
    plan: verified.plan,
    productField: verified.productField,
    productId: verified.productId,
    transactionId: verified.transactionId,
    originalTransactionId: verified.originalTransactionId,
    expiresAt,
    renewalDate: expiresAt,
    verifiedAt: new Date(nowMs).toISOString(),
  };
}
