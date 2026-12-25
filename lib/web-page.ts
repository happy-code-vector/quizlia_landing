// Reads a pasted web link so a study pack is built from the page's words.
// Before this, the model received only the address and invented the rest.
//
// The URL comes from a user, so the fetch is guarded: http(s) on default
// ports only, no private or local addresses (checked at connect time, on
// every redirect hop), a time limit and a size limit.
import http from "node:http";
import https from "node:https";
import { lookup as dnsLookup } from "node:dns";
import { BlockList, isIP, type LookupFunction } from "node:net";
import zlib from "node:zlib";
import { extractYouTubeId } from "./url-dedupe";

export const PAGE_UNREADABLE_MESSAGE =
  "We could not read that web page. Try another link, or paste the text instead.";

const TIMEOUT_MS = 8000;
const MAX_BYTES = 2_000_000;
const MAX_CHARS = 120_000;
const MAX_REDIRECTS = 5;
const MIN_WORDS = 40;

const blocked = new BlockList();
for (const [net, bits] of [
  ["0.0.0.0", 8], ["10.0.0.0", 8], ["100.64.0.0", 10], ["127.0.0.0", 8],
  ["169.254.0.0", 16], ["172.16.0.0", 12], ["192.0.0.0", 24], ["192.168.0.0", 16],
  ["198.18.0.0", 15], ["224.0.0.0", 4], ["240.0.0.0", 4],
] as const) {
  blocked.addSubnet(net, bits, "ipv4");
}
for (const [net, bits] of [
  ["::", 128], ["::1", 128], ["64:ff9b::", 96], ["fc00::", 7], ["fe80::", 10], ["ff00::", 8],
] as const) {
  blocked.addSubnet(net, bits, "ipv6");
}

export function isBlockedAddress(address: string): boolean {
  const family = isIP(address);
  if (family === 0) return true;
  // BlockList matches IPv4-mapped IPv6 (::ffff:a.b.c.d) against IPv4 rules.
  return blocked.check(address, family === 4 ? "ipv4" : "ipv6");
}

/** The URL when the content is nothing but a link: either a bare URL or
 *  the "Analyze the following link: <url>" shape both apps send. */
export function linkFromContent(content: string): string | null {
  const text = (content || "").replace(/^\s*Analyze the following link:\s*/i, "").trim();
  return /^https?:\/\/\S+$/i.test(text) ? text : null;
}

export function isAllowedUrl(url: URL): boolean {
  if (url.protocol !== "http:" && url.protocol !== "https:") return false;
  if (url.username || url.password || url.port) return false;
  const host = url.hostname.replace(/^\[|\]$/g, "").toLowerCase();
  if (host === "localhost" || /\.(local|localhost|internal)$/.test(host)) return false;
  return isIP(host) === 0 || !isBlockedAddress(host);
}

const guardedLookup: LookupFunction = (hostname, options, callback) => {
  dnsLookup(hostname, { ...options, all: true }, (err, addresses) => {
    if (err) return callback(err, "", 4);
    if (!addresses.length || addresses.some((a) => isBlockedAddress(a.address))) {
      return callback(new Error("blocked address"), "", 4);
    }
    if (options.all) return (callback as any)(null, addresses);
    callback(null, addresses[0].address, addresses[0].family);
  });
};

interface Hop {
  status: number;
  location?: string;
  contentType: string;
  body: Buffer;
}

function requestOnce(url: URL, signal: AbortSignal): Promise<Hop> {
  return new Promise((resolve, reject) => {
    const client = url.protocol === "https:" ? https : http;
    const req = client.get(
      url,
      {
        lookup: guardedLookup,
        signal,
        headers: {
          "user-agent": "QuizliAI-LinkReader/1.0 (+https://quizliai.com)",
          accept: "text/html,text/plain;q=0.9",
          "accept-encoding": "gzip, br",
        },
      },
      (res) => {
        const status = res.statusCode ?? 0;
        const contentType = String(res.headers["content-type"] || "");
        const location = res.headers.location;
        if (status !== 200 || !/text\/(html|plain)|application\/xhtml/i.test(contentType)) {
          res.destroy();
          return resolve({ status, location, contentType, body: Buffer.alloc(0) });
        }
        const encoding = String(res.headers["content-encoding"] || "");
        const stream =
          encoding === "gzip" ? res.pipe(zlib.createGunzip())
          : encoding === "br" ? res.pipe(zlib.createBrotliDecompress())
          : res;
        const chunks: Buffer[] = [];
        let size = 0;
        const done = () => resolve({ status, contentType, body: Buffer.concat(chunks) });
        stream.on("data", (chunk: Buffer) => {
          chunks.push(chunk);
          size += chunk.length;
          if (size >= MAX_BYTES) {
            done();
            res.destroy();
          }
        });
        stream.on("end", done);
        stream.on("error", reject);
        res.on("error", reject);
      }
    );
    req.on("error", reject);
  });
}

