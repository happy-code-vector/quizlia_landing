import type { MetadataRoute } from "next";
import { studyPages } from "@/content/study/pages";
import { studyDates } from "@/content/study/dates";
import { getAllNotesForSitemapServer } from "@/lib/firebase-server";

const SITE_URL = "https://www.quizliai.com";

// Truly dynamic: every request queries Firestore (REST server path —
// the client SDK never initializes outside the browser), so an admin
// publish is in the sitemap on the very next crawl. No ISR dependency,
// no rebuild, no stale window. The underlying fetch keeps a short
// in-process cache so bursts of crawler hits stay cheap.
export const dynamic = "force-dynamic";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const staticEntries: MetadataRoute.Sitemap = [
    {
      url: SITE_URL,
      changeFrequency: "weekly",
      priority: 1,
    },
    {
      url: `${SITE_URL}/tools/youtube-to-notes`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/note/pricing`,
      changeFrequency: "monthly",
      priority: 0.8,
    },
    {
      url: `${SITE_URL}/support`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/privacy`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
    {
      url: `${SITE_URL}/terms`,
      changeFrequency: "yearly",
      priority: 0.3,
    },
  ];

  const notes = await getAllNotesForSitemapServer();
  const noteEntries: MetadataRoute.Sitemap = notes.map((n) => ({
    url: `${SITE_URL}/note/${n.slug}`,
    lastModified: n.lastModified ? new Date(n.lastModified) : undefined,
    changeFrequency: "weekly",
    priority: 0.7,
  }));

  const studyEntries: MetadataRoute.Sitemap = studyPages
    .filter((p) => p.status === "live")
    .map((p) => ({
      url: `${SITE_URL}/study/${p.slug}`,
      lastModified: studyDates[p.slug]?.modified,
      changeFrequency: "monthly",
      priority: 0.7,
    }));
  studyEntries.unshift({ url: `${SITE_URL}/study`, changeFrequency: "weekly", priority: 0.8 });

  return [...staticEntries, ...noteEntries, ...studyEntries];
}
