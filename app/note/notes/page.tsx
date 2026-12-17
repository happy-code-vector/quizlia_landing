"use client";

import { useEffect, useState, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Link from "next/link";
import { ChevronRight, Play } from "lucide-react";
import { AppShell } from "@/components/app/shell/AppShell";
import { useToast } from "@/components/app/ToastContainer";
import { getAllStudyGuides, type StudyGuide } from "@/lib/studyGuide";
import { studyPages } from "@/content/study/pages";
import { persistProfileContent, loadProfileContent, mergeIOSNotesIntoContent, pullRemoteChats, tombstoneIOSNoteIfAny } from "@/lib/notesSync";
import { syncProfileFolders } from "@/lib/folderSync";
import { onSnapshot, collection, doc } from "firebase/firestore";
import { db, auth, isFirebaseConfigured } from "@/lib/firebase";
import { CreateFolderModal } from "@/components/app/CreateFolderModal";
import { RenameModal } from "@/components/app/RenameModal";
import { MoveFolderModal } from "@/components/app/MoveFolderModal";
import { ItemActionsMenu } from "@/components/app/ItemActionsMenu";
import { GenerateContentSheet } from "@/components/app/GenerateContentSheet";
import { FolderTile } from "@/components/app/notes/FolderTile";
import { TopicCard } from "@/components/app/notes/TopicCard";
import { Topic, ContentItem, Profile, removeTopicItems } from "@/lib/types";
import { ensureCurrentProfile } from "@/lib/profileStore";
import { Icon } from "@/components/app/Icon";

interface Folder {
  id: string;
  name: string;
  icon: string;
  createdAt: string;
  updatedAt?: string;
  deletedAt?: string | null;
  clientOrigin?: "web" | "ios";
}

// Group stored content items into note-bearing topics (keeps folderId)
function buildTopics(content: ContentItem[]): Topic[] {
  const topicMap = new Map<string, Topic>();

  for (const item of content) {
    const sourceId = item.sourceId || `legacy_${item.id}`;

    if (!topicMap.has(sourceId)) {
      topicMap.set(sourceId, {
        id: sourceId,
        title: item.renamedTitle || item.sourceName || item.title || "Unknown",
        renamedTitle: item.renamedTitle,
        sourceType: (item.sourceType as Topic["sourceType"]) || "url",
        sourceUrl: item.sourceType === "youtube" || item.sourceType === "url" ? item.sourceName : undefined,
        createdAt: item.createdAt,
        folderId: item.folderId,
      });
    }

    const topic = topicMap.get(sourceId)!;
    if (item.type === "notes" && item.data) {
      topic.note = item.data;
      if (!topic.renamedTitle && item.data.title && item.data.title.length > 10) {
        topic.title = item.data.title;
      }
    } else if (item.type === "flashcards" && item.data?.flashcards) {
      topic.flashcards = item.data.flashcards;
    } else if (item.type === "quiz" && item.data?.quizzes) {
      topic.quiz = item.data.quizzes;
    }
  }

  return Array.from(topicMap.values())
    .filter((t) => t.note)
    .sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
}

// useSearchParams requires a Suspense boundary during prerendering in this
// Next.js version — see node_modules/next/dist/docs/ (use-search-params.md).
export default function NotesPage() {
  return (
    <Suspense fallback={null}>
      <NotesExplorer />
    </Suspense>
  );
}

function NotesExplorer() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const { showToast } = useToast();
  const [profile, setProfile] = useState<Profile | null>(null);
  const [topics, setTopics] = useState<Topic[]>([]);
  const [folders, setFolders] = useState<Folder[]>([]);
  const [studyGuides, setStudyGuides] = useState<StudyGuide[]>([]);
  const [studyGuidesLoading, setStudyGuidesLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string | null>(null);

  // Toolbar + modal state
  const [generateSheetOpen, setGenerateSheetOpen] = useState(false);
  const [createFolderOpen, setCreateFolderOpen] = useState(false);
  const [renameFolderTarget, setRenameFolderTarget] = useState<Folder | null>(null);
  const [renameTopicTarget, setRenameTopicTarget] = useState<Topic | null>(null);
  const [moveTopicTarget, setMoveTopicTarget] = useState<Topic | null>(null);

  // Tombstoned (remote-deleted) folders stay in state but are hidden by the UI.
  const visibleFolders = folders.filter((f) => !f.deletedAt);

  // Folder view resolution from the URL (?folder=all|none|<id>)
  const folderParam = searchParams.get("folder");
  const isSpecialView = folderParam === "all" || folderParam === "none";
  const activeFolder = !folderParam || isSpecialView
    ? null
    : visibleFolders.find((f) => f.id === folderParam) || null;
  const isRootView = !activeFolder && !isSpecialView;

  useEffect(() => {
    if (typeof window !== "undefined") {
      const profileData = ensureCurrentProfile();
      setProfile(profileData);
      // Folders follow the account: local cache first, then cloud merge.
      syncProfileFolders(profileData).then(setFolders);

      // Load content and convert to topics
      const storedContent = localStorage.getItem(`content_${profileData.id}`);
      if (!storedContent) {
        // First visit on this device: pull content synced from other
        // devices / the iOS app, cache it, and reload once to display.
        loadProfileContent(profileData).then((cloud) => {
          if (cloud) window.location.reload();
        });
      }
      if (storedContent) {
        setTopics(buildTopics(JSON.parse(storedContent)));
      }
    }
  }, [router]);

  // Fetch public study guides
  useEffect(() => {
    async function fetchStudyGuides() {
      const data = await getAllStudyGuides();
      setStudyGuides(data);
      setStudyGuidesLoading(false);
    }
    fetchStudyGuides();
  }, []);

  // Per-visit cloud sync (signed-in only; each piece no-ops when signed out
  // or unchanged): folder registry (remote tombstones unsort via the hook),
  // the idempotent iOS-notes merge, and web↔web chat reconciliation.
  useEffect(() => {
    if (!profile) return;
    let cancelled = false;

    const stripFolderFromContent = (folderId: string) => {
      if (!profile || typeof window === "undefined") return;
      const storedContent = localStorage.getItem(`content_${profile.id}`);
      if (storedContent) {
        const content = JSON.parse(storedContent).map((item: ContentItem) =>
          item.folderId === folderId ? { ...item, folderId: undefined } : item
        );
        persistProfileContent(profile, content);
      }
      setTopics((prev) =>
        prev.map((t) => (t.folderId === folderId ? { ...t, folderId: undefined } : t))
      );
    };

    (async () => {
      // pullRemoteChats' result is intentionally unused here: chat lives in
      // its own keys and is read fresh by the topic page on open.
      const [mergedFolders, notesAdded] = await Promise.all([
        syncProfileFolders(profile, { onRemoteDelete: stripFolderFromContent }),
        mergeIOSNotesIntoContent(profile),
        pullRemoteChats(profile),
      ]);
      if (cancelled) return;
      setFolders(mergedFolders as Folder[]);
      if (notesAdded && typeof window !== "undefined") {
        const stored = localStorage.getItem(`content_${profile.id}`);
        if (stored) {
          try {
            setTopics(buildTopics(JSON.parse(stored)));
          } catch {
            // leave the current list in place
          }
        }
      }
    })();

    return () => {
      cancelled = true;
    };
  }, [profile]);

  // Real-time refresh: iOS (or another browser) writing this profile's
  // cloud docs re-runs the per-visit pull without a page reload — the
  // mirror of the iOS app's snapshot listeners. A visibility flip
  // (tab hidden → shown) is the cheap catch-up for backgrounded time.
  useEffect(() => {
    if (!profile || typeof window === "undefined") return;
    if (!isFirebaseConfigured() || !db || !auth?.currentUser) return;

    const uid = auth.currentUser.uid;
    let firstNotesFire = true;
    let firstFoldersFire = true;
    let timer: ReturnType<typeof setTimeout> | undefined;

    const refresh = () => {
      if (timer) clearTimeout(timer);
      timer = setTimeout(async () => {
        // Same idempotent pieces the per-visit effect runs, including the
        // remote-folder-delete strip so topics unsort live as on mount.
        const strip = (folderId: string) => {
          const stored = localStorage.getItem(`content_${profile.id}`);
          if (stored) {
            const content = JSON.parse(stored).map((item: ContentItem) =>
              item.folderId === folderId ? { ...item, folderId: undefined } : item
            );
            persistProfileContent(profile, content);
          }
          setTopics((prev) =>
            prev.map((t) => (t.folderId === folderId ? { ...t, folderId: undefined } : t))
          );
        };

        const [mergedFolders, notesAdded] = await Promise.all([
          syncProfileFolders(profile, { onRemoteDelete: strip }),
          mergeIOSNotesIntoContent(profile),
          pullRemoteChats(profile),
        ]);
        setFolders(mergedFolders as Folder[]);
        if (notesAdded) {
          const stored = localStorage.getItem(`content_${profile.id}`);
          if (stored) {
            try {
              setTopics(buildTopics(JSON.parse(stored)));
            } catch {
              // leave the current list in place
            }
          }
        }
      }, 1500);
    };

    const unsubNotes = onSnapshot(
      collection(db, "users", uid, "profiles", String(profile.id), "notes"),
      (snap) => {
        if (firstNotesFire) {
          firstNotesFire = false;
          return;
        }
        // Only server-origin writes — this tab's own pushes echo back
        // with hasPendingWrites == true.
        if (snap.docChanges().some((c) => c.doc.metadata.hasPendingWrites === false)) {
          refresh();
        }
      },
      () => {
        // Listener errors (e.g. signed out elsewhere) just go quiet.
      }
    );

    const unsubFolders = onSnapshot(
      doc(db, "users", uid, "profiles", String(profile.id), "folders", "folderRegistry"),
      (snap) => {
        if (firstFoldersFire) {
          firstFoldersFire = false;
          return;
        }
        if (snap.metadata.hasPendingWrites === false) refresh();
      },
      () => {}
    );

    const onVisible = () => {
      if (document.visibilityState === "visible") refresh();
    };
    document.addEventListener("visibilitychange", onVisible);

    return () => {
      unsubNotes();
      unsubFolders();
      document.removeEventListener("visibilitychange", onVisible);
      if (timer) clearTimeout(timer);
    };
  }, [profile]);

  // Folders (parity with the iOS app's folder organization)
  const persistFolders = (next: Folder[]) => {
    setFolders(next);
    if (profile && typeof window !== "undefined") {
      localStorage.setItem(`folders_${profile.id}`, JSON.stringify(next));
      syncProfileFolders(profile).catch(() => {});
    }
  };

  const handleCreateFolder = (name: string, icon: string) => {
    persistFolders([
      ...folders,
      {
        id: String(Date.now()),
        name,
        icon,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        clientOrigin: "web",
      },
    ]);
    showToast(`Folder "${name}" created`, "success");
  };

  const handleRenameFolder = (newName: string) => {
    if (!renameFolderTarget) return;
    persistFolders(
      folders.map((f) =>
        f.id === renameFolderTarget.id ? { ...f, name: newName, updatedAt: new Date().toISOString() } : f
      )
    );
    setRenameFolderTarget(null);
  };

  const handleDeleteFolder = (folderId: string) => {
    if (!profile || typeof window === "undefined") return;
    if (!window.confirm("Delete this folder? Its topics move back to General.")) return;

    // Tombstone (kept in the array, hidden by the UI) so the delete syncs.
    persistFolders(
      folders.map((f) =>
        f.id === folderId ? { ...f, deletedAt: new Date().toISOString(), updatedAt: new Date().toISOString() } : f
      )
    );
    if (folderParam === folderId) router.replace("/note/notes");

    const storedContent = localStorage.getItem(`content_${profile.id}`);
    if (storedContent) {
      const content = JSON.parse(storedContent).map((item: ContentItem) =>
        item.folderId === folderId ? { ...item, folderId: undefined } : item
      );
      persistProfileContent(profile, content);
    }
    setTopics((prev) => prev.map((t) => (t.folderId === folderId ? { ...t, folderId: undefined } : t)));
  };

  const handleMoveTopic = (topicId: string, folderId: string | null) => {
    if (!profile || typeof window === "undefined") return;

    const storedContent = localStorage.getItem(`content_${profile.id}`);
    if (storedContent) {
      const content = JSON.parse(storedContent).map((item: ContentItem) =>
        item.sourceId === topicId || `legacy_${item.id}` === topicId
          ? { ...item, folderId: folderId ?? undefined }
          : item
      );
      persistProfileContent(profile, content);
    }
    setTopics((prev) =>
      prev.map((t) => (t.id === topicId ? { ...t, folderId: folderId ?? undefined } : t))
    );
  };

  const handleRenameTopic = (newName: string) => {
    if (!renameTopicTarget || !profile || typeof window === "undefined") return;

    const storedContent = localStorage.getItem(`content_${profile.id}`);
    if (storedContent) {
      const content = JSON.parse(storedContent).map((item: ContentItem) =>
        item.sourceId === renameTopicTarget.id || `legacy_${item.id}` === renameTopicTarget.id
          ? { ...item, title: newName, renamedTitle: newName }
          : item
      );
      persistProfileContent(profile, content);
    }
    setTopics((prev) =>
      prev.map((t) => (t.id === renameTopicTarget.id ? { ...t, title: newName, renamedTitle: newName } : t))
    );
    setRenameTopicTarget(null);
    showToast("Topic renamed", "success");
  };

  const handleDeleteTopic = (topicId: string) => {
    if (!profile || typeof window === "undefined") return;
    if (!window.confirm("Delete this topic?")) return;

    const storedContent = localStorage.getItem(`content_${profile.id}`);
    if (storedContent) {
      const content = JSON.parse(storedContent);
      const updatedContent = removeTopicItems(content, topicId);
      persistProfileContent(profile, updatedContent);
      // App-origin note: tombstone so it stays deleted on iOS too.
      tombstoneIOSNoteIfAny(profile, topicId);

      setTopics((prev) => prev.filter((t) => t.id !== topicId));
    }
    showToast("Topic deleted", "success");
  };

  const liveStaticGuides = studyPages.filter((p) => p.status === "live");
  const staticSlugSet = new Set(liveStaticGuides.map((p) => p.slug));
  const extraRemoteGuides = studyGuides.filter((g) => !staticSlugSet.has(g.slug));

  const publicCatalog = [
    ...liveStaticGuides.map((p) => ({
      slug: p.slug,
      href: `/study/${p.slug}`,
      title: p.title,
      category: p.subject,
      summary: p.context,
      youtubeId: p.video?.id ?? "",
      meta: p.video ? `${p.video.channel} · ${p.quiz.length} Q quiz` : `${p.flashcards.length} flashcards · ${p.quiz.length} Q quiz`,
    })),
    ...extraRemoteGuides.map((g) => ({
      slug: g.slug,
      href: `/note/${g.slug}`,
      title: g.title,
      category: g.category,
      summary: g.tldr?.[0] || g.quick_summary || "",
      youtubeId: g.youtubeId,
      meta: g.sourceChannel ? `${g.sourceChannel} · ${g.quiz.length} Q quiz` : `${g.quiz.length} Q quiz`,
    })),
  ];

  const categories = Array.from(new Set(publicCatalog.map((g) => g.category)));
  const filteredGuides = selectedCategory
    ? publicCatalog.filter((g) => g.category === selectedCategory)
    : publicCatalog;

  const unsortedCount = topics.filter((t) => !t.folderId).length;
  const countForFolder = (id: string) => topics.filter((t) => String(t.folderId) === id).length;

  const visibleTopics = activeFolder
    ? topics.filter((t) => String(t.folderId) === activeFolder.id)
    : folderParam === "none"
      ? topics.filter((t) => !t.folderId)
      : topics;

  if (!profile) return null;

  const viewTitle = activeFolder
    ? `${activeFolder.icon} ${activeFolder.name}`
    : folderParam === "none"
      ? "General"
      : "All Notes";

  return (
    <AppShell profile={profile} family="home">
      <main id="main" className="flex-1 overflow-y-auto">
        <div className="px-4 sm:px-6 lg:px-10 py-8 w-full max-w-6xl mx-auto">
          {isRootView ? (
            <>
              {/* Header + toolbar */}
              <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-4 mb-8">
                <div>
                  <h1 className="text-3xl font-bold text-gray-900 dark:text-white">My Notes</h1>
                  <p className="text-gray-600 dark:text-gray-400 mt-2">
                    {topics.length} topic{topics.length !== 1 ? "s" : ""} · {visibleFolders.length} folder{visibleFolders.length !== 1 ? "s" : ""}
                  </p>
                </div>
                <div className="flex items-center gap-2">
                  <button
                    onClick={() => setGenerateSheetOpen(true)}
                    className="btn-primary inline-flex items-center gap-2"
                  >
                    <Icon name="add" />
                    Generate Content
                  </button>
                  <button
                    onClick={() => setCreateFolderOpen(true)}
                    className="inline-flex items-center gap-2 px-4 py-2 rounded-lg border border-gray-300 dark:border-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-100 dark:hover:bg-gray-800 transition-colors text-sm font-medium"
                  >
                    <Icon name="create_new_folder" className="text-base" />
                    New Folder
                  </button>
                </div>
              </div>

              {/* Folder tile grid */}
              <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-4 mb-4">
                <FolderTile href="/note/notes?folder=all" materialIcon="library_books" name="All Notes" count={topics.length} />
                <FolderTile href="/note/notes?folder=none" materialIcon="inbox" name="General" count={unsortedCount} />
                {visibleFolders.map((f) => (
                  <FolderTile
                    key={f.id}
                    href={`/note/notes?folder=${f.id}`}
                    icon={f.icon}
                    name={f.name}
                    count={countForFolder(f.id)}
                  />
                ))}
              </div>
              {visibleFolders.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-12">
                  Create a folder to organize your notes.
                </p>
              )}
              {topics.length === 0 && (
                <p className="text-sm text-gray-500 dark:text-gray-400 mb-12">
                  Generate study materials to create your first topic.
                </p>
              )}
            </>
          ) : (
            <>
              {/* Folder view */}
              <div className="mb-8">
                <Link
                  href="/note/notes"
                  className="inline-flex items-center gap-1 text-sm text-gray-500 dark:text-gray-400 hover:text-gray-700 dark:hover:text-gray-200 mb-4"
                >
                  <Icon name="arrow_back" className="text-base" />
                  My Notes
                </Link>
                <div className="flex items-center justify-between">
                  <div>
                    <h1 className="text-3xl font-bold text-gray-900 dark:text-white">{viewTitle}</h1>
                    <p className="text-gray-600 dark:text-gray-400 mt-2">
                      {visibleTopics.length} topic{visibleTopics.length !== 1 ? "s" : ""} with notes
                    </p>
                  </div>
                  {activeFolder && (
                    <ItemActionsMenu
                      onRename={() => setRenameFolderTarget(activeFolder)}
                      showMove={false}
                      onDelete={() => handleDeleteFolder(activeFolder.id)}
                      buttonClassName="bg-white dark:bg-gray-900 border border-gray-200 dark:border-gray-800 shadow-sm"
                    />
                  )}
                </div>
              </div>

              {visibleTopics.length > 0 ? (
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6 mb-12">
                  {visibleTopics.map((topic) => (
                    <TopicCard
                      key={topic.id}
                      topic={topic}
                      onDelete={handleDeleteTopic}
                      onRename={(t) => setRenameTopicTarget(t)}
                      onMove={(t) => setMoveTopicTarget(t)}
                    />
                  ))}
                </div>
              ) : (
                <div className="text-center py-12 bg-white dark:bg-gray-900 rounded-2xl border border-gray-200 dark:border-gray-800 mb-12">
                  <Icon name="description" className="text-6xl text-gray-300 dark:text-gray-600 mb-4" />
                  <h2 className="text-xl font-semibold text-gray-900 dark:text-white mb-2">
                    No notes {activeFolder ? `in ${activeFolder.name}` : "yet"}
                  </h2>
                  <p className="text-gray-600 dark:text-gray-400 mb-6">
                    {activeFolder
                      ? `Generate study materials straight into ${activeFolder.name}`
                      : "Generate study materials to create your first topic"}
                  </p>
                  <button onClick={() => setGenerateSheetOpen(true)} className="btn-primary inline-flex items-center gap-2">
                    <Icon name="add" />
                    Generate Content
                  </button>
                </div>
              )}
            </>
          )}

          {/* Modals */}
          <CreateFolderModal
            isOpen={createFolderOpen}
            onClose={() => setCreateFolderOpen(false)}
            onCreateFolder={handleCreateFolder}
            existingNames={folders.filter((f) => !f.deletedAt).map((f) => f.name)}
          />
          <RenameModal
            isOpen={!!renameFolderTarget}
            onClose={() => setRenameFolderTarget(null)}
            onRename={handleRenameFolder}
            currentTitle={renameFolderTarget?.name || ""}
            itemType="folder"
            conflictNames={folders.filter((f) => !f.deletedAt).map((f) => f.name)}
          />
          <RenameModal
            isOpen={!!renameTopicTarget}
            onClose={() => setRenameTopicTarget(null)}
            onRename={handleRenameTopic}
            currentTitle={renameTopicTarget?.title || ""}
            itemType="topic"
          />
          <MoveFolderModal
            isOpen={!!moveTopicTarget}
            onClose={() => setMoveTopicTarget(null)}
            folders={visibleFolders.map((f) => ({ ...f, itemCount: countForFolder(f.id) }))}
            currentFolderId={moveTopicTarget?.folderId ? String(moveTopicTarget.folderId) : null}
            onMove={(folderId) => moveTopicTarget && handleMoveTopic(moveTopicTarget.id, folderId)}
          />
          <GenerateContentSheet
            isOpen={generateSheetOpen}
            onClose={() => setGenerateSheetOpen(false)}
            profile={profile}
            targetFolderId={activeFolder?.id}
            targetFolderName={activeFolder?.name}
            onGenerated={(updatedContent) => {
              setTopics(buildTopics(updatedContent));
              setGenerateSheetOpen(false);
            }}
          />

          {/* Public Study Guides Section (root only) */}
          {isRootView && (
            <div className="mt-8 border-t border-divider pt-10">
              <div className="mb-6 flex flex-wrap items-end justify-between gap-4">
                <div>
                  <h2 className="text-title2 font-semibold text-label">Public study guides</h2>
                  <p className="mt-1 text-subheadline text-supporting">
                    {publicCatalog.length} free study guides with notes, flashcards and practice quizzes.
                  </p>
                </div>
                <Link
                  href="/study"
                  className="text-subheadline font-semibold text-rust-on-tint underline-offset-4 hover:underline"
                >
                  Open full library →
                </Link>
              </div>

              {/* Category Filter */}
              {categories.length > 0 && (
                <div className="mb-6 flex flex-wrap gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedCategory(null)}
                    className={`rounded-full px-3.5 py-1.5 text-footnote font-semibold transition-colors duration-150 ${
                      selectedCategory === null
                        ? "bg-primary text-primary-foreground"
                        : "border border-divider bg-card text-supporting hover:border-input hover:text-label"
                    }`}
                  >
                    All ({publicCatalog.length})
                  </button>
                  {categories.map((cat) => (
                    <button
                      key={cat}
                      type="button"
                      onClick={() => setSelectedCategory(cat)}
                      className={`rounded-full px-3.5 py-1.5 text-footnote font-semibold capitalize transition-colors duration-150 ${
                        selectedCategory === cat
                          ? "bg-primary text-primary-foreground"
                          : "border border-divider bg-card text-supporting hover:border-input hover:text-label"
                      }`}
                    >
                      {cat}
                    </button>
                  ))}
                </div>
              )}

              {/* Study Guides Grid */}
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
                {filteredGuides.map((guide) => (
                  <Link
                    key={guide.slug}
                    href={guide.href}
                    className="ds-card ds-card-link group flex flex-col overflow-hidden text-label"
                  >
                    {guide.youtubeId ? (
                      <div className="relative aspect-video overflow-hidden bg-control">
                        {/* eslint-disable-next-line @next/next/no-img-element */}
                        <img
                          src={`https://i.ytimg.com/vi/${guide.youtubeId}/mqdefault.jpg`}
                          alt=""
                          className="size-full object-cover transition-transform duration-200 group-hover:scale-[1.03]"
                        />
                        <span className="absolute inset-0 grid place-items-center">
                          <span className="grid size-10 place-items-center rounded-full bg-primary text-primary-foreground shadow-card">
                            <Play aria-hidden="true" strokeWidth={1.75} className="ml-0.5 size-4 fill-current" />
                          </span>
                        </span>
                      </div>
                    ) : (
                      <div className="relative flex h-24 items-end overflow-hidden border-b border-divider bg-paper px-4 pb-3 pl-5 text-on-paper">
                        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-0 w-1 bg-primary" />
                        <span className="text-footnote font-semibold text-rust-on-paper">{guide.category}</span>
                      </div>
                    )}

                    <div className="flex flex-1 flex-col p-4">
                      {guide.youtubeId && (
                        <span className="text-footnote font-semibold text-rust">{guide.category}</span>
                      )}
                      <h3 className="mt-0.5 line-clamp-2 text-headline text-label transition-colors group-hover:text-rust">
                        {guide.title}
                      </h3>
                      {guide.summary && (
                        <p className="mt-1.5 line-clamp-2 text-subheadline text-supporting">{guide.summary}</p>
                      )}
                      <div className="mt-auto flex items-center justify-between pt-3 text-footnote font-medium text-supporting">
                        <span className="truncate">{guide.meta}</span>
                        <ChevronRight aria-hidden="true" strokeWidth={1.75} className="size-4 shrink-0 text-supporting transition-transform duration-150 group-hover:translate-x-0.5" />
                      </div>
                    </div>
                  </Link>
                ))}
              </div>
              {studyGuidesLoading && (
                <p className="mt-4 text-footnote text-supporting">Checking for additional cloud study guides…</p>
              )}
            </div>
          )}
        </div>
      </main>
    </AppShell>
  );
}