const ENTITIES: Record<string, string> = {
  amp: "&", lt: "<", gt: ">", quot: '"', apos: "'", nbsp: " ",
  mdash: "-", ndash: "-", rsquo: "'", lsquo: "'", rdquo: '"', ldquo: '"', hellip: "...",
};

function decodeEntities(text: string): string {
  return text.replace(/&(#x[0-9a-f]+|#\d+|[a-z]+);/gi, (match, code: string) => {
    if (code[0] !== "#") return ENTITIES[code.toLowerCase()] ?? match;
    const n = code[1].toLowerCase() === "x" ? parseInt(code.slice(2), 16) : parseInt(code.slice(1), 10);
    return n > 0 && n <= 0x10ffff ? String.fromCodePoint(n) : match;
  });
}

/** Readable text of an HTML page: the <article> or <main> block when it
 *  carries the page, else the body, without scripts and site chrome. */
export function htmlToText(html: string): string {
  const title = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html)?.[1] ?? "";
  let body = html
    .replace(/<!--[\s\S]*?-->/g, " ")
    .replace(/<(script|style|noscript|template|svg|head|nav|footer|aside|form)\b[^>]*>[\s\S]*?<\/\1>/gi, " ");
  const main = /<(article|main)\b[^>]*>([\s\S]*)<\/\1>/i.exec(body)?.[2];
  if (main && main.replace(/<[^>]+>/g, " ").split(/\s+/).filter(Boolean).length >= MIN_WORDS) {
    body = main;
  }
  const text = decodeEntities(
    body
      .replace(/<\/(p|div|li|h[1-6]|tr|section|blockquote)>|<br\s*\/?>/gi, "\n")
      .replace(/<[^>]+>/g, " ")
  );
  const lines = [decodeEntities(title), ...text.split("\n")]
    .map((l) => l.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  return lines.join("\n");
}

/** The page's text, or null when it cannot be read (blocked address,
 *  error status, not a text page, too little text, too slow). */
export async function readWebPage(link: string): Promise<string | null> {
  try {
    const signal = AbortSignal.timeout(TIMEOUT_MS);
    let url = new URL(link);
    for (let hop = 0; hop <= MAX_REDIRECTS; hop++) {
      if (!isAllowedUrl(url)) return null;
      const res = await requestOnce(url, signal);
      if (res.status >= 300 && res.status < 400 && res.location) {
        url = new URL(res.location, url);
        continue;
      }
      if (res.status !== 200 || !res.body.length) return null;
      const charset = /charset=["']?([\w-]+)/i.exec(res.contentType)?.[1] ?? "utf-8";
      let raw: string;
      try {
        raw = new TextDecoder(charset).decode(res.body);
      } catch {
        raw = res.body.toString("utf-8");
      }
      const text = /text\/plain/i.test(res.contentType) ? raw.trim() : htmlToText(raw);
      // Pages that only render with JavaScript yield a title and nothing
      // else. CJK pages have few spaces, so characters count too.
      const enough = text.split(/\s+/).filter(Boolean).length >= MIN_WORDS || text.length >= 400;
      return enough ? text.slice(0, MAX_CHARS) : null;
    }
    return null;
  } catch (error) {
    console.warn("[web-page] could not read link:", String(error).slice(0, 120));
    return null;
  }
}

export type LinkSource =
  | { kind: "none" }
  | { kind: "youtube"; url: string }
  | { kind: "unreadable" }
  | { kind: "page"; content: string; url: string };

/** What a plain-text request really asks for. "page" carries the content to
 *  generate from and the address that was read, which the cache key uses.
 *  The #fragment is not part of that address: the server never sends it, so
 *  the model must not see it either. */
export async function resolveLinkSource(
  content: string,
  read: (url: string) => Promise<string | null> = readWebPage
): Promise<LinkSource> {
  const link = linkFromContent(content);
  if (!link) return { kind: "none" };
  if (extractYouTubeId(link)) return { kind: "youtube", url: link };
  let url: string;
  try {
    const parsed = new URL(link);
    parsed.hash = "";
    url = parsed.href;
  } catch {
    return { kind: "unreadable" };
  }
  const text = await read(url);
  return text ? { kind: "page", content: `Web page: ${url}\n\n${text}`, url } : { kind: "unreadable" };
}
