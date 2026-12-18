// After each production deploy, tell IndexNow (Bing, Yandex, Seznam, Naver)
// about sitemap URLs that are new or whose <lastmod> changed. Never fails the build.
import { fetchSitemap, changedUrls, submit } from "./lib.js";

let before = null;
const isProduction = () => process.env.CONTEXT === "production";

export const onPreBuild = async () => {
  if (!isProduction()) return;
  try {
    before = await fetchSitemap();
    console.log(`IndexNow: read ${before.size} URLs from the live sitemap before deploy`);
  } catch (err) {
    console.log(`IndexNow: could not read the live sitemap before deploy (${err.message})`);
  }
};

export const onSuccess = async ({ utils }) => {
  if (!isProduction()) return;
  if (!before) {
    console.log("IndexNow: skipped, no pre-deploy sitemap to compare with");
    return;
  }
  try {
    const after = await fetchSitemap();
    const urls = changedUrls(before, after);
    if (urls.length === 0) {
      console.log("IndexNow: no new or changed URLs");
      return;
    }
    const { status, count, body } = await submit(urls);
    const ok = status === 200 || status === 202;
    const line = `IndexNow: sent ${count} URL(s), HTTP ${status}${ok ? "" : ` ${body}`}`;
    console.log(line);
    for (const u of urls) console.log(`  ${u}`);
    utils.status.show({ title: "IndexNow", summary: line });
  } catch (err) {
    console.log(`IndexNow: submit failed (${err.message})`);
  }
};
