"use client"

import { useRef, useState } from "react"
import Image from "next/image"
import Link from "next/link"
import { Check, X } from "lucide-react"

type Q = { q: string; options: string[]; answer: number; why: string }

const LETTERS = ["A", "B", "C", "D", "E", "F"]

const primary =
  "inline-flex h-12 items-center justify-center rounded-full bg-primary px-7 text-headline text-primary-foreground transition-[background-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-primary-hover active:scale-[0.98] active:bg-primary-active"

// What the result summary says for each score.
function result(right: number, total: number) {
  if (right === total) {
    return { head: `${right} out of ${total}. You know your stuff.`, body: "Keep it going. Pick another free set.", bear: "celebrate" }
  }
  if (right >= total - 1) {
    return { head: `${right} out of ${total}. So close.`, body: "Look at the one you missed, then try again.", bear: "think" }
  }
  return { head: `${right} out of ${total}. Worth another look.`, body: "Look at what you missed, then try again.", bear: "think" }
}

// Workbook quiz: open hairline-divided questions and circular A/B/C/D option rows (no card boxes).
export function Quiz({ items, storeUrl }: { items: Q[]; storeUrl: string }) {
  const [picked, setPicked] = useState<(number | null)[]>(items.map(() => null))
  const list = useRef<HTMLOListElement>(null)
  const answered = picked.filter((p) => p !== null).length
  const done = answered === items.length
  const right = picked.filter((p, i) => p === items[i].answer).length
  const r = done ? result(right, items.length) : null
  const [review, setReview] = useState(false)
  const missed = items.map((it, i) => ({ it, i, p: picked[i] })).filter((m) => m.p !== null && m.p !== m.it.answer)

  return (
    <div>
      <p className="sr-only" role="status">
        {r ? r.head : ""}
      </p>
      <ol ref={list} className="divide-y divide-divider border-y border-divider">
        {items.map((item, i) => {
          const p = picked[i]
          const isDone = p !== null
          return (
            <li key={item.q} className="py-7">
              <p className="tabular text-footnote font-semibold uppercase tracking-wide text-rust-on-tint">
                Question 0{i + 1}
              </p>
              <p className="mt-1.5 text-title3 font-semibold text-label">{item.q}</p>
              <ul className="mt-4 space-y-1.5">
                {item.options.map((o, j) => {
                  const isRight = isDone && j === item.answer
                  const isWrong = isDone && j === p && j !== item.answer
                  return (
                    <li key={o}>
                      <button
                        type="button"
                        disabled={isDone}
                        aria-pressed={p === j}
                        onClick={() => setPicked((s) => s.map((v, k) => (k === i ? j : v)))}
                        className={`group flex min-h-11 w-full items-center justify-between gap-3 rounded-xl px-3 py-2.5 text-left text-callout text-label transition-[background-color,transform,opacity] duration-[140ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${
                          isRight
                            ? "bg-card/90 font-semibold ring-1 ring-success"
                            : isWrong
                              ? "bg-card/75 ring-1 ring-danger"
                              : isDone
                                ? "opacity-50"
                                : "hover:bg-card/70 active:scale-[0.99]"
                        }`}
                      >
                        <span className="flex min-w-0 items-center gap-3">
                          {isRight ? (
                            <span className="grid size-7 shrink-0 place-items-center rounded-full bg-success text-white">
                              <Check aria-hidden="true" strokeWidth={2.25} className="size-4" />
                            </span>
                          ) : isWrong ? (
                            <span className="grid size-7 shrink-0 place-items-center rounded-full border border-danger bg-card text-danger">
                              <X aria-hidden="true" strokeWidth={2.25} className="size-4" />
                            </span>
                          ) : (
                            <span
                              className={`tabular grid size-7 shrink-0 place-items-center rounded-full border border-divider text-footnote font-semibold transition-colors ${
                                isDone
                                  ? "text-supporting"
                                  : "bg-card/85 text-supporting group-hover:border-rust group-hover:text-rust"
                              }`}
                            >
                              {LETTERS[j] ?? j + 1}
                            </span>
                          )}
                          <span>{o}</span>
                        </span>
                        {isRight && (
                          <span className="shrink-0 text-footnote font-semibold text-label">Correct</span>
                        )}
                        {isWrong && (
                          <span className="shrink-0 text-footnote font-semibold text-supporting">Your pick</span>
                        )}
                      </button>
                    </li>
                  )
                })}
              </ul>
              {isDone && (
                <p
                  className={`mt-3.5 border-l-2 pl-3.5 text-subheadline text-supporting ${
                    p === item.answer ? "border-success" : "border-rust"
                  }`}
                  role="status"
                >
                  <span className="font-semibold text-label">{p === item.answer ? "Correct. " : "Not quite. "}</span>
                  {item.why}
                </p>
              )}
            </li>
          )
        })}
      </ol>

      {r && (
        <div className="border-b border-divider py-7 motion-safe:animate-[fadeUp_220ms_cubic-bezier(0.2,0,0,1)]">
          <div className="flex items-center gap-5 md:gap-6">
            <Image src={`/mascot/quizliai_mascot_${r.bear}.webp`} alt="" width={69} height={128} className="h-28 w-auto shrink-0" />
            <div className="min-w-0">
              <p className="text-title3 font-semibold text-label">{r.head}</p>
              <p className="mt-1 text-callout text-supporting">{r.body}</p>
              <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2">
                {missed.length > 0 ? (
                  <button type="button" aria-expanded={review} aria-controls="missed-list" onClick={() => setReview((v) => !v)} className={primary}>
                    {review ? "Hide answers" : "See what you missed"}
                  </button>
                ) : (
                  <Link href="/study" className={primary}>
                    More free sets
                  </Link>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setPicked(items.map(() => null))
                    setReview(false)
                    // The result block disappears, so move keyboard focus to the first answer instead of losing it.
                    requestAnimationFrame(() => list.current?.querySelector<HTMLButtonElement>("button:not([disabled])")?.focus())
                  }}
                  className="min-h-11 text-subheadline font-semibold text-rust-on-tint underline-offset-4 hover:underline"
                >
                  Try again
                </button>
              </div>
            </div>
          </div>
          {missed.length > 0 && review && (
            <ul id="missed-list" className="mt-5 divide-y divide-divider border-t border-divider">
              {missed.map(({ it, i }) => (
                <li key={it.q} className="py-4">
                  <p className="text-subheadline font-semibold text-label">
                    Question {i + 1}. {it.q}
                  </p>
                  <p className="mt-1 text-subheadline text-label">Right answer: {it.options[it.answer]}</p>
                  <p className="mt-1 text-subheadline text-supporting">{it.why}</p>
                </li>
              ))}
            </ul>
          )}
          <p className="mt-4 text-subheadline text-supporting">
            Want this for your own notes?{" "}
            <a href={storeUrl} target="_blank" rel="noopener noreferrer" className="font-semibold text-rust-on-tint underline underline-offset-4">
              Get the QuizliAI app<span className="sr-only"> (opens the App Store)</span>
            </a>
          </p>
        </div>
      )}
    </div>
  )
}
