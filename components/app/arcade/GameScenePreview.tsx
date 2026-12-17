import { Check, Timer } from "lucide-react";
import type { GameSlug } from "@/lib/arcade";

interface GameScenePreviewProps {
  slug: GameSlug;
  featured?: boolean;
}

/**
 * Handcrafted miniature gameplay stages for each of the five QuizliAI Arcade games.
 * Built with warm paper slips, ruled notebook textures, tokenized SVG hills, and a crisp
 * paper plane (no resting mascot in preview chrome; strictly >= 13px metadata labels).
 */
export function GameScenePreview({ slug, featured = false }: GameScenePreviewProps) {
  const heightClass = featured ? "h-44 sm:h-48" : "h-36 sm:h-40";

  switch (slug) {
    case "match":
      return (
        <div
          aria-hidden="true"
          className={`arcade-ruled-stage relative ${heightClass} w-full overflow-hidden rounded-xl border border-black/[0.06] dark:border-white/[0.08]`}
        >
          {/* Red notebook margin line */}
          <div className="pointer-events-none absolute inset-y-0 left-7 w-px bg-rust/20" />

          {/* Round timer pill */}
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-paper px-2.5 py-0.5 text-footnote font-semibold text-on-paper shadow-xs tabular">
            <Timer className="size-3.5 text-rust-on-paper" strokeWidth={2} />
            0:45
          </div>

          {/* Connecting thread SVG */}
          <svg
            viewBox="0 0 280 120"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
          >
            <path
              d="M 108 66 Q 140 44 172 64"
              stroke="var(--rust)"
              strokeWidth="2"
              strokeDasharray="4 4"
              strokeLinecap="round"
              className="opacity-55 transition-opacity duration-300 group-hover:opacity-100"
            />
          </svg>

          {/* Left term paper slip */}
          <div className="absolute left-3 top-1/2 w-[40%] max-w-[148px] -translate-y-1/2 -rotate-3 rounded-xl border border-black/10 bg-paper px-3 py-2 shadow-sm transition-all duration-300 ease-out group-hover:translate-x-1.5 group-hover:rotate-0 group-hover:border-success-on-paper/70 group-hover:shadow-md sm:left-5 sm:group-hover:translate-x-2">
            <span className="block text-footnote font-semibold text-on-paper-supporting">
              Term
            </span>
            <span className="block truncate text-subheadline font-semibold text-on-paper">
              Mitochondria
            </span>
          </div>

          {/* Right definition paper slip */}
          <div className="absolute right-3 top-1/2 w-[43%] max-w-[162px] -translate-y-1/2 rotate-3 rounded-xl border border-black/10 bg-paper px-3 py-2 shadow-sm transition-all duration-300 ease-out group-hover:-translate-x-1.5 group-hover:rotate-0 group-hover:border-success-on-paper/70 group-hover:shadow-md sm:right-5 sm:group-hover:-translate-x-2">
            <span className="block text-footnote font-semibold text-on-paper-supporting">
              Meaning
            </span>
            <span className="block truncate text-footnote font-medium text-on-paper">
              Cell energy source
            </span>
          </div>

          {/* Match stamp appears on hover */}
          <div className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 translate-y-1.5 items-center gap-1 rounded-full bg-success-on-paper px-2.5 py-0.5 text-footnote font-semibold text-white opacity-0 shadow-xs transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            <Check className="size-3.5" strokeWidth={2.5} />
            Paired
          </div>
        </div>
      );

    case "memory":
      return (
        <div
          aria-hidden="true"
          className={`arcade-dot-stage relative ${heightClass} flex w-full items-center justify-center overflow-hidden rounded-xl border border-black/[0.06] px-4 py-3 dark:border-white/[0.08]`}
        >
          <div className="grid w-full max-w-[276px] grid-cols-2 gap-2.5">
            {/* Top-left flipping card */}
            <div className="arcade-flip-perspective h-14 sm:h-16">
              <div className="arcade-flip-card arcade-flip-trigger relative h-full w-full">
                <div className="arcade-flip-face absolute inset-0 flex items-center justify-center rounded-xl border border-black/10 bg-paper-back-2 shadow-xs">
                  <span className="flex size-7 items-center justify-center rounded-full bg-rust/15 font-serif text-footnote font-bold text-rust-on-paper">
                    Q
                  </span>
                </div>
                <div className="arcade-flip-face arcade-flip-back absolute inset-0 flex flex-col justify-center rounded-xl border-2 border-success-on-paper bg-paper px-2.5 shadow-sm">
                  <span className="text-footnote font-semibold text-success-on-paper">
                    Match
                  </span>
                  <span className="truncate text-footnote font-semibold text-on-paper">
                    Ribosome
                  </span>
                </div>
              </div>
            </div>

            {/* Top-right resting face-down card */}
            <div className="flex h-14 items-center justify-center rounded-xl border border-black/10 bg-paper-back-1 shadow-xs transition-transform duration-300 group-hover:scale-[0.97] sm:h-16">
              <span className="flex size-7 items-center justify-center rounded-full bg-black/[0.06] font-serif text-footnote font-bold text-on-paper-supporting">
                Q
              </span>
            </div>

            {/* Bottom-left resting face-down card */}
            <div className="flex h-14 items-center justify-center rounded-xl border border-black/10 bg-paper-back-1 shadow-xs transition-transform duration-300 group-hover:scale-[0.97] sm:h-16">
              <span className="flex size-7 items-center justify-center rounded-full bg-black/[0.06] font-serif text-footnote font-bold text-on-paper-supporting">
                Q
              </span>
            </div>

            {/* Bottom-right flipping card (staggered) */}
            <div className="arcade-flip-perspective h-14 sm:h-16">
              <div
                className="arcade-flip-card arcade-flip-trigger relative h-full w-full"
                style={{ transitionDelay: "90ms" }}
              >
                <div className="arcade-flip-face absolute inset-0 flex items-center justify-center rounded-xl border border-black/10 bg-paper-back-2 shadow-xs">
                  <span className="flex size-7 items-center justify-center rounded-full bg-rust/15 font-serif text-footnote font-bold text-rust-on-paper">
                    Q
                  </span>
                </div>
                <div className="arcade-flip-face arcade-flip-back absolute inset-0 flex flex-col justify-center rounded-xl border-2 border-success-on-paper bg-paper px-2.5 shadow-sm">
                  <span className="text-footnote font-semibold text-success-on-paper">
                    Match
                  </span>
                  <span className="truncate text-footnote font-semibold text-on-paper">
                    Proteins
                  </span>
                </div>
              </div>
            </div>
          </div>

          <span className="absolute bottom-2 right-3 text-footnote font-semibold text-on-paper-supporting opacity-85 transition-opacity group-hover:opacity-0">
            Hover to flip
          </span>
        </div>
      );

    case "run":
      return (
        <div
          aria-hidden="true"
          className={`arcade-track-stage relative ${heightClass} w-full overflow-hidden rounded-xl border border-black/[0.06] dark:border-white/[0.08]`}
        >
          {/* Tokenized soft paper hills */}
          <svg
            viewBox="0 0 320 90"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-6 h-16 w-full"
          >
            <path
              d="M0 90 Q 70 30 155 62 T 320 44 L 320 90 Z"
              fill="var(--arcade-hill-far)"
            />
            <path
              d="M0 90 Q 110 48 220 72 T 320 58 L 320 90 Z"
              fill="var(--arcade-hill-near)"
            />
          </svg>

          {/* 3-lane answer gates */}
          <div className="relative z-10 mx-auto mt-3 grid w-[92%] grid-cols-3 gap-1.5">
            <div className="truncate rounded-lg border border-black/10 bg-paper/95 px-1.5 py-1 text-center text-footnote font-semibold text-on-paper-supporting shadow-xs">
              Vacuole
            </div>
            <div className="truncate rounded-lg border border-black/10 bg-paper px-1.5 py-1 text-center text-footnote font-bold text-on-paper shadow-xs transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-success-on-paper group-hover:text-success-on-paper">
              Plastid
            </div>
            <div className="truncate rounded-lg border border-black/10 bg-paper/95 px-1.5 py-1 text-center text-footnote font-semibold text-on-paper-supporting shadow-xs">
              Nucleus
            </div>
          </div>

          {/* Perspective road lane dashes */}
          <svg
            viewBox="0 0 240 80"
            className="pointer-events-none absolute inset-x-0 bottom-0 h-16 w-full"
            fill="none"
          >
            <line
              x1="92"
              y1="8"
              x2="78"
              y2="80"
              stroke="var(--on-paper-supporting)"
              strokeOpacity="0.35"
              strokeWidth="2"
              strokeDasharray="6 8"
              className="arcade-road-dash"
            />
            <line
              x1="148"
              y1="8"
              x2="162"
              y2="80"
              stroke="var(--on-paper-supporting)"
              strokeOpacity="0.35"
              strokeWidth="2"
              strokeDasharray="6 8"
              className="arcade-road-dash"
            />
          </svg>

          {/* Handcrafted paper airplane steering into center lane (matches QuizRun) */}
          <svg
            viewBox="0 0 72 72"
            className="pointer-events-none absolute bottom-1 left-1/2 z-10 size-12 -translate-x-1/2 transition-transform duration-300 ease-out group-hover:-translate-y-1.5 group-hover:scale-105"
          >
            <polygon points="36,10 10,58 34,47" fill="var(--paper)" stroke="var(--on-paper-supporting)" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="36,10 62,58 38,47" fill="var(--paper-back-2)" stroke="var(--on-paper-supporting)" strokeWidth="1.5" strokeLinejoin="round" />
            <polygon points="36,10 34,47 36,62 38,47" fill="var(--primary-fill)" />
          </svg>
        </div>
      );

    case "snake":
      return (
        <div
          aria-hidden="true"
          className={`arcade-grid-stage relative ${heightClass} w-full overflow-hidden rounded-xl border border-black/[0.06] dark:border-white/[0.08]`}
        >
          {/* Decoy slip */}
          <div className="absolute left-3.5 top-3 rounded-lg border border-black/10 bg-paper-back-1 px-2.5 py-0.5 text-footnote font-medium text-on-paper-supporting opacity-85">
            Vacuole
          </div>

          {/* Target answer token */}
          <div className="absolute right-3.5 top-3 inline-flex items-center gap-1.5 rounded-lg border border-black/15 bg-paper px-2.5 py-0.5 text-footnote font-semibold text-on-paper shadow-xs transition-all duration-300 group-hover:scale-105 group-hover:border-success-on-paper group-hover:shadow-sm">
            <span className="size-2 rounded-full bg-primary transition-colors group-hover:bg-success-on-paper" />
            Lysosome
          </div>

          {/* Paper-ribbon snake curving cleanly across grid cells */}
          <svg
            viewBox="0 0 260 120"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
          >
            <g className="transition-transform duration-300 ease-out group-hover:translate-x-2.5 group-hover:-translate-y-1.5">
              <path
                d="M 28 96 L 92 96 Q 112 96 112 76 L 112 68 Q 112 48 132 48 L 166 48"
                stroke="var(--primary-fill)"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              <path
                d="M 32 96 L 92 96 Q 112 96 112 76 L 112 68 Q 112 48 132 48 L 160 48"
                stroke="var(--paper)"
                strokeOpacity="0.5"
                strokeWidth="2.5"
                strokeDasharray="6 8"
                strokeLinecap="round"
              />
              <circle cx="166" cy="45" r="2.2" fill="var(--paper)" />
              <circle cx="166" cy="51" r="2.2" fill="var(--paper)" />
              <circle cx="167" cy="45" r="1" fill="var(--on-paper)" />
              <circle cx="167" cy="51" r="1" fill="var(--on-paper)" />
            </g>
          </svg>

          {/* +1 indicator */}
          <span className="absolute bottom-2.5 right-3.5 rounded-full bg-paper px-2.5 py-0.5 text-footnote font-semibold text-success-on-paper opacity-0 shadow-xs transition-all duration-300 group-hover:opacity-100">
            +1 streak
          </span>
        </div>
      );

    case "truefalse":
      return (
        <div
          aria-hidden="true"
          className={`arcade-deck-stage relative ${heightClass} flex w-full flex-col items-center justify-center overflow-hidden rounded-xl border border-black/[0.06] px-4 py-3 dark:border-white/[0.08]`}
        >
          {/* Layered 3-card warm paper stack */}
          <div className="relative h-20 w-full max-w-[232px]">
            <div className="absolute inset-x-3 top-2 h-full rounded-xl border border-black/[0.08] bg-paper-back-2" />
            <div className="absolute inset-x-1.5 top-1 h-full rounded-xl border border-black/[0.08] bg-paper-back-1 transition-transform duration-300 group-hover:-rotate-1" />
            <div className="relative flex h-full flex-col justify-between overflow-hidden rounded-xl border border-black/12 bg-paper px-3.5 py-2 pl-4 shadow-sm transition-all duration-300 ease-out group-hover:translate-x-2 group-hover:rotate-3 group-hover:border-success-on-paper/70 group-hover:shadow-md">
              <span className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
              <div className="flex items-center justify-between gap-2">
                <span className="text-footnote font-semibold text-on-paper-supporting">
                  Statement
                </span>
                <span className="rounded border border-success-on-paper/60 px-1.5 text-footnote font-bold text-success-on-paper opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  True
                </span>
              </div>
              <p className="truncate text-footnote font-semibold text-on-paper">
                Chloroplasts turn light into sugars.
              </p>
            </div>
          </div>

          {/* Mini tactile False / True pills */}
          <div className="mt-3 flex items-center gap-2">
            <span className="rounded-full border border-black/10 bg-paper px-3 py-0.5 text-footnote font-semibold text-on-paper-supporting">
              False
            </span>
            <span className="rounded-full border border-success-on-paper/40 bg-paper px-3 py-0.5 text-footnote font-bold text-success-on-paper transition-colors duration-300 group-hover:bg-success-on-paper group-hover:text-white">
              True
            </span>
          </div>
        </div>
      );
  }
}
