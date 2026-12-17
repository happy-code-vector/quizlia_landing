import Image from "next/image"
import Link from "next/link"
import { ArrowRight, Check, ChevronDown } from "lucide-react"
import { APP_STORE_URL } from "@/lib/constants"
import { LazyVideo } from "@/components/landing/lazy-video"

// Landing sections below the hero. Server components: every word is in the server-rendered HTML.
// Section headings are sans (one serif line per screen, lock rule 2; the serif line is the hero h1).

const h2 = "text-title2 font-semibold text-label lg:text-title"
const lead = "mt-2 text-body text-supporting"
const section = "mx-auto w-full max-w-[75rem] scroll-mt-4 px-4 md:px-6 lg:px-8"

export function Primary({ children = "Download for iPhone" }: { children?: React.ReactNode }) {
  return (
    <a
      href={APP_STORE_URL}
      target="_blank"
      rel="noopener noreferrer"
      className="inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-headline text-primary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-primary-hover active:scale-[0.98] active:bg-primary-active"
    >
      {children}
      <span className="sr-only"> (opens the App Store)</span>
    </a>
  )
}

export function Secondary({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link
      href={href}
      prefetch={false}
      className="inline-flex h-12 items-center justify-center rounded-full border border-divider bg-card px-7 text-headline text-label transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:border-input active:bg-hover-fill"
    >
      {children}
    </Link>
  )
}

const tiles = [
  {
    step: "1",
    title: "Add a lesson",
    description: "Paste a YouTube link or web page, upload a PDF, or take a photo of a textbook page.",
    video: "/tiles/learn-from-any-link.mp4",
    poster: "/tiles/learn-from-any-link.jpg",
  },
  {
    step: "2",
    title: "Read the notes",
    description: "A two-hour lecture becomes a short set of notes you can read in five minutes.",
    video: "/tiles/youtube-summaries.mp4",
    poster: "/tiles/youtube-summaries.jpg",
  },
  {
    step: "3",
    title: "Take the quiz",
    description: "Flashcards and a quiz from the same lesson show what still needs work before the test.",
    video: "/tiles/quiz-yourself.mp4",
    poster: "/tiles/quiz-yourself.jpg",
  },
]

