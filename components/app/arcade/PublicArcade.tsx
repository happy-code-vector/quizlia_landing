import Link from "next/link";
import Image from "next/image";
import { ArrowRight } from "lucide-react";
import { SiteHeader } from "@/components/site-header";
import { SiteFooter } from "@/components/site-footer";
import { ArcadeHeroDemo } from "@/components/app/arcade/ArcadeHeroDemo";
import { GameScenePreview } from "@/components/app/arcade/GameScenePreview";
import { DesktopQrRail } from "@/components/app-qr";
import { APP_STORE_URL } from "@/lib/constants";
import type { GAMES, GameSlug } from "@/lib/arcade";

const GAME_META: Record<
  GameSlug,
  { mode: string; badge?: string; featured?: boolean }
> = {
  match: { mode: "60s Sprint", badge: "Most popular", featured: true },
  memory: { mode: "Card Pairs", badge: "Best for recall", featured: true },
  run: { mode: "3-Lane Dash" },
  snake: { mode: "Grid Chase" },
  truefalse: { mode: "Rapid Fire" },
};

/**
 * Public arcade (`/arcade`, signed out) on the welcome family, like the landing page.
 * Takes the game list as a prop so /dev/fixtures/welcome?state=arcade renders the same view (rule 10).
 * One rust capsule above the fold: "Play Match Rush". The h1 is the page's one serif line.
 */
