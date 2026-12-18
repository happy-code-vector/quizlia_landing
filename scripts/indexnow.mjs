// Manual IndexNow submit.
//   node scripts/indexnow.mjs --all            every URL in the live sitemap
//   node scripts/indexnow.mjs <url> [<url>...]  only these URLs
import { fetchSitemap, submit } from "../netlify/plugins/indexnow/lib.js";

const args = process.argv.slice(2);
const urls = args[0] === "--all" ? [...(await fetchSitemap()).keys()] : args;
if (urls.length === 0) {
  console.error("Give --all or one or more URLs.");
  process.exit(1);
}
const { status, count, body } = await submit(urls);
console.log(`IndexNow: sent ${count} URL(s), HTTP ${status} ${body ?? ""}`.trim());
process.exit(status === 200 || status === 202 ? 0 : 1);
