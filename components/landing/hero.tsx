import Image from "next/image"
import { LiveDemo } from "@/components/landing/live-demo"
import { Primary, Secondary } from "@/components/landing/sections"
import { APP_STORE_URL } from "@/lib/constants"

// Hero copy is server-rendered (section 11: view-source holds the h1 and hero copy).
// The h1 is the page's one serif line (lock rule 2). One rust capsule above the fold (lock rule 4).

function HeroCopy() {
  return (
    <div className="max-w-[34rem]">
      <p className="text-subheadline font-semibold text-rust-on-tint">For families and students</p>
      <h1 id="hero-h" className="mt-2.5 font-serif text-title text-label md:text-large-title lg:text-display">
        <span className="sm:block">Paste anything.</span> <span className="sm:block">Get quizzed.</span>
      </h1>
      <p className="mt-3 text-body text-supporting">
        Turn a YouTube video, PDF, web page or photo of a page into notes, flashcards and a quiz. One family account
        covers up to four kids.
      </p>
      <div className="mt-6 flex flex-col items-start gap-3 sm:flex-row">
        <Primary />
        <Secondary href="/note">Continue on web</Secondary>
      </div>
      <p className="mt-3.5 text-footnote font-medium text-supporting">
        Free to start on iPhone &amp; Web · Up to 4 kid profiles · Android coming soon
      </p>
      <a
        href={APP_STORE_URL}
        target="_blank"
        rel="noopener noreferrer"
        className="group mt-5 hidden items-center gap-3.5 rounded-2xl border border-divider bg-card/85 p-2.5 pr-4 shadow-pill transition-[border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-input active:scale-[0.99] lg:inline-flex"
      >
        <span className="shrink-0 rounded-xl border border-black/10 bg-white p-1">
          <Image
            src="/app-qr.svg"
            alt="QR code to download QuizliAI on the App Store"
            width={68}
            height={68}
            unoptimized
            className="size-[4.25rem]"
          />
        </span>
        <span className="flex flex-col">
          <span className="text-subheadline font-semibold text-label transition-colors group-hover:text-rust">
            Scan for the iPhone app
          </span>
          <span className="text-footnote text-supporting">
            Point your camera to open the App Store
          </span>
        </span>
      </a>
    </div>
  )
}

/** The live demo is the hero object, beside the copy at 1024+ (AR picked this layout over a card deck hero, 2026-11-07). */
export function HeroDemo() {
  return (
    <section aria-labelledby="hero-h" className="mx-auto w-full max-w-[75rem] px-4 pb-6 pt-5 md:px-6 lg:px-8 lg:pb-10 lg:pt-8">
      <div className="grid grid-cols-1 items-center gap-8 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)] lg:gap-10">
        <HeroCopy />
        <div id="demo" className="min-w-0 scroll-mt-4">
          <h2 className="sr-only">Try the demo</h2>
          <LiveDemo hero />
        </div>
      </div>
    </section>
  )
}
