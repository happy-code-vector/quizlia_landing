"use client";

import type { CSSProperties } from "react";
import { useState } from "react";
import Link from "next/link";
import { ArrowRight, ChevronRight } from "lucide-react";
import { CardDialog } from "@/components/app/CardDialog";
import { GameScenePreview } from "@/components/app/arcade/GameScenePreview";
import { GAMES, type GameSlug } from "@/lib/arcade";

export interface ArcadeViewProps {
  /** Notes that have flashcards. */
  topics: { id: string; title: string }[];
  profileId: number | string;
}

const MODE_LABELS: Record<GameSlug, { mode: string; featured?: boolean }> = {
  match: { mode: "60s Sprint", featured: true },
  memory: { mode: "Card Pairs", featured: true },
  run: { mode: "3-Lane Dash" },
  snake: { mode: "Grid Chase" },
  truefalse: { mode: "Rapid Fire" },
};

/** Arcade on the study surface. No rust capsule here: every game card offers the same two actions. */
export function ArcadeView({ topics, profileId }: ArcadeViewProps) {
  const [pickerFor, setPickerFor] = useState<GameSlug | null>(null);
  const game = GAMES.find((g) => g.slug === pickerFor);

  return (
    <main id="main" className="min-w-0 flex-1 overflow-y-auto">
      <div className="mx-auto flex w-full max-w-[72rem] flex-col gap-6 px-4 py-6 md:px-6 lg:px-8 lg:py-8">
        <header className="flex flex-col gap-1.5">
          <h1 tabIndex={-1} className="font-serif text-title font-semibold lg:text-large-title">
            Arcade
          </h1>
          <p className="text-callout text-supporting">
            Five tactile study games that drill your flashcards. Pick a note to play or warm up with a demo.
          </p>
        </header>

        <ul className="grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-6">
          {GAMES.map((g, idx) => {
            const meta = MODE_LABELS[g.slug];
            const isFeatured = Boolean(meta.featured);
            const spanClass = isFeatured
              ? "lg:col-span-3"
              : idx === GAMES.length - 1
                ? "sm:col-span-2 lg:col-span-2"
                : "lg:col-span-2";

            return (
              <li
                key={g.slug}
                className={`arcade-reveal group ds-card flex flex-col gap-4 overflow-hidden p-4 transition-all duration-300 ease-out hover:-translate-y-1 hover:shadow-[var(--card-shadow-raised)] sm:p-5 dark:hover:border-white/20 ${spanClass}`}
                style={{ "--reveal-delay": `${idx * 50}ms` } as CSSProperties}
              >
                <GameScenePreview slug={g.slug} featured={isFeatured} />

                <div className="flex flex-1 flex-col gap-1.5 px-0.5">
                  <span className="self-start rounded-full bg-secondary px-2.5 py-0.5 text-[11px] font-semibold text-supporting">
                    {meta.mode}
                  </span>
                  <h2 className="mt-0.5 text-title3 font-semibold">{g.name}</h2>
                  <p className="text-subheadline text-supporting">{g.tagline}</p>
                </div>

                <div className="mt-auto flex flex-wrap items-center gap-x-4 gap-y-2 border-t border-divider pt-3.5 px-0.5">
                  <button type="button" onClick={() => setPickerFor(g.slug)} className="btn-secondary">
                    Pick a note<span className="sr-only"> for {g.name}</span>
                  </button>
                  <Link
                    href={`/note/play/${g.slug}?mock=1`}
                    className="inline-flex min-h-11 items-center gap-1 text-subheadline font-semibold text-rust hover:underline"
                  >
                    Try a demo<span className="sr-only"> of {g.name}</span>
                    <ArrowRight aria-hidden="true" strokeWidth={2} className="size-3.5" />
                  </Link>
                </div>
              </li>
            );
          })}
        </ul>
      </div>

      <CardDialog
        open={!!pickerFor}
        onOpenChange={(v) => !v && setPickerFor(null)}
        title={game ? `Play ${game.name}` : "Play"}
        description={topics.length ? "Choose a note with flashcards." : undefined}
        wide
      >
        {topics.length === 0 ? (
          <div className="flex flex-col gap-4">
            <p className="text-callout text-supporting">
              None of your notes have flashcards yet. Make a note on Home, or try the demo deck.
            </p>
            {pickerFor && (
              <Link href={`/note/play/${pickerFor}?mock=1`} className="btn-secondary self-start">
                Try the demo deck
              </Link>
            )}
          </div>
        ) : (
          <ul className="flex flex-col gap-2">
            {topics.map((t) => (
              <li key={t.id}>
                <Link
                  href={`/note/play/${pickerFor}?noteId=${encodeURIComponent(t.id)}&profileId=${profileId}`}
                  className="flex min-h-12 items-center gap-3 rounded-2xl border border-divider bg-card px-4 py-3 text-headline hover:border-input"
                >
                  <span className="min-w-0 flex-1 break-words">{t.title}</span>
                  <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-supporting" />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </CardDialog>
    </main>
  );
}
