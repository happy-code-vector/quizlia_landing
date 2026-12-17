"use client"

import { useState } from "react"
import { ChevronLeft, ChevronRight, List, Layers } from "lucide-react"

export type StudyFlashcardItem = { q: string; a: string }

const navBtnClass =
  "inline-flex size-11 items-center justify-center rounded-full border border-divider bg-card text-label transition-[border-color,background-color,transform] duration-150 ease-[cubic-bezier(0.2,0,0,1)] hover:border-input active:scale-[0.97]"

export function StudyFlashcards({ cards }: { cards: StudyFlashcardItem[] }) {
  const [index, setIndex] = useState(0)
  const [flipped, setFlipped] = useState(false)
  const [listView, setListView] = useState(false)

  if (cards.length === 0) return null
  const card = cards[index]!

  const step = (delta: number) => {
    setFlipped(false)
    setIndex((cur) => (cur + delta + cards.length) % cards.length)
  }

  return (
    <div>
      {!listView ? (
        <div className="relative pt-2">
          {/* Stacked index-card depth behind the active warm paper card */}
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-4 bottom-0 top-5 translate-y-2 rotate-[1.4deg] rounded-2xl border border-black/[0.08] bg-paper-back-2 shadow-xs"
          />
          <div
            aria-hidden="true"
            className="pointer-events-none absolute inset-x-2 bottom-0 top-3.5 translate-y-1 -rotate-[1deg] rounded-2xl border border-black/[0.08] bg-paper-back-1 shadow-xs"
          />

          <button
            type="button"
            aria-pressed={flipped}
            aria-label={flipped ? `Answer: ${card.a}. Select to show prompt` : `Prompt: ${card.q}. Select to show answer`}
            onClick={() => setFlipped((v) => !v)}
            onKeyDown={(e) => {
              if (e.key === "ArrowRight") {
                e.preventDefault()
                step(1)
              } else if (e.key === "ArrowLeft") {
                e.preventDefault()
                step(-1)
              }
            }}
            className="relative block min-h-[14rem] w-full rounded-2xl text-left [perspective:1000px]"
          >
            <span data-flipped={flipped} className="study-flip absolute inset-0 block">
              <span
                aria-hidden="true"
                className="study-face study-face-front absolute inset-0 flex flex-col justify-center overflow-hidden rounded-2xl border border-black/[0.10] bg-paper px-7 py-6 pl-8 text-on-paper shadow-card"
              >
                <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
                <span className="text-footnote font-semibold uppercase tracking-wide text-on-paper-supporting">
                  Prompt · {index + 1} of {cards.length}
                </span>
                <span className="mt-2 font-serif text-title3 leading-snug text-on-paper md:text-title2">
                  {card.q}
                </span>
              </span>

              <span
                aria-hidden="true"
                className="study-face study-face-back absolute inset-0 flex flex-col justify-center overflow-hidden rounded-2xl border border-black/[0.10] bg-paper px-7 py-6 pl-8 text-on-paper shadow-card"
              >
                <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-success-on-paper" />
                <span className="text-footnote font-semibold uppercase tracking-wide text-success-on-paper">
                  Answer
                </span>
                <span className="mt-2 text-body font-medium leading-relaxed text-on-paper">
                  {card.a}
                </span>
              </span>
            </span>
          </button>

          {/* Keep all card text in the DOM for search engines & assistive linear reading */}
          <dl className="sr-only">
            {cards.map((c) => (
              <div key={c.q}>
                <dt>{c.q}</dt>
                <dd>{c.a}</dd>
              </div>
            ))}
          </dl>
        </div>
      ) : (
        <dl className="divide-y divide-divider border-y border-divider">
          {cards.map((c, idx) => (
            <div key={c.q} className="py-5">
              <dt className="flex items-baseline gap-3 text-headline text-label">
                <span className="tabular text-footnote font-semibold text-rust-on-tint">0{idx + 1}</span>
                <span>{c.q}</span>
              </dt>
              <dd className="mt-1.5 pl-7 text-callout text-supporting">{c.a}</dd>
            </div>
          ))}
        </dl>
      )}

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3">
        {!listView ? (
          <div className="flex items-center gap-3">
            <button type="button" aria-label="Previous card" onClick={() => step(-1)} className={navBtnClass}>
              <ChevronLeft aria-hidden="true" strokeWidth={1.75} className="size-5" />
            </button>
            <span className="tabular text-subheadline text-supporting" aria-live="polite">
              {index + 1} of {cards.length} · Tap card to flip
            </span>
            <button type="button" aria-label="Next card" onClick={() => step(1)} className={navBtnClass}>
              <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5" />
            </button>
          </div>
        ) : (
          <span className="text-subheadline text-supporting">{cards.length} cards</span>
        )}

        <button
          type="button"
          onClick={() => setListView((v) => !v)}
          className="inline-flex min-h-11 items-center gap-2 text-subheadline font-semibold text-rust-on-tint underline-offset-4 hover:underline"
        >
          {listView ? (
            <>
              <Layers aria-hidden="true" strokeWidth={1.75} className="size-4" />
              Study as deck
            </>
          ) : (
            <>
              <List aria-hidden="true" strokeWidth={1.75} className="size-4" />
              Read all {cards.length}
            </>
          )}
        </button>
      </div>
    </div>
  )
}
