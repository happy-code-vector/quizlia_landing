import Image from "next/image";
import { Check, Sparkles, Timer } from "lucide-react";
import type { GameSlug } from "@/lib/arcade";

interface GameScenePreviewProps {
  slug: GameSlug;
  featured?: boolean;
}

/**
 * Handcrafted miniature gameplay stages for each of the five QuizliAI Arcade games.
 * Built with warm paper slips, ruled notebook textures, QuizliAI's bear mascot, and
 * hover/focus choreography so every card conveys how the game actually plays.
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
          <div className="absolute right-3 top-3 inline-flex items-center gap-1 rounded-full border border-black/[0.08] bg-paper px-2.5 py-1 text-[11px] font-semibold text-on-paper shadow-xs tabular">
            <Timer className="size-3 text-rust" strokeWidth={2} />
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
          <div className="absolute left-3 top-1/2 w-[38%] max-w-[144px] -translate-y-1/2 -rotate-3 rounded-xl border border-black/10 bg-paper px-2.5 py-2 shadow-sm transition-all duration-300 ease-out group-hover:translate-x-1.5 group-hover:rotate-0 group-hover:border-success-on-paper/70 group-hover:shadow-md sm:left-5 sm:w-[40%] sm:px-3 sm:py-2.5 sm:group-hover:translate-x-2">
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-on-paper-supporting sm:text-[10px]">
              Term
            </span>
            <span className="mt-0.5 block truncate text-[12px] font-semibold text-on-paper sm:text-[13px]">
              Mitochondria
            </span>
          </div>

          {/* Right definition paper slip */}
          <div className="absolute right-3 top-1/2 w-[41%] max-w-[156px] -translate-y-1/2 rotate-3 rounded-xl border border-black/10 bg-paper px-2.5 py-2 shadow-sm transition-all duration-300 ease-out group-hover:-translate-x-1.5 group-hover:rotate-0 group-hover:border-success-on-paper/70 group-hover:shadow-md sm:right-5 sm:w-[43%] sm:px-3 sm:py-2.5 sm:group-hover:-translate-x-2">
            <span className="block text-[9px] font-semibold uppercase tracking-wider text-on-paper-supporting sm:text-[10px]">
              Definition
            </span>
            <span className="mt-0.5 block truncate text-[11px] font-medium text-on-paper sm:text-[12px]">
              Powers cell energy
            </span>
          </div>

          {/* Match stamp appears on hover */}
          <div className="absolute bottom-3 left-1/2 inline-flex -translate-x-1/2 translate-y-1.5 items-center gap-1 rounded-full bg-success-on-paper px-2.5 py-0.5 text-[11px] font-semibold text-white opacity-0 shadow-xs transition-all duration-300 ease-out group-hover:translate-y-0 group-hover:opacity-100 group-focus-visible:translate-y-0 group-focus-visible:opacity-100">
            <Check className="size-3" strokeWidth={2.5} />
            Paired!
          </div>
        </div>
      );

    case "memory":
      return (
        <div
          aria-hidden="true"
          className={`arcade-dot-stage relative ${heightClass} flex w-full items-center justify-center overflow-hidden rounded-xl border border-black/[0.06] px-4 py-3 dark:border-white/[0.08]`}
        >
          <div className="grid w-full max-w-[270px] grid-cols-2 gap-2.5">
            {/* Top-left flipping card (Pair A) */}
            <div className="arcade-flip-perspective h-14 sm:h-16">
              <div className="arcade-flip-card arcade-flip-trigger relative h-full w-full">
                {/* Back face */}
                <div className="arcade-flip-face absolute inset-0 flex items-center justify-center rounded-xl border border-black/10 bg-paper-back-2 shadow-xs">
                  <span className="flex size-7 items-center justify-center rounded-full bg-rust/15 font-serif text-xs font-bold text-rust">
                    Q
                  </span>
                </div>
                {/* Revealed front face */}
                <div className="arcade-flip-face arcade-flip-back absolute inset-0 flex flex-col justify-center rounded-xl border-2 border-success-on-paper bg-paper px-2.5 shadow-sm">
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-success-on-paper">
                    Match
                  </span>
                  <span className="truncate text-[12px] font-semibold text-on-paper">
                    Ribosome
                  </span>
                </div>
              </div>
            </div>

            {/* Top-right resting face-down card */}
            <div className="flex h-14 items-center justify-center rounded-xl border border-black/10 bg-paper-back-1 shadow-xs transition-transform duration-300 group-hover:scale-[0.97] sm:h-16">
              <span className="flex size-7 items-center justify-center rounded-full bg-black/[0.06] font-serif text-xs font-bold text-on-paper-supporting">
                Q
              </span>
            </div>

            {/* Bottom-left resting face-down card */}
            <div className="flex h-14 items-center justify-center rounded-xl border border-black/10 bg-paper-back-1 shadow-xs transition-transform duration-300 group-hover:scale-[0.97] sm:h-16">
              <span className="flex size-7 items-center justify-center rounded-full bg-black/[0.06] font-serif text-xs font-bold text-on-paper-supporting">
                Q
              </span>
            </div>

            {/* Bottom-right flipping card (Pair B, staggered delay) */}
            <div className="arcade-flip-perspective h-14 sm:h-16">
              <div
                className="arcade-flip-card arcade-flip-trigger relative h-full w-full"
                style={{ transitionDelay: "90ms" }}
              >
                <div className="arcade-flip-face absolute inset-0 flex items-center justify-center rounded-xl border border-black/10 bg-paper-back-2 shadow-xs">
                  <span className="flex size-7 items-center justify-center rounded-full bg-rust/15 font-serif text-xs font-bold text-rust">
                    Q
                  </span>
                </div>
                <div className="arcade-flip-face arcade-flip-back absolute inset-0 flex flex-col justify-center rounded-xl border-2 border-success-on-paper bg-paper px-2.5 shadow-sm">
                  <span className="text-[9px] font-semibold uppercase tracking-wider text-success-on-paper">
                    Match
                  </span>
                  <span className="truncate text-[11px] font-semibold text-on-paper">
                    Builds proteins
                  </span>
                </div>
              </div>
            </div>
          </div>

          <span className="absolute bottom-2 right-3 text-[10px] font-semibold text-on-paper-supporting opacity-80 transition-opacity group-hover:opacity-0">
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
          {/* Soft paper hills along the horizon */}
          <svg
            viewBox="0 0 320 90"
            preserveAspectRatio="none"
            className="pointer-events-none absolute inset-x-0 top-6 h-16 w-full"
          >
            <path
              d="M0 90 Q 70 30 155 62 T 320 44 L 320 90 Z"
              className="fill-[#C9DFC7]/75 dark:fill-[#22392E]/85"
            />
            <path
              d="M0 90 Q 110 48 220 72 T 320 58 L 320 90 Z"
              className="fill-[#B7D4B6]/70 dark:fill-[#1A2D24]/90"
            />
          </svg>

          {/* 3-lane answer gates */}
          <div className="relative z-10 mx-auto mt-3 grid w-[88%] grid-cols-3 gap-1.5">
            <div className="rounded-lg border border-black/10 bg-paper/90 px-1.5 py-1 text-center text-[10px] font-semibold text-on-paper-supporting shadow-xs">
              Vacuole
            </div>
            <div className="rounded-lg border border-black/10 bg-paper px-1.5 py-1 text-center text-[10px] font-bold text-on-paper shadow-xs transition-all duration-300 group-hover:-translate-y-0.5 group-hover:border-success-on-paper group-hover:text-success-on-paper">
              Chloroplast
            </div>
            <div className="rounded-lg border border-black/10 bg-paper/90 px-1.5 py-1 text-center text-[10px] font-semibold text-on-paper-supporting shadow-xs">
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

          {/* Real QuizliAI bear mascot dashing into center lane */}
          <Image
            src="/mascot/quizliai_mascot_hero.webp"
            alt=""
            width={56}
            height={56}
            className="pointer-events-none absolute bottom-1.5 left-1/2 z-10 size-14 -translate-x-[76%] object-contain drop-shadow-sm transition-transform duration-300 ease-out group-hover:-translate-x-1/2 group-hover:-translate-y-1.5 group-hover:scale-105"
          />
        </div>
      );

    case "snake":
      return (
        <div
          aria-hidden="true"
          className={`arcade-grid-stage relative ${heightClass} w-full overflow-hidden rounded-xl border border-black/[0.06] dark:border-white/[0.08]`}
        >
          {/* Decoy slip */}
          <div className="absolute left-3.5 top-3 rounded-lg border border-black/10 bg-paper-back-1 px-2 py-1 text-[10px] font-medium text-on-paper-supporting opacity-80">
            Vacuole
          </div>

          {/* Target answer token */}
          <div className="absolute right-3.5 top-4 inline-flex items-center gap-1 rounded-lg border border-black/15 bg-paper px-2.5 py-1 text-[11px] font-semibold text-on-paper shadow-xs transition-all duration-300 group-hover:scale-105 group-hover:border-success-on-paper group-hover:shadow-sm">
            <Sparkles className="size-3 text-rust transition-colors group-hover:text-success-on-paper" />
            Lysosome
          </div>

          {/* Paper-ribbon snake curving cleanly across grid cells */}
          <svg
            viewBox="0 0 260 120"
            className="pointer-events-none absolute inset-0 h-full w-full"
            fill="none"
          >
            <g className="transition-transform duration-300 ease-out group-hover:translate-x-2.5 group-hover:-translate-y-1.5">
              {/* Tail-to-head curved ribbon */}
              <path
                d="M 28 96 L 92 96 Q 112 96 112 76 L 112 68 Q 112 48 132 48 L 166 48"
                stroke="#B85818"
                strokeWidth="14"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
              {/* Subtle notebook stripe along the ribbon */}
              <path
                d="M 32 96 L 92 96 Q 112 96 112 76 L 112 68 Q 112 48 132 48 L 160 48"
                stroke="#FBF7EE"
                strokeOpacity="0.45"
                strokeWidth="2.5"
                strokeDasharray="6 8"
                strokeLinecap="round"
              />
              {/* Snake eyes */}
              <circle cx="166" cy="45" r="2.2" fill="#FBF7EE" />
              <circle cx="166" cy="51" r="2.2" fill="#FBF7EE" />
              <circle cx="167" cy="45" r="1" fill="#1D1D1F" />
              <circle cx="167" cy="51" r="1" fill="#1D1D1F" />
            </g>
          </svg>

          {/* +1 pop */}
          <span className="absolute bottom-2.5 right-3.5 rounded-full bg-success-on-paper/15 px-2 py-0.5 text-[10px] font-bold text-success-on-paper opacity-0 transition-all duration-300 group-hover:opacity-100">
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
          <div className="relative h-20 w-full max-w-[216px]">
            <div className="absolute inset-x-3 top-2 h-full rounded-xl border border-black/[0.08] bg-paper-back-2" />
            <div className="absolute inset-x-1.5 top-1 h-full rounded-xl border border-black/[0.08] bg-paper-back-1 transition-transform duration-300 group-hover:-rotate-1" />
            <div className="relative flex h-full flex-col justify-between rounded-xl border border-black/12 bg-paper px-3 py-2 shadow-sm transition-all duration-300 ease-out group-hover:translate-x-2 group-hover:rotate-3 group-hover:border-success-on-paper/70 group-hover:shadow-md">
              <div className="flex items-center justify-between">
                <span className="text-[9px] font-semibold uppercase tracking-wider text-on-paper-supporting">
                  Statement
                </span>
                <span className="rounded border border-success-on-paper/60 px-1.5 py-px text-[9px] font-extrabold tracking-wider text-success-on-paper opacity-0 transition-opacity duration-300 group-hover:opacity-100">
                  TRUE
                </span>
              </div>
              <p className="line-clamp-2 text-[11px] font-semibold leading-snug text-on-paper">
                Chloroplasts turn light into sugars.
              </p>
            </div>
          </div>

          {/* Mini tactile False / True buttons */}
          <div className="mt-3 flex items-center gap-2">
            <span className="rounded-full border border-black/10 bg-paper px-3 py-0.5 text-[10px] font-semibold text-on-paper-supporting">
              False
            </span>
            <span className="rounded-full border border-success-on-paper/40 bg-paper px-3 py-0.5 text-[10px] font-bold text-success-on-paper transition-colors duration-300 group-hover:bg-success-on-paper group-hover:text-white">
              True
            </span>
          </div>
        </div>
      );
  }
}
