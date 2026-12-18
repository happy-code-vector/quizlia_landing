// IndexNow helpers shared by the Netlify plugin and scripts/indexnow.mjs.
// Spec: https://www.indexnow.org/documentation
export const HOST = "www.quizliai.com";
export const SITE = `https://${HOST}`;
export const KEY = "82248de46dae900a004f487c9d8559cf";
export const KEY_LOCATION = `${SITE}/${KEY}.txt`;
export const ENDPOINT = "https://api.indexnow.org/indexnow";

// Returns Map<url, lastmod|null> from a sitemap.xml body.
export function parseSitemap(xml) {
  const out = new Map();
  for (const block of xml.match(/<url>[\s\S]*?<\/url>/g) ?? []) {
    const loc = block.match(/<loc>([^<]+)<\/loc>/)?.[1]?.trim();
    if (!loc) continue;
    out.set(loc, block.match(/<lastmod>([^<]+)<\/lastmod>/)?.[1]?.trim() ?? null);
  }
  return out;
}

export async function fetchSitemap() {
  const res = await fetch(`${SITE}/sitemap.xml?indexnow=${Date.now()}`, { cache: "no-store" });
  if (!res.ok) throw new Error(`sitemap HTTP ${res.status}`);
  return parseSitemap(await res.text());
}

// New URLs, and URLs whose lastmod changed, between two sitemap snapshots.
export function changedUrls(before, after) {
  const urls = [];
  for (const [loc, lastmod] of after) {
    if (!before.has(loc) || before.get(loc) !== lastmod) urls.push(loc);
  }
  return urls;
}

// Submits up to 10,000 same-host URLs. Returns the HTTP status.
export async function submit(urls) {
  const list = [...new Set(urls)].filter((u) => new URL(u).host === HOST).slice(0, 10000);
  if (list.length === 0) return { status: 0, count: 0 };
  const res = await fetch(ENDPOINT, {
    method: "POST",
    headers: { "Content-Type": "application/json; charset=utf-8" },
    body: JSON.stringify({ host: HOST, key: KEY, keyLocation: KEY_LOCATION, urlList: list }),
  });
  return { status: res.status, count: list.length, body: (await res.text()).slice(0, 300) };
}
