"use client";

import Link from "next/link";
import { useMemo, useRef, useState } from "react";
import { ArrowRight, ChevronRight } from "lucide-react";
import { AppShell, SKETCHED_WEB, readLocalFolders, type ShellFolder } from "@/components/app/shell/AppShell";
import type { SourceType } from "@/hooks/useGenerateContent";
import type { ContentItem, Profile, Topic } from "@/lib/types";
import type { StudyPositions } from "@/lib/studyPosition";
import { studyPages } from "@/content/study/pages";
import { DeckHero } from "./DeckHero";
import { EmptyHero } from "./EmptyHero";
import { NewNoteDialog } from "./NewNoteDialog";
import { RecentNotes } from "./RecentNotes";
import { SketchedCard, type SketchPreview } from "./SketchedCard";
import { ExamLensLink, SourceButtons } from "./SourceButtons";
import { pickHeroDeck } from "./pickDeck";

export interface HomeViewProps {
  profile: Profile;
  topics: Topic[];
  onGenerated: (updatedContent: ContentItem[]) => void;
  /** Saved flashcard positions per topic (lib/studyPosition). Picks the hero deck and its card. */
  positions?: StudyPositions;
  /** Newest Sketched drawing of the hero's note. Real pages pass none until the read route ships. */
  sketch?: SketchPreview | null;
  /** Overrides NEXT_PUBLIC_SKETCHED_WEB. Fixtures set it so screenshots show both layouts. */
  sketchedEnabled?: boolean;
  /** Reference time for the greeting and relative dates; fixtures pass a fixed value. */
  now?: Date;
  /** Fixture routes pass folders directly; the real page lets the shell read the local cache. */
  folders?: ShellFolder[];
  hideUsage?: boolean;
  signInHref?: string;
}

const STARTER_GUIDE_SLUGS = [
  "how-world-war-2-began-in-europe",
  "how-the-immune-system-works",
  "comma-splice",
];

function greeting(now: Date, profile: Profile) {
  const h = now.getHours();
  const part = h < 12 ? "morning" : h < 18 ? "afternoon" : "evening";
  if (profile.isGuestDefault || !profile.name.trim()) return `Good ${part}`;
  return `Good ${part}, ${profile.name}`;
}

/**
 * Home, Option A (approved 2026-11-06). Job: so a parent can get back into the last deck in
 * one click, and start a new note in two. Data in, markup out; loading lives in app/note/page.tsx
 * so /dev/fixtures/home renders this with sample data (W-10).
 */
export function HomeView({
  profile,
  topics,
  onGenerated,
  positions = {},
  sketch = null,
  sketchedEnabled = SKETCHED_WEB,
  now: givenNow,
  folders,
  hideUsage,
  signInHref,
}: HomeViewProps) {
  const [newNoteSource, setNewNoteSource] = useState<SourceType | null>(null);
  const opener = useRef<HTMLElement | null>(null);
  const openNewNote = (type: SourceType) => {
    opener.current = document.activeElement instanceof HTMLElement ? document.activeElement : null;
    setNewNoteSource(type);
  };
  const [now] = useState(() => givenNow ?? new Date());

  const deck = useMemo(() => pickHeroDeck(topics, positions), [topics, positions]);
  const showSketch = Boolean(sketchedEnabled && deck && sketch && sketch.noteId === deck.topic.id);

  // Folder names for the recent-note labels. Fixtures pass folders; the real page reads the
  // local cache (it renders client-side only, after the profile loads).
  const folderNames = useMemo(() => {
    const list = folders ?? (typeof window !== "undefined" ? readLocalFolders(profile.id) : []);
    return Object.fromEntries(list.map((f) => [f.id, f.name]));
  }, [folders, profile.id]);

  const liveGuides = useMemo(() => studyPages.filter((p) => p.status === "live"), []);
  const starterGuides = useMemo(() => {
    const bySlug = new Map(liveGuides.map((p) => [p.slug, p]));
    return STARTER_GUIDE_SLUGS.map((s) => bySlug.get(s)).filter((p) => p !== undefined);
  }, [liveGuides]);

  return (
    <AppShell profile={profile} family="home" folders={folders} hideUsage={hideUsage} signInHref={signInHref}>
      <main id="main" className="min-w-0 flex-1 overflow-y-auto">
        <div className="mx-auto flex w-full max-w-[70rem] flex-col gap-7 px-4 py-6 md:px-6 lg:px-8 lg:py-8">
          <h1 tabIndex={-1} className="text-title font-bold">{greeting(now, profile)}</h1>

          <div className={showSketch ? "grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,45rem)_minmax(20rem,1fr)]" : "max-w-[45rem]"}>
            {deck ? <DeckHero deck={deck} /> : <EmptyHero onPick={openNewNote} />}
            {showSketch && sketch && <SketchedCard sketch={sketch} />}
          </div>

          {deck && (
            <section aria-labelledby="new-note-from" className="flex flex-col gap-3">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1">
                <h2 id="new-note-from" className="text-headline">New note from</h2>
                <ExamLensLink />
              </div>
              <SourceButtons onPick={openNewNote} />
            </section>
          )}

          <RecentNotes topics={topics} now={now} folderNames={folderNames} />

          {topics.length === 0 && (
            <section aria-labelledby="starter-guides" className="flex flex-col gap-3.5">
              <div className="flex flex-wrap items-baseline justify-between gap-4">
                <div>
                  <h2 id="starter-guides" className="text-title2 font-semibold text-label">
                    Free study guides
                  </h2>
                  <p className="mt-0.5 text-subheadline text-supporting">
                    Ready-made notes, flashcards and quizzes across {liveGuides.length} topics.
                  </p>
                </div>
                <Link
                  href="/study"
                  className="inline-flex min-h-6 items-center gap-1 text-subheadline font-semibold text-rust-on-tint hover:underline"
                >
                  Browse all {liveGuides.length}
                  <ArrowRight aria-hidden="true" strokeWidth={2} className="size-4" />
                </Link>
              </div>
              <ul role="list" className="divide-y divide-divider border-y border-divider">
                {starterGuides.map((guide) => (
                  <li key={guide.slug} className="min-w-0">
                    <Link
                      href={`/study/${guide.slug}`}
                      className="group flex min-h-14 items-center justify-between gap-4 py-3.5 text-label transition-colors hover:text-rust-on-tint"
                    >
                      <span className="min-w-0">
                        <span className="block text-footnote font-semibold text-rust-on-tint">{guide.subject}</span>
                        <span className="mt-0.5 block truncate text-headline transition-colors group-hover:text-rust-on-tint">{guide.title}</span>
                        <span className="mt-0.5 block text-footnote text-supporting">
                          {guide.flashcards.length} flashcards · {guide.quiz.length} Q quiz
                        </span>
                      </span>
                      <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-5 shrink-0 text-supporting transition-transform duration-150 group-hover:translate-x-0.5" />
                    </Link>
                  </li>
                ))}
              </ul>
            </section>
          )}
        </div>
      </main>

      <NewNoteDialog
        source={newNoteSource}
        onClose={() => setNewNoteSource(null)}
        returnFocusTo={opener}
        profile={profile}
        onGenerated={(content) => {
          setNewNoteSource(null);
          onGenerated(content);
        }}
      />
    </AppShell>
  );
}
