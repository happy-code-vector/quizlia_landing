import type { Metadata } from "next"
import Link from "next/link"
import { ChevronRight } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { studyPages } from "@/content/study/pages"
import { studyStoreUrl } from "@/lib/campaign"
import { DownloadRail } from "@/components/study/DownloadRail"
import { VideoCard } from "@/components/study/VideoCard"

const title = "Free study sets: flashcards and quizzes"
const description = "Free study sets on history, English, science and math. Each one has a short summary, 3 flashcards and a 3-question quiz."

export const metadata: Metadata = {
  title: `${title} | QuizliAI`,
  description,
  alternates: { canonical: "https://www.quizliai.com/study" },
  openGraph: { title, description, url: "/study", images: [{ url: "/og.png", width: 1200, height: 630 }] },
}

const ORDER = ["History", "English", "Biology", "Chemistry", "Physics", "Earth science", "Math"]
const subjectAnchor = (s: string) => `subject-${s.toLowerCase().replace(/\s+/g, "-")}`

export default function StudyHub() {
  const live = studyPages.filter((p) => p.status === "live")
  const subjects = [...ORDER, ...Array.from(new Set(live.map((p) => p.subject))).filter((s) => !ORDER.includes(s))]
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[75rem] pl-4 pr-4 pb-28 pt-8 min-[500px]:pb-16 min-[500px]:pr-28 md:pl-6 lg:pl-8 lg:pr-40 lg:pt-12 min-[1440px]:pr-8">
        <h1 className="font-serif text-large-title text-label">Free study sets</h1>
        <p className="mt-3 max-w-[40rem] text-body text-supporting">
          A short summary, 3 flashcards and a 3-question quiz on each topic. Free to read and try.
        </p>

        {subjects.map((subject, si) => {
          const items = live.filter((p) => p.subject === subject)
          if (items.length === 0) return null
          const withVideo = items.filter((p) => p.video)
          const plain = items.filter((p) => !p.video)
          return (
            <section
              key={subject}
              id={subjectAnchor(subject)}
              aria-labelledby={`h-${subjectAnchor(subject)}`}
              className="section-rule mt-10 pt-8 scroll-mt-6"
            >
              <div className="flex items-center gap-3">
                <span aria-hidden="true" className="h-6 w-1 rounded-full bg-primary" />
                <h2 id={`h-${subjectAnchor(subject)}`} className="text-title2 font-semibold text-label">{subject}</h2>
                <span className="tabular rounded-full bg-control px-2.5 py-0.5 text-footnote font-semibold text-supporting">
                  {items.length} guides
                </span>
              </div>
              {withVideo.length > 0 && (
                <ul className="mt-5 grid gap-6 sm:grid-cols-2 xl:grid-cols-3">
                  {withVideo.map((p, i) => (
                    <li key={p.slug} className="h-full">
                      <VideoCard page={p} eager={si === 0 && i < 3} />
                    </li>
                  ))}
                </ul>
              )}
              {plain.length > 0 && (
                <ul className="mt-5 grid gap-x-10 border-t border-divider md:grid-cols-2">
                  {plain.map((p) => (
                    <li key={p.slug} className="border-b border-divider">
                      <Link
                        href={`/study/${p.slug}`}
                        prefetch={false}
                        className="group flex min-h-14 items-center justify-between gap-3 py-3.5 transition-colors duration-150 hover:text-rust-on-tint"
                      >
                        <span className="min-w-0">
                          <span className="block text-headline text-label transition-colors group-hover:text-rust-on-tint">{p.title}</span>
                          <span className="mt-0.5 block text-footnote text-supporting">Notes · 3 cards · Quiz</span>
                        </span>
                        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-supporting transition-transform duration-150 group-hover:translate-x-0.5" />
                      </Link>
                    </li>
                  ))}
                </ul>
              )}
            </section>
          )
        })}

        <section aria-labelledby="hub-cta" className="section-rule mt-12 pt-8">
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <p className="text-subheadline font-semibold text-rust-on-tint">Your own lessons</p>
              <h2 id="hub-cta" className="mt-1 text-title2 font-semibold text-label">Want to study your own material?</h2>
              <p className="mt-1.5 text-callout text-supporting">Make notes, flashcards and quizzes from any YouTube link, PDF or photo.</p>
            </div>
            <div className="flex flex-wrap items-center gap-3">
              <a
                href={studyStoreUrl("hub")}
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
          </div>
        </section>
      </main>
      <DownloadRail slug="hub" />
      <SiteFooter />
      {/* Room for the fixed download bar on phones, so the last footer line stays visible. */}
      <div aria-hidden="true" className="h-24 min-[500px]:hidden" />
    </>
  )
}
