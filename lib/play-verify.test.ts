import assert from "node:assert/strict";
import { createVerify, generateKeyPairSync } from "node:crypto";
import { describe, it, beforeEach } from "node:test";
import {
  ANDROID_PACKAGE_NAME,
  ANDROID_PUBLISHER_SCOPE,
  buildServiceAccountJwt,
  clearPlayTokenCache,
  getGooglePlayAccessToken,
  playSubscriptionToDeviceEntitlement,
  verifyGooglePlaySubscription,
} from "./play-verify";

const { privateKey, publicKey } = generateKeyPairSync("rsa", {
  modulusLength: 2048,
  publicKeyEncoding: { type: "spki", format: "pem" },
  privateKeyEncoding: { type: "pkcs8", format: "pem" },
});

const SAMPLE_SA_JSON = JSON.stringify({
  client_email: "play-verifier@quizliai-test.iam.gserviceaccount.com",
  private_key: privateKey,
  token_uri: "https://oauth2.googleapis.com/token",
});

describe("play-verify", () => {
  beforeEach(() => {
    clearPlayTokenCache();
  });

  it("signs an RS256 JWT with the explicit androidpublisher OAuth scope", () => {
    const nowSec = 1_765_000_000;
    const jwt = buildServiceAccountJwt(
      {
        client_email: "play-verifier@quizliai-test.iam.gserviceaccount.com",
        private_key: privateKey,
      },
      nowSec
    );
    const parts = jwt.split(".");
    assert.equal(parts.length, 3);

    const header = JSON.parse(Buffer.from(parts[0], "base64url").toString("utf8"));
    const payload = JSON.parse(Buffer.from(parts[1], "base64url").toString("utf8"));

    assert.deepEqual(header, { alg: "RS256", typ: "JWT" });
    assert.equal(payload.scope, ANDROID_PUBLISHER_SCOPE);
    assert.equal(payload.aud, "https://oauth2.googleapis.com/token");
    assert.equal(payload.iss, "play-verifier@quizliai-test.iam.gserviceaccount.com");
    assert.equal(payload.iat, nowSec);
    assert.equal(payload.exp, nowSec + 3600);

    const verifier = createVerify("RSA-SHA256");
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    assert.equal(verifier.verify(publicKey, Buffer.from(parts[2], "base64url")), true);
  });

  it("exchanges JWT for an OAuth access token and caches it until 5m before expiry", async () => {
    let calls = 0;
    const mockFetch: typeof fetch = async (input, init) => {
      calls += 1;
      assert.equal(String(input), "https://oauth2.googleapis.com/token");
      assert.equal(init?.method, "POST");
      const bodyStr = String(init?.body ?? "");
      assert.match(bodyStr, /grant_type=urn%3Aietf%3Aparams%3Aoauth%3Agrant-type%3Ajwt-bearer/);
      assert.match(bodyStr, /assertion=/);
      return new Response(JSON.stringify({ access_token: `tok_${calls}`, expires_in: 3600 }), {
        status: 200,
        headers: { "Content-Type": "application/json" },
      });
    };

    const t0 = 1_765_000_000_000;
    const tok1 = await getGooglePlayAccessToken({
      serviceAccountJson: SAMPLE_SA_JSON,
      fetchImpl: mockFetch,
      nowMs: t0,
    });
    const tok2 = await getGooglePlayAccessToken({
      serviceAccountJson: SAMPLE_SA_JSON,
      fetchImpl: mockFetch,
      nowMs: t0 + 30 * 60 * 1000, // 30m later — still cached
    });
    const tok3 = await getGooglePlayAccessToken({
      serviceAccountJson: SAMPLE_SA_JSON,
      fetchImpl: mockFetch,
      nowMs: t0 + 56 * 60 * 1000, // within 5m expiry buffer — refreshes
    });

    assert.equal(tok1, "tok_1");
    assert.equal(tok2, "tok_1");
    assert.equal(tok3, "tok_2");
    assert.equal(calls, 2);
  });

  it("verifies active Play subscriptions with and without expectedProductId", async () => {
    const requestedUrls: string[] = [];
    const mockFetch: typeof fetch = async (input, init) => {
      const url = String(input);
      requestedUrls.push(url);
      if (url.includes("oauth2.googleapis.com")) {
        return new Response(JSON.stringify({ access_token: "play_bearer", expires_in: 3600 }), {
          status: 200,
        });
      }
      assert.equal(
        (init?.headers as Record<string, string>)?.Authorization,
        "Bearer play_bearer"
      );
      return new Response(
        JSON.stringify({
          subscriptionState: "SUBSCRIPTION_STATE_ACTIVE",
          latestOrderId: "GPA.1111-2222-3333..2",
          lineItems: [
            {
              productId: "quizliai_family_yearly",
              expiryTime: "2027-12-15T00:00:00Z",
            },
          ],
        }),
        { status: 200 }
      );
    };

    // Signed-out header fallback path (no expectedProductId)
    const verified = await verifyGooglePlaySubscription("tok_abc123", undefined, {
      serviceAccountJson: SAMPLE_SA_JSON,
      fetchImpl: mockFetch,
    });
    assert.ok(verified);
    assert.equal(verified.active, true);
    assert.equal(verified.plan, "family");
    assert.equal(verified.productField, "family_yearly");
    assert.equal(verified.originalTransactionId, "play_GPA.1111-2222-3333");
    assert.ok(
      requestedUrls.some((u) =>
        u.includes(`/applications/${ANDROID_PACKAGE_NAME}/purchases/subscriptionsv2/tokens/tok_abc123`)
      )
    );

    const ent = playSubscriptionToDeviceEntitlement(verified, 1_765_000_000_000);
    assert.ok(ent);
    assert.equal(ent.plan, "family");
    assert.equal(ent.expiresAt, "2027-12-15T00:00:00Z");
  });

  it("fails closed on expired subscriptions, unknown products, or missing credentials", async () => {
    const mockExpired: typeof fetch = async () =>
      new Response(
        JSON.stringify({
          subscriptionState: "SUBSCRIPTION_STATE_EXPIRED",
          lineItems: [{ productId: "quizliai_weekly", expiryTime: "2026-01-01T00:00:00Z" }],
        }),
        { status: 200 }
      );

    const expired = await verifyGooglePlaySubscription("tok_exp", "quizliai_weekly", {
      accessTokenOverride: "test_token",
      fetchImpl: mockExpired,
    });
    assert.ok(expired);
    assert.equal(expired.active, false);
    assert.equal(playSubscriptionToDeviceEntitlement(expired), null);

    const unknownProduct = await verifyGooglePlaySubscription("tok_bad", "unknown_sku", {
      accessTokenOverride: "test_token",
      fetchImpl: mockExpired,
    });
    assert.equal(unknownProduct, null);

    const noCreds = await verifyGooglePlaySubscription("tok_nocreds", "quizliai_weekly", {
      accessTokenOverride: "",
      serviceAccountJson: "",
    });
    assert.equal(noCreds, null);
  });

  it("falls back to base64-encoded FIREBASE_SERVICE_ACCOUNT_B64 when GOOGLE_PLAY_SERVICE_ACCOUNT_JSON is unset", async () => {
    const prevPlay = process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    const prevFbB64 = process.env.FIREBASE_SERVICE_ACCOUNT_B64;
    const prevFb = process.env.FIREBASE_SERVICE_ACCOUNT;
    const prevToken = process.env.GOOGLE_PLAY_ACCESS_TOKEN;

    delete process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
    delete process.env.GOOGLE_PLAY_ACCESS_TOKEN;
    delete process.env.FIREBASE_SERVICE_ACCOUNT;
    process.env.FIREBASE_SERVICE_ACCOUNT_B64 = Buffer.from(SAMPLE_SA_JSON, "utf8").toString(
      "base64"
    );

    try {
      let sentAssertion = "";
      const mockFetch: typeof fetch = async (_input, init) => {
        const params = new URLSearchParams(String(init?.body ?? ""));
        sentAssertion = params.get("assertion") ?? "";
        return new Response(
          JSON.stringify({ access_token: "fb_b64_bearer", expires_in: 3600 }),
          { status: 200, headers: { "Content-Type": "application/json" } }
        );
      };

      const token = await getGooglePlayAccessToken({ fetchImpl: mockFetch });
      assert.equal(token, "fb_b64_bearer");
      assert.ok(sentAssertion.length > 0);
      const payload = JSON.parse(
        Buffer.from(sentAssertion.split(".")[1], "base64url").toString("utf8")
      );
      assert.equal(payload.scope, ANDROID_PUBLISHER_SCOPE);
      assert.equal(payload.iss, "play-verifier@quizliai-test.iam.gserviceaccount.com");
    } finally {
      if (prevPlay === undefined) delete process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON;
      else process.env.GOOGLE_PLAY_SERVICE_ACCOUNT_JSON = prevPlay;
      if (prevFbB64 === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT_B64;
      else process.env.FIREBASE_SERVICE_ACCOUNT_B64 = prevFbB64;
      if (prevFb === undefined) delete process.env.FIREBASE_SERVICE_ACCOUNT;
      else process.env.FIREBASE_SERVICE_ACCOUNT = prevFb;
      if (prevToken === undefined) delete process.env.GOOGLE_PLAY_ACCESS_TOKEN;
      else process.env.GOOGLE_PLAY_ACCESS_TOKEN = prevToken;
    }
  });
});
