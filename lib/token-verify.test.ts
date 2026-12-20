import { test } from "node:test";
import assert from "node:assert/strict";
import { generateKeyPairSync, sign } from "node:crypto";

// token-verify reads NEXT_PUBLIC_FIREBASE_PROJECT_ID at module load time.
process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID = "test-project";

function makeKey(kid: string) {
  const { publicKey, privateKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
  const jwk = publicKey.export({ format: "jwk" }) as { kty: string; n: string; e: string };
  return { kid, jwk: { kid, kty: jwk.kty, n: jwk.n, e: jwk.e }, privateKey };
}

function makeJwt(kid: string, privateKey: ReturnType<typeof generateKeyPairSync>["privateKey"], uid: string) {
  const enc = (obj: unknown) => Buffer.from(JSON.stringify(obj)).toString("base64url");
  const now = Math.floor(Date.now() / 1000);
  const header = enc({ alg: "RS256", typ: "JWT", kid });
  const payload = enc({
    iss: "https://securetoken.google.com/test-project",
    aud: "test-project",
    sub: uid,
    exp: now + 3600,
    iat: now,
  });
  const input = `${header}.${payload}`;
  const sig = sign("RSA-SHA256", Buffer.from(input), privateKey).toString("base64url");
  return `${input}.${sig}`;
}

test("verifyIdToken refetches JWKS once on key rotation and respects cooldown on repeated misses", async () => {
  const { verifyIdToken, resetJwkCacheForTest } = await import("./token-verify");
  resetJwkCacheForTest();

  const key1 = makeKey("kid-1");
  const key2 = makeKey("kid-2");
  let fetchCount = 0;
  let serveRotated = false;
  const origFetch = globalThis.fetch;

  globalThis.fetch = (async () => {
    fetchCount += 1;
    return new Response(
      JSON.stringify({ keys: serveRotated ? [key2.jwk] : [key1.jwk] }),
      { status: 200, headers: { "Content-Type": "application/json" } }
    );
  }) as typeof fetch;

  try {
    // Prime cache with kid-1.
    const t1 = makeJwt(key1.kid, key1.privateKey, "user-1");
    assert.deepEqual(await verifyIdToken(t1), { uid: "user-1", email: undefined });
    assert.equal(fetchCount, 1);

    // Rotate server key to kid-2: unknown kid must trigger ONE refetch and succeed.
    serveRotated = true;
    const t2 = makeJwt(key2.kid, key2.privateKey, "user-2");
    assert.deepEqual(await verifyIdToken(t2), { uid: "user-2", email: undefined });
    assert.equal(fetchCount, 2);

    // Repeated bogus kids within the 60s cooldown must NOT trigger extra fetches.
    const bogus = makeJwt("kid-unknown", key2.privateKey, "user-x");
    assert.equal(await verifyIdToken(bogus), null);
    assert.equal(await verifyIdToken(bogus), null);
    assert.equal(fetchCount, 2);
  } finally {
    globalThis.fetch = origFetch;
    resetJwkCacheForTest();
  }
});
