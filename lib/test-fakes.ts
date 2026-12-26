// Fake Firestore, auth, model and transcript services, so that the tests can
// call the real route handlers. Import this file FIRST: the routes read the
// environment when they load. Any fetch with no fake throws.
import { generateKeyPairSync, createSign } from "node:crypto";
import { createRequire } from "node:module";

Object.assign(process.env, {
  NEXT_PUBLIC_FIREBASE_PROJECT_ID: "test-project",
  NEXT_PUBLIC_FIREBASE_API_KEY: "test-web-key",
  GEMINI_API_KEY: "test-gemini",
  ANTHROPIC_API_KEY: "test-anthropic",
  SUPADATA_API_KEY: "test-supadata",
});
delete process.env.TRANSCRIPTAPI_KEY;
delete process.env.FREE_DAILY_CEILING_CENTS;
delete process.env.APP_CHECK_ENFORCE;

// ---- Firestore (one store for the Admin SDK and the REST calls)

export const docs = new Map<string, any>();
const versions = new Map<string, number>();
export const down = { collections: new Set<string>(), queries: false };
/** Transactions that read the daily free total. */
export const counts = { ceiling: 0 };
/** Every line the server code logged. */
export const logs: string[] = [];

// Firestore refuses undefined values and arrays inside arrays.
function isPlainObject(v: unknown): v is Record<string, any> {
  return Boolean(v) && typeof v === "object" && !Array.isArray(v) && !(v instanceof Date) && !("__fvInc" in (v as any));
}
function isFvInc(v: unknown): v is { __fvInc: number } {
  return Boolean(v) && typeof v === "object" && "__fvInc" in (v as any);
}
function assertStorable(value: unknown, inArray = false): void {
  if (value === undefined) throw new Error("Firestore cannot store undefined");
  if (isFvInc(value)) return;
  if (Array.isArray(value)) {
    if (inArray) throw new Error("Firestore cannot store nested arrays");
    value.forEach((v) => assertStorable(v, true));
  } else if (value && typeof value === "object" && !(value instanceof Date)) {
    Object.values(value).forEach((v) => assertStorable(v));
  }
}
function mergeValues(base: any, patch: any): any {
  const out = isPlainObject(base) ? structuredClone(base) : {};
  for (const [k, v] of Object.entries(patch)) {
    if (isFvInc(v)) {
      out[k] = (Number(out[k]) || 0) + v.__fvInc;
    } else if (isPlainObject(v)) {
      out[k] = isPlainObject(out[k]) ? mergeValues(out[k], v) : mergeValues({}, v);
    } else {
      out[k] = structuredClone(v);
    }
  }
  return out;
}

function write(path: string, data: any, merge = false) {
  assertStorable(data);
  if (path.startsWith("freeSpend/") && isFvInc(data?.microUsd) && data?.updatedAt) {
    counts.ceiling++;
  }
  docs.set(path, merge ? mergeValues(docs.get(path) ?? {}, data) : mergeValues({}, data));
  versions.set(path, (versions.get(path) ?? 0) + 1);
}
function check(path: string) {
  if (down.collections.has(path.split("/")[0])) throw new Error("fake store down");
}
function ref(path: string): any {
  return {
    path,
    get: async () => {
      check(path);
      const data = docs.get(path);
      return { exists: data !== undefined, data: () => (data === undefined ? undefined : structuredClone(data)) };
    },
    create: async (data: any) => {
      check(path);
      if (docs.has(path)) {
        const err = new Error(`Document already exists: ${path}`) as Error & { code?: number };
        err.code = 6;
        throw err;
      }
      write(path, data, false);
    },
    set: async (data: any, options?: { merge?: boolean }) => (check(path), write(path, data, options?.merge)),
    update: async (data: any) => (check(path), write(path, data, true)),
    delete: async () => void docs.delete(path),
    collection: (name: string) => ({ doc: (id: string) => ref(`${path}/${name}/${id}`) }),
  };
}
let queue: Promise<unknown> = Promise.resolve();
// Only the two operators the server code uses.
function query(name: string, field: string, op: string, value: any, max = Infinity): any {
  return {
    limit: (n: number) => query(name, field, op, value, n),
    get: async () => {
      if (down.queries) throw new Error("fake query failed");
      const found = [...docs]
        .filter(([path, data]) => path.startsWith(`${name}/`) && path.split("/").length === 2 &&
          (op === "<" ? data[field] < value : data[field] === value))
        .slice(0, max)
        .map(([path, data]) => ({ ref: ref(path), data: () => structuredClone(data) }));
      return { docs: found };
    },
  };
}
const db = {
  collection: (name: string) => ({
    doc: (id: string) => ref(`${name}/${id}`),
    where: (field: string, op: string, value: unknown) => query(name, field, op, value),
  }),
  batch: () => {
    const writes: Promise<unknown>[] = [];
    return { update: (r: any, data: any) => writes.push(r.update(data)), commit: () => Promise.all(writes) };
  },
  runTransaction<T>(body: (tx: any) => Promise<T>): Promise<T> {
    // One at a time, as a transaction with retries behaves.
    const run = queue.then(async () => {
      const writes: (() => void)[] = [];
      const result = await body({
        get: (r: any) => {
          // Real transactions refuse a read after a write.
          if (writes.length) throw new Error("transaction read after write");
          return r.get();
        },
        set: (r: any, data: any, options?: { merge?: boolean }) => {
          check(r.path);
          writes.push(() => write(r.path, data, options?.merge));
        },
      });
      writes.forEach((w) => w());
      return result;
    });
    queue = run.catch(() => {});
    return run;
  },
};