export function HowItWorks() {
  return (
    <section id="how-it-works" aria-labelledby="how-h" className={`${section} py-8 lg:py-12`}>
      <h2 id="how-h" className={h2}>How it works</h2>
      <p className={lead}>One lesson in, a full study set out.</p>
      <ol className="mt-5 grid gap-6 md:grid-cols-3 lg:gap-7">
        {tiles.map((t) => (
          <li key={t.title} className="flex flex-col">
            <div className="overflow-hidden rounded-xl border border-divider shadow-card">
              <LazyVideo src={t.video} poster={t.poster} label={`${t.title}: demo video`} />
            </div>
            <div className="pt-3.5">
              <p className="tabular text-subheadline font-semibold text-rust-on-tint">Step {t.step}</p>
              <h3 className="mt-1 text-title3 font-semibold text-label">{t.title}</h3>
              <p className="mt-1 text-subheadline text-supporting">{t.description}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  )
}

const audiences = [
  {
    kind: "parents" as const,
    eyebrow: "For parents",
    title: "One account, up to four kids",
    points: [
      "A profile for each child, with their own notes and quizzes",
      "Study sets from the books and videos you already teach with",
      "The Family plan covers every profile",
    ],
  },
  {
    kind: "students" as const,
    eyebrow: "For students",
    title: "Study from what you already have",
    points: [
      "Lectures, PDFs, web pages and photos of your notes",
      "History, science, English and languages",
      "Quiz yourself before the test does",
    ],
  },
]

function AudienceStrip({ kind }: { kind: "parents" | "students" }) {
  if (kind === "parents") {
    return (
      <div aria-hidden="true" className="flex flex-wrap items-center gap-2">
        <span className="inline-flex items-center gap-2 rounded-full border border-rust/40 bg-card px-3 py-1 text-footnote font-semibold text-label">
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-primary text-footnote font-semibold text-primary-foreground">
            M
          </span>
          Maya · 12 sets
        </span>
        <span className="inline-flex items-center gap-2 rounded-full border border-divider bg-card px-3 py-1 text-footnote font-semibold text-label">
          <span className="inline-flex size-5 items-center justify-center rounded-full bg-control text-footnote font-semibold text-label">
            L
          </span>
          Leo · 8 sets
        </span>
        <span className="inline-flex items-center rounded-full border border-dashed border-input px-3 py-1 text-footnote font-medium text-supporting">
          +2 kids
        </span>
      </div>
    )
  }

  return (
    <div aria-hidden="true" className="flex flex-wrap items-center gap-2">
      <span className="rounded-full border border-divider bg-card px-3 py-1 text-footnote font-semibold text-label">
        PDF · Ch. 4
      </span>
      <span className="rounded-full border border-divider bg-card px-3 py-1 text-footnote font-semibold text-label">
        Video · 18m
      </span>
      <ArrowRight strokeWidth={2} className="size-3.5 shrink-0 text-rust-on-tint" />
      <span className="inline-flex items-center gap-1.5 rounded-full border border-rust/40 bg-card px-3 py-1 text-footnote font-semibold text-label">
        <Check strokeWidth={2.25} className="size-3.5 text-success" />
        Notes, cards &amp; quiz
      </span>
    </div>
  )
}

export function Audiences() {
  return (
    <section aria-labelledby="who-h" className={`${section} py-8 lg:py-12`}>
      <div className="border-t border-divider pt-8 lg:pt-12">
        <h2 id="who-h" className={h2}>Made for families and students</h2>
        <div className="mt-6 grid gap-8 md:grid-cols-2 md:gap-0 md:divide-x md:divide-divider">
          {audiences.map((a, idx) => (
            <div
              key={a.eyebrow}
              className={
                idx === 0
                  ? "md:pr-8 lg:pr-12"
                  : "border-t border-divider pt-6 md:border-t-0 md:pl-8 md:pt-0 lg:pl-12"
              }
            >
              <AudienceStrip kind={a.kind} />
              <p className="mt-4 text-subheadline font-semibold text-rust-on-tint">{a.eyebrow}</p>
              <h3 className="mt-1 text-title3 font-semibold text-label">{a.title}</h3>
              <ul className="mt-3 space-y-2">
                {a.points.map((p) => (
                  <li key={p} className="flex items-start gap-2.5 text-callout text-label">
                    <span aria-hidden="true" className="mt-2 size-1.5 shrink-0 rounded-full bg-rust-on-tint" />
                    <span>{p}</span>
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>
      </div>
    </section>
  )
}

// Live features only (image, PDF, YouTube, web page; notes, flashcards, quizzes; profiles).
const faqs = [
  {
    question: "What does QuizliAI do?",
    answer:
      "QuizliAI turns a YouTube video, PDF, web page or photo of a page into organized notes, flashcards and a quiz, so you can study the material instead of rewriting it.",
  },
  {
    question: "Can I use it for more than one child?",
    answer:
      "Yes. One parent account holds up to four child profiles, and each child keeps their own notes and quizzes. The Family plan covers all of them.",
  },
  {
    question: "Is QuizliAI ok to use at school?",
    answer:
      "Yes. QuizliAI helps you learn the material and check what you know. It does not write assignments for you.",
  },
  {
    question: "Is QuizliAI available for iPhone and Android?",
    answer:
      "QuizliAI is on the App Store for iPhone. Android is coming soon. The web app works in any browser at quizliai.com/note.",
  },
  {
    question: "Is QuizliAI free?",
    answer:
      "You can download QuizliAI and start for free. For unlimited notes and study materials, upgrade to a premium plan at any time.",
  },
]

const faqJsonLd = {
  "@context": "https://schema.org",
  "@type": "FAQPage",
  mainEntity: faqs.map((f) => ({
    "@type": "Question",
    name: f.question,
    acceptedAnswer: { "@type": "Answer", text: f.answer },
  })),
}

export function Faq() {
  return (
    <section id="faq" aria-labelledby="faq-h" className={`${section} py-8 lg:py-12`}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(faqJsonLd).replace(/</g, "\\u003c") }}
      />
      <div className="border-t border-divider pt-8 lg:pt-12">
        <div className="grid gap-6 lg:grid-cols-[minmax(0,0.85fr)_minmax(0,1.75fr)] lg:gap-12">
          <div>
            <h2 id="faq-h" className={h2}>Questions</h2>
            <p className={lead}>Answers for parents and students.</p>
            <p className="mt-3 text-subheadline text-supporting">
              Want to try a finished set first?{" "}
              <Link href="/study" prefetch={false} className="font-semibold text-rust-on-tint underline underline-offset-4">
                Browse free study sets
              </Link>
              .
            </p>
          </div>
          <div className="divide-y divide-divider border-y border-divider">
            {faqs.map((f) => (
              <details key={f.question} className="group">
                <summary className="flex min-h-12 list-none items-center justify-between gap-4 py-3.5 text-left text-headline text-label transition-colors duration-150 hover:text-rust-on-tint [&::-webkit-details-marker]:hidden">
                  <span>{f.question}</span>
                  <ChevronDown
                    aria-hidden="true"
                    strokeWidth={1.75}
                    className="size-5 shrink-0 text-supporting transition-transform duration-200 ease-[cubic-bezier(0.2,0,0,1)] group-open:rotate-180"
                  />
                </summary>
                <p className="pb-4 pr-8 text-callout text-supporting">{f.answer}</p>
              </details>
            ))}
          </div>
        </div>
      </div>
    </section>
  )
}

const companies = ["Spotify", "Morgan Stanley", "NYSE / ICE", "City National Bank"]

export function Founder() {
  return (
    <section id="about" aria-labelledby="about-h" className={`${section} py-8 lg:py-12`}>
      <div className="border-t border-divider pt-8 lg:pt-12">
        <h2 id="about-h" className={h2}>Who builds QuizliAI</h2>
        <div className="mt-5 grid gap-6 md:grid-cols-[10rem_minmax(0,1fr)] md:items-start lg:gap-10">
          <div className="flex items-center gap-4 md:block">
            <Image
              src="/founder.jpg"
              alt="Ahmad Rasheed"
              width={144}
              height={144}
              sizes="112px"
              className="size-20 shrink-0 rounded-full object-cover md:size-28"
            />
            <div className="md:mt-3">
              <p className="text-title3 font-semibold text-label">Ahmad Rasheed</p>
              <p className="text-subheadline text-supporting">Founder</p>
            </div>
          </div>
          <div className="max-w-[42rem] space-y-3 text-body text-label">
            <p>
              Ahmad has spent over a decade building technology products at {companies.slice(0, -1).join(", ")} and{" "}
              {companies[companies.length - 1]}.
            </p>
            <p>
              He built QuizliAI because his kids are in school and he wanted a better way to supplement their schooling at
              home. QuizliAI turns the links, PDFs and pages students already have into notes, flashcards and quizzes, so
              studying takes less setup and more practice.
            </p>
          </div>
        </div>
      </div>
    </section>
  )
}

export function ClosingCta() {
  return (
    <section aria-labelledby="cta-h" className={`${section} pb-10 pt-4 lg:pb-14 lg:pt-6`}>
      <div className="relative overflow-hidden rounded-[1.375rem] border border-divider bg-paper p-6 text-center text-on-paper shadow-card sm:p-7 lg:flex lg:items-center lg:justify-between lg:gap-8 lg:px-9 lg:py-8 lg:text-left">
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
        <div className="lg:pl-2">
          <h2 id="cta-h" className="text-title2 font-semibold text-on-paper lg:text-title">
            Start with the lesson you have today
          </h2>
          <p className="mt-1.5 text-body text-on-paper-supporting">Free to download. Android is coming soon.</p>
          <div className="mt-5 flex flex-col items-center gap-3 sm:flex-row lg:items-start">
            <Primary />
            <Link
              href="/note"
              prefetch={false}
              className="inline-flex h-12 items-center justify-center rounded-full border border-black/15 bg-paper-back-1 px-7 text-headline text-on-paper transition-[border-color,background-color] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:border-black/30 hover:bg-paper-back-2"
            >
              Continue on web
            </Link>
          </div>
        </div>
        <div className="hidden flex-col items-center gap-1.5 lg:flex">
          <Image src="/app-qr.svg" alt="QR code for QuizliAI on the App Store" width={112} height={112} unoptimized className="size-24 rounded-xl bg-white p-1.5 shadow-xs" />
          <p className="text-footnote text-on-paper-supporting">Scan with your iPhone camera</p>
        </div>
      </div>
    </section>
  )
}
