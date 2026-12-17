import type { Metadata } from "next"
import Link from "next/link"
import { ChevronDown } from "lucide-react"
import { SiteHeader } from "@/components/site-header"
import { SiteFooter } from "@/components/site-footer"
import { JsonLd } from "@/components/study/JsonLd"
import { DownloadRail } from "@/components/study/DownloadRail"

const URL = "https://www.quizliai.com/tools/youtube-to-notes"

const faqs = [
  {
    q: "Can I turn any YouTube video into notes?",
    a: "Most videos work. The video needs captions that QuizliAI can read. If it has none, QuizliAI tells you so and does not count it against your daily limit.",
  },
  {
    q: "What do I get from one video?",
    a: "A set of notes, flashcards and a multiple-choice quiz built from what is said in the video.",
  },
  {
    q: "Can I use it for something other than a video?",
    a: "Yes. You can also start from a PDF, a photo of a page, or text you paste in.",
  },
  {
    q: "Is it free?",
    a: "You can start free with limited use. Paid plans raise the daily limits, and the Family plan covers up to four kids.",
  },
  {
    q: "Are the questions always right?",
    a: "No tool is. The questions come from the video, so a video with mistakes gives questions with mistakes. Check anything important against your textbook or teacher.",
  },
]

export const metadata: Metadata = {
  title: "YouTube video to notes, flashcards and quiz | QuizliAI",
  description:
    "Paste a YouTube link and QuizliAI makes notes, flashcards and a quiz from the video. Works with PDFs and photos of pages too.",
  alternates: { canonical: URL },
  openGraph: {
    title: "YouTube video to notes, flashcards and quiz",
    description: "Paste a YouTube link. Get notes, flashcards and a quiz.",
    url: "/tools/youtube-to-notes",
    images: [{ url: "/og.png", width: 1200, height: 630 }],
  },
}

export default function YoutubeToNotesPage() {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <JsonLd
        data={{
          "@context": "https://schema.org",
          "@graph": [
            {
              "@type": "WebApplication",
              name: "QuizliAI YouTube to notes",
              url: URL,
              applicationCategory: "EducationalApplication",
              operatingSystem: "Web, iOS",
              description: "Turns a YouTube video, PDF or photo of a page into notes, flashcards and a quiz.",
            },
            {
              "@type": "FAQPage",
              mainEntity: faqs.map((f) => ({
                "@type": "Question",
                name: f.q,
                acceptedAnswer: { "@type": "Answer", text: f.a },
              })),
            },
          ],
        }}
      />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[45rem] pl-4 pr-4 pb-28 pt-8 min-[500px]:pb-16 min-[500px]:pr-28 md:pl-6 min-[940px]:pr-6 lg:pt-12">
        <h1 className="font-serif text-large-title text-label">Turn a YouTube video into notes, flashcards and a quiz</h1>
        <p className="mt-4 text-body text-label">
          Paste the link to a lesson, lecture or explainer. QuizliAI reads the captions and builds a set you can study from, so you do not have to pause the video and write things down.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-3">
          <Link
            href="/note"
            prefetch={false}
            className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-headline text-primary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-primary-hover active:scale-[0.98]"
          >
            Make my first set
          </Link>
          <Link
            href="/study"
            prefetch={false}
            className="inline-flex min-h-11 items-center text-subheadline font-semibold text-rust-on-tint underline-offset-4 hover:underline"
          >
            See free study sets first
          </Link>
        </div>

        <h2 className="mt-12 text-title2 font-semibold text-label">How it works</h2>
        <ol className="mt-4 divide-y divide-divider border-y border-divider">
          {[
            ["Paste a link", "Copy the address of any YouTube video that has captions."],
            ["Wait a moment", "QuizliAI reads the transcript and writes the notes, flashcards and quiz."],
            ["Study", "Flip the flashcards, take the quiz, and review the questions you missed."],
          ].map(([t, d], i) => (
            <li key={t} className="flex items-baseline gap-4 py-5">
              <span aria-hidden="true" className="tabular text-title3 font-semibold text-rust-on-tint">
                0{i + 1}
              </span>
              <span>
                <span className="block text-headline text-label">{t}</span>
                <span className="mt-1 block text-callout text-supporting">{d}</span>
              </span>
            </li>
          ))}
        </ol>

        <h2 className="mt-12 text-title2 font-semibold text-label">Questions</h2>
        <div className="mt-4 divide-y divide-divider border-y border-divider">
          {faqs.map((f) => (
            <details key={f.q} className="group">
              <summary className="flex min-h-14 list-none items-center justify-between gap-4 py-4 text-left text-headline text-label transition-colors duration-150 hover:text-rust-on-tint [&::-webkit-details-marker]:hidden">
                <span>{f.q}</span>
                <ChevronDown
                  aria-hidden="true"
                  strokeWidth={1.75}
                  className="size-5 shrink-0 text-supporting transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-180"
                />
              </summary>
              <p className="pb-5 pr-8 text-callout text-supporting">{f.a}</p>
            </details>
          ))}
        </div>
      </main>
      <DownloadRail slug="youtube-to-notes" />
      <SiteFooter />
      {/* Room for the fixed download bar on phones, so the last footer line stays visible. */}
      <div aria-hidden="true" className="h-24 min-[500px]:hidden" />
    </>
  )
}