// Put the fakes where Node keeps loaded modules, before lib/admin-firestore loads them.
const load = createRequire(__filename);
for (const [name, exports] of Object.entries({
  "firebase-admin/app": { getApps: () => [{ name: "[DEFAULT]" }] },
  "firebase-admin/firestore": {
    getFirestore: () => db,
    FieldValue: { delete: () => null, increment: (n: number) => ({ __fvInc: n }) },
  },
  "firebase-admin/app-check": { getAppCheck: () => ({ verifyToken: async () => ({}) }) },
  "firebase-admin/auth": { getAuth: () => ({}) },
})) {
  const filename = load.resolve(name);
  load.cache[filename] = { id: filename, filename, loaded: true, exports } as any;
}

function toRest(value: any): any {
  if (typeof value === "boolean") return { booleanValue: value };
  if (typeof value === "number") return { integerValue: String(value) };
  if (typeof value === "string") return { stringValue: value };
  if (Array.isArray(value)) return { arrayValue: { values: value.map(toRest) } };
  return { mapValue: { fields: Object.fromEntries(Object.entries(value ?? {}).map(([k, v]) => [k, toRest(v)])) } };
}
function fromRest(value: any): any {
  if ("integerValue" in value) return Number(value.integerValue);
  if ("arrayValue" in value) return (value.arrayValue.values ?? []).map(fromRest);
  return value.booleanValue ?? value.stringValue;
}
function firestoreRest(url: URL, init?: RequestInit): Response {
  const path = url.pathname.split("/documents/")[1];
  check(path);
  const current = docs.get(path);
  const updateTime = `v${versions.get(path) ?? 0}`;
  if (init?.method !== "PATCH") {
    if (current === undefined) return new Response("{}", { status: 404 });
    return Response.json({ fields: toRest(current).mapValue.fields, updateTime });
  }
  const wanted = url.searchParams.get("currentDocument.updateTime");
  if (wanted ? wanted !== updateTime : current !== undefined) return new Response("{}", { status: 409 });
  const fields = JSON.parse(String(init.body)).fields;
  write(path, Object.fromEntries(Object.entries(fields).map(([k, v]) => [k, fromRest(v)])), true);
  return Response.json({});
}

// ---- auth

const { privateKey, publicKey } = generateKeyPairSync("rsa", { modulusLength: 2048 });
const b64 = (o: unknown) => Buffer.from(JSON.stringify(o)).toString("base64url");
export function idToken(uid: string): string {
  const head = `${b64({ alg: "RS256", kid: "k1" })}.${b64({
    iss: "https://securetoken.google.com/test-project",
    aud: "test-project",
    sub: uid,
    exp: Math.floor(Date.now() / 1000) + 3600,
  })}`;
  return `${head}.${createSign("RSA-SHA256").update(head).sign(privateKey).toString("base64url")}`;
}