export function PublicArcade({ games }: { games: typeof GAMES }) {
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <SiteHeader />
      <main id="main" className="mx-auto w-full max-w-[75rem] pl-4 pr-4 pb-12 pt-6 min-[500px]:pr-28 md:pl-6 lg:pl-8 lg:pr-36 lg:pb-16 lg:pt-9 min-[1440px]:pr-8">
        {/* Two-column editorial hero: copy left, playable warmup desk right */}
        <section
          aria-labelledby="arcade-h"
          className="grid items-center gap-10 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.02fr)] lg:gap-14"
        >
          <div className="max-w-[36rem]">
            <p className="inline-flex items-center rounded-full bg-rust-wash px-3 py-1 text-footnote font-semibold text-rust-on-tint">
              QuizliAI Arcade
            </p>
            <h1 id="arcade-h" className="mt-4 font-serif text-title text-label md:text-large-title lg:text-display">
              Games that make studying stick.
            </h1>
            <p className="mt-4 text-body text-supporting">
              Turn any class notes into five tactile arcade games. Try the 10-second warmup right here, or jump straight
              into a full round — no signup and no install needed.
            </p>
            <div className="mt-7 flex flex-col items-start gap-3 sm:flex-row">
              <Link href="/arcade/match" className="btn-primary h-12 px-7">
                Play Match Rush
                <ArrowRight aria-hidden="true" strokeWidth={2} className="size-4" />
              </Link>
              <Link href="/note" prefetch={false} className="btn-secondary h-12 px-7">
                Play with your notes
              </Link>
            </div>
            <p className="mt-4 text-footnote text-supporting">
              5 playable modes · Works on phone &amp; desktop · Free sample Biology deck
            </p>
          </div>

          <ArcadeHeroDemo />
        </section>

        {/* Asymmetric 6-column game showcase: 2 featured wide cards + 3 balanced cards below */}
        <section aria-labelledby="games-h" className="mt-10 lg:mt-14">
          <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
            <div>
              <h2 id="games-h" className="text-title2 font-semibold text-label lg:text-title">
                Five games, one deck
              </h2>
              <p className="mt-1 text-callout text-supporting">
                Hover or tap any stage to preview how the round plays—every mode drills the same flashcards.
              </p>
            </div>
            <span className="text-footnote font-semibold text-rust-on-tint">
              Sample deck: Cellular Biology (14 cards)
            </span>
          </div>

          <ul className="mt-7 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
            {games.map((game, idx) => {
              const meta = GAME_META[game.slug];
              const isFeatured = Boolean(meta.featured);
              const spanClass = isFeatured
                ? "lg:col-span-3"
                : idx === games.length - 1
                  ? "sm:col-span-2 lg:col-span-2"
                  : "lg:col-span-2";

              return (
                <li
                  key={game.slug}
                  className={`flex ${spanClass}`}
                >
                  <Link
                    href={`/arcade/${game.slug}`}
                    className="group ds-card flex w-full flex-col gap-4 overflow-hidden p-4 transition-[transform,box-shadow,border-color] duration-200 ease-[cubic-bezier(0.23,1,0.32,1)] hover:-translate-y-1 hover:shadow-[var(--card-shadow-raised)] active:translate-y-0 active:scale-[0.99] sm:p-5 dark:hover:border-white/20"
                  >
                    <GameScenePreview slug={game.slug} featured={isFeatured} />

                    <div className="flex flex-1 flex-col gap-1.5 px-0.5">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="rounded-full bg-secondary px-2.5 py-0.5 text-footnote font-semibold text-supporting">
                          {meta.mode}
                        </span>
                        {meta.badge && (
                          <span className="rounded-full bg-rust-wash px-2.5 py-0.5 text-footnote font-semibold text-rust">
                            {meta.badge}
                          </span>
                        )}
                      </div>

                      <h3 className="mt-1 text-title3 font-semibold text-label transition-colors group-hover:text-rust">
                        {game.name}
                      </h3>
                      <p className="text-subheadline text-supporting">{game.tagline}</p>
                    </div>

                    <div className="mt-auto flex items-center justify-between border-t border-divider pt-3.5 px-0.5">
                      <span className="inline-flex items-center gap-1.5 text-subheadline font-semibold text-rust">
                        Play demo<span className="sr-only"> of {game.name}</span>
                        <ArrowRight
                          aria-hidden="true"
                          strokeWidth={2}
                          className="size-4 transition-transform duration-200 group-hover:translate-x-1"
                        />
                      </span>
                      <span className="text-footnote font-medium text-supporting">
                        Instant play
                      </span>
                    </div>
                  </Link>
                </li>
              );
            })}
          </ul>
        </section>

        {/* Warm paper callout strip (index-card rule; zero resting bear chrome per CLAUDE.md) */}
        <section
          aria-labelledby="own-notes-h"
          className="relative mt-10 overflow-hidden rounded-[1.375rem] border border-divider bg-paper p-6 pl-8 text-on-paper shadow-[var(--card-shadow)] sm:p-7 sm:pl-9"
        >
          <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
          <div className="flex flex-col items-start justify-between gap-6 md:flex-row md:items-center">
            <div>
              <h2 id="own-notes-h" className="text-title2 font-semibold text-on-paper">
                Want to play with your actual test notes?
              </h2>
              <p className="mt-1 max-w-[36rem] text-subheadline text-on-paper-supporting">
                Paste a YouTube lecture, PDF chapter, or worksheet photo. QuizliAI builds your flashcards and unlocks
                all five arcade modes automatically.
              </p>
            </div>
            <div className="flex shrink-0 items-center gap-6">
              <Link
                href="/note"
                prefetch={false}
                className="inline-flex h-12 shrink-0 items-center gap-2 rounded-full bg-primary px-6 text-headline text-primary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:bg-primary-hover active:scale-[0.98]"
              >
                Build a free deck
                <ArrowRight aria-hidden="true" strokeWidth={2} className="size-4" />
              </Link>
              <div className="hidden shrink-0 flex-col items-center gap-1.5 lg:flex">
                <a href={APP_STORE_URL} target="_blank" rel="noopener noreferrer">
                  <Image
                    src="/app-qr.svg"
                    alt="QR code for QuizliAI on the App Store"
                    width={96}
                    height={96}
                    unoptimized
                    className="size-24 rounded-xl bg-white p-1.5 shadow-xs"
                  />
                </a>
                <p className="text-footnote text-on-paper-supporting">Scan for iPhone app</p>
              </div>
            </div>
          </div>
        </section>
      </main>
      <DesktopQrRail />
      <SiteFooter />
    </>
  );
}
