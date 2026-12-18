import type { Metadata } from "next"
import Image from "next/image"
import Link from "next/link"
import { notFound } from "next/navigation"
import { ChevronRight } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { Quiz } from "@/components/study/Quiz"
import { StudyFlashcards } from "@/components/study/StudyFlashcards"
import { VideoEmbed } from "@/components/study/VideoEmbed"
import { JsonLd } from "@/components/study/JsonLd"
import { DownloadRail } from "@/components/study/DownloadRail"
import { VideoSource } from "@/components/study/VideoSource"
import { studyStoreUrl } from "@/lib/campaign"
import { getStudyPage, studyPages } from "@/content/study/pages"
import { studyDates } from "@/content/study/dates"

// "2026-11-17" -> "November 17, 2026". Fixed timezone so server and client text match.
const longDate = (d: string) =>
  new Date(`${d}T12:00:00Z`).toLocaleDateString("en-US", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" })

type Props = { params: Promise<{ slug: string }> }

export const dynamicParams = false
export function generateStaticParams() {
  return studyPages.map((p) => ({ slug: p.slug }))
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params
  const page = getStudyPage(slug)
  if (!page) return {}
  const description = page.video
    ? `Study guide for "${page.video.title}" by ${page.video.channel}: a short summary, 3 flashcards and a 3-question quiz.`
    : `${page.title}: a short summary, 3 flashcards and a 3-question quiz.`
  return {
    title: `${page.title}: flashcards and quiz | QuizliAI`,
    description,
    alternates: { canonical: `https://www.quizliai.com/study/${page.slug}` },
    robots: page.status === "live" ? undefined : { index: false, follow: false },
    openGraph: { title: page.title, description, url: `/study/${page.slug}`, images: [{ url: "/og.png", width: 1200, height: 630 }] },
  }
}

export default async function StudyPageRoute({ params }: Props) {
  const { slug } = await params
  const page = getStudyPage(slug)
  if (!page) notFound()

  // Up to 3 other live sets: same subject first, rotated by slug so pages do not all point at the same sets.
  const live = studyPages.filter((p) => p.status === "live" && p.slug !== page.slug)
  const same = live.filter((p) => p.subject === page.subject)
  const start = same.length ? [...page.slug].reduce((n, c) => n + c.charCodeAt(0), 0) % same.length : 0
  const related = [...same.slice(start), ...same.slice(0, start), ...live.filter((p) => p.subject !== page.subject)].slice(0, 3)
  const dates = studyDates[page.slug]
  const url = `https://www.quizliai.com/study/${page.slug}`
  // Byline is the organization until AR approves a named person (blog-profile.md).
  const org = { "@type": "Organization", name: "QuizliAI", url: "https://www.quizliai.com" }

  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "BreadcrumbList",
              itemListElement: [
                { "@type": "ListItem", position: 1, name: "QuizliAI", item: "https://www.quizliai.com" },
                { "@type": "ListItem", position: 2, name: "Free study sets", item: "https://www.quizliai.com/study" },
                { "@type": "ListItem", position: 3, name: page.title, item: `https://www.quizliai.com/study/${page.slug}` },
              ],
            },
            {
              "@type": "Article",
              headline: page.title,
              description: page.context,
              about: page.subject,
              url,
              mainEntityOfPage: url,
              inLanguage: "en",
              author: org,
              publisher: { ...org, logo: { "@type": "ImageObject", url: "https://www.quizliai.com/icon.png" } },
              image: page.video ? `https://i.ytimg.com/vi/${page.video.id}/hqdefault.jpg` : "https://www.quizliai.com/og.png",
              ...(dates && { datePublished: dates.published, dateModified: dates.modified }),
            },
            {
              "@type": "FAQPage",
              mainEntity: [...(page.followUps ?? []), ...page.flashcards].map((c) => ({
                "@type": "Question",
                name: c.q,
                acceptedAnswer: { "@type": "Answer", text: c.a },
              })),
            },
          ],
        }}
      />
      <VideoSource />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[45rem] pl-4 pr-4 pb-28 pt-8 min-[500px]:pb-16 min-[500px]:pr-28 md:pl-6 min-[940px]:pr-6 lg:pt-12">
        <p className="text-subheadline font-semibold text-rust-on-tint">{page.subject}</p>
        <h1 className="mt-1 font-serif text-large-title text-label">{page.title}</h1>
        <p className="mt-2 text-footnote text-supporting">
          By QuizliAI
          {dates && (
            <>
              {" · "}Published <time dateTime={dates.published}>{longDate(dates.published)}</time>
              {dates.modified !== dates.published && (
                <>
                  {" · "}Last updated <time dateTime={dates.modified}>{longDate(dates.modified)}</time>
                </>
              )}
            </>
          )}
        </p>
        <p className="mt-4 text-body text-label">{page.context}</p>

        {page.video && (
          <figure className="mt-8">
            <div className="aspect-video w-full overflow-hidden rounded-2xl border border-divider bg-label shadow-card">
              <VideoEmbed id={page.video.id} title={page.video.title} channel={page.video.channel} />
            </div>
            <figcaption className="mt-3 text-subheadline text-supporting">
              Study guide for{" "}
              <a href={`https://www.youtube.com/watch?v=${page.video.id}`} target="_blank" rel="noopener noreferrer" className="underline underline-offset-4 hover:text-label">
                {page.video.title}
                <span className="sr-only"> (opens in a new tab)</span>
              </a>{" "}
              by {page.video.channel} on YouTube. This page is our own summary and questions. The channel did not make or approve it.
            </figcaption>
          </figure>
        )}

        {page.followUps && page.followUps.length > 0 && (
          <section aria-labelledby="ask-h" className="section-rule mt-10 pt-8">
            <h2 id="ask-h" className="text-title3 font-semibold text-label">Questions students ask</h2>
            <div className="mt-4 space-y-6">
              {page.followUps.map((f) => (
                <div key={f.q}>
                  <h3 className="text-headline text-label">{f.q}</h3>
                  <p className="mt-1.5 text-body text-label">{f.a}</p>
                </div>
              ))}
            </div>
          </section>
        )}

        <section aria-labelledby="cards-h" className="section-rule mt-10 pt-8">
          <h2 id="cards-h" className="text-title3 font-semibold text-label">{page.flashcards.length} flashcards</h2>
          <div className="mt-4">
            <StudyFlashcards cards={page.flashcards} />
          </div>
        </section>

        <section aria-labelledby="quiz-h" className="section-rule mt-12 pt-8">
          <h2 id="quiz-h" className="text-title3 font-semibold text-label">3 quiz questions</h2>
          <p className="mt-1 text-subheadline text-supporting">Pick an option to check what stuck.</p>
          <div className="mt-4">
            <Quiz items={page.quiz} storeUrl={studyStoreUrl(page.slug, "r")} />
          </div>
        </section>

        <section aria-labelledby="keep-h" className="section-rule mt-12 pt-8">
          <div className="flex flex-wrap items-baseline justify-between gap-4">
            <div>
              <h2 id="keep-h" className="text-title2 font-semibold text-label">Keep studying</h2>
              <p className="mt-1 text-callout text-supporting">More free guides to try next.</p>
            </div>
            <Link href="/study" prefetch={false} className="inline-flex min-h-11 items-center text-subheadline font-semibold text-rust-on-tint underline-offset-4 hover:underline">
              See all guides →
            </Link>
          </div>
          <ul className="mt-4 divide-y divide-divider border-y border-divider">
            {related.map((p) => (
              <li key={p.slug}>
                <Link href={`/study/${p.slug}`} prefetch={false} className="group flex min-h-14 items-center justify-between gap-4 py-4 transition-colors duration-150 hover:text-rust-on-tint">
                  <span className="flex min-w-0 items-center gap-3.5">
                    {p.video && (
                      <Image
                        src={`https://i.ytimg.com/vi/${p.video.id}/mqdefault.jpg`}
                        alt=""
                        width={96}
                        height={54}
                        unoptimized
                        className="aspect-video w-24 shrink-0 rounded-lg border border-divider object-cover"
                      />
                    )}
                    <span className="min-w-0">
                      <span className="block text-footnote font-semibold text-rust-on-tint">{p.subject}{p.video ? " · Video" : ""}</span>
                      <span className="block text-headline text-label transition-colors group-hover:text-rust-on-tint">{p.title}</span>
                    </span>
                  </span>
                  <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-supporting transition-transform duration-150 group-hover:translate-x-0.5" />
                </Link>
              </li>
            ))}
          </ul>
        </section>

        <section aria-labelledby="make-h" className="section-rule mt-12 pt-8">
          <p className="text-subheadline font-semibold text-rust-on-tint">Your own lessons</p>
          <h2 id="make-h" className="mt-1 text-title2 font-semibold text-label">Study anything, not just this</h2>
          <p className="mt-2 max-w-[32rem] text-callout text-supporting">Paste a YouTube link, upload a PDF or snap a textbook page. QuizliAI builds your notes, flashcards and quiz.</p>
          <div className="mt-5 flex flex-wrap items-center gap-3">
            <a
              href={studyStoreUrl(page.slug)}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary h-12 px-7"
            >
              Download for iPhone
              <span className="sr-only"> (opens the App Store)</span>
            </a>
            <Link href="/note" prefetch={false} className="btn-secondary h-12 px-7">
              Continue on web
            </Link>
          </div>
          <p className="mt-3">
            <Link href="/tools/youtube-to-notes" prefetch={false} className="inline-flex min-h-9 items-center text-footnote font-semibold text-supporting underline underline-offset-4 hover:text-label">
              How YouTube-to-notes works
            </Link>
          </p>
        </section>
        {page.status === "draft" && <p className="mt-6 text-footnote text-supporting">Draft preview. Not public.</p>}
      </main>
      <DownloadRail slug={page.slug} />
      <SiteFooter />
      {/* Room for the fixed download bar on phones, so the last footer line stays visible. */}
      <div aria-hidden="true" className="h-24 min-[500px]:hidden" />
    </>
  )
}