// ---- model and transcript

export const PACK = {
  note: { title: "T", key_findings: ["k"], quick_summary: "s" },
  flashcards: [],
  quizzes: [],
};
export const VIDEO_ANSWER = {
  topic: "Topic",
  summary: "Summary.",
  sections: [{ heading: "H", points: ["p"] }],
  quiz: Array(3).fill({ question: "q", options: ["a", "b", "c", "d"], explanations: ["a", "b", "c", "d"], answerIndex: 0 }),
};
export const TOKENS = { in: 1_000, out: 500 };

export type Mode = "ok" | "throw" | "http500" | "notJson";
export const fake = {
  model: "ok" as Mode,
  modelCalls: 0,
  lookups: 0,
  /** Wait of each model and transcript answer, so that parallel requests overlap. */
  delayMs: 0,
  transcriptChars: 1_000,
  /** Video ids that have no captions. */
  noCaptions: (_videoId: string) => false,
};

export function reset() {
  docs.clear();
  versions.clear();
  down.collections.clear();
  counts.ceiling = 0;
  logs.length = 0;
  delete process.env.AI_GENERATION_ENABLED;
  delete process.env.PAID_BUDGET_SHADOW;
  Object.assign(TOKENS, { in: 1_000, out: 500 });
  down.queries = false;
  Object.assign(fake, { model: "ok", modelCalls: 0, lookups: 0, delayMs: 0, transcriptChars: 1_000, noCaptions: () => false });
  for (const [id, mod] of Object.entries(load.cache)) {
    if (id.endsWith("free-ceiling.ts") && typeof (mod as any)?.exports?.clearSaltCache === "function") {
      (mod as any).exports.clearSaltCache();
    }
  }
}

function answer(host: string): Response {
  fake.modelCalls++;
  if (fake.model === "throw") throw new DOMException("The operation was aborted due to timeout", "TimeoutError");
  if (fake.model === "http500") return new Response("{}", { status: 500 });
  const text = fake.model === "notJson" ? "Sorry, I cannot do that." : JSON.stringify(host.includes("anthropic") ? VIDEO_ANSWER : PACK);
  return host.includes("anthropic")
    ? Response.json({ content: [{ type: "text", text }], usage: { input_tokens: TOKENS.in, output_tokens: TOKENS.out } })
    : Response.json({
        candidates: [{ content: { parts: [{ text }] } }],
        usageMetadata: { promptTokenCount: TOKENS.in, candidatesTokenCount: TOKENS.out },
      });
}

globalThis.fetch = (async (input: any, init?: RequestInit) => {
  const url = new URL(String(input));
  if (fake.delayMs && /googleapis\.com|anthropic|supadata/.test(url.hostname) && !/firestore|www\./.test(url.hostname)) {
    await new Promise((done) => setTimeout(done, fake.delayMs));
  }
  switch (url.hostname) {
    case "firestore.googleapis.com":
      return firestoreRest(url, init);
    case "www.googleapis.com":
      return Response.json({ keys: [{ ...publicKey.export({ format: "jwk" }), kid: "k1" }] });
    case "generativelanguage.googleapis.com":
    case "api.anthropic.com":
      return answer(url.hostname);
    case "api.supadata.ai": {
      if (url.pathname.includes("metadata")) return Response.json({ media: { duration: 60 } });
      fake.lookups++;
      const videoId = url.searchParams.get("videoId")!;
      return fake.noCaptions(videoId)
        ? new Response("{}", { status: 206 })
        : Response.json({ content: `words from video ${videoId}. `.repeat(2_000).slice(0, fake.transcriptChars) });
    }
    default:
      throw new Error(`no fake for ${url.hostname}`);
  }
}) as typeof fetch;

// lib/web-page uses node:http, not fetch.
for (const name of ["node:http", "node:https"]) {
  const transport = load(name);
  transport.request = transport.get = () => {
    throw new Error("no fake for a direct network request");
  };
}

// Route logs would hide the test report; keep them for the tests to read.
console.log = console.info = console.warn = console.error = (...args: unknown[]) => {
  logs.push(args.map((a) => (a instanceof Error ? `${a.message}\n${a.stack}` : JSON.stringify(a))).join(" "));
};
