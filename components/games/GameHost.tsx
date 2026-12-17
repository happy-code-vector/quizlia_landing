"use client";
// HOST code (ours), not game logic. The bridge's closeGame() already handles
// web navigation safely, so we deliberately do NOT navigate on the "close"
// event — navigating here would navigate twice.
import { useEffect, type ReactNode } from "react";
import { useRouter } from "next/navigation";
import { DesktopQrRail } from "@/components/app-qr";
import "@/lib/games/theme.css";

export function GameHost({ children }: { children: ReactNode }) {
  const router = useRouter();

  useEffect(() => {
    const onGameEvent = (e: Event) => {
      const detail = (e as CustomEvent).detail as { type?: string; payload?: unknown; cardIds?: string[] };
      if (detail?.type === "result") {
        console.debug("[arcade] game result", detail.payload);
      } else if (detail?.type === "quiz") {
        const params = new URLSearchParams(window.location.search);
        const noteId = params.get("noteId");
        const isMock = params.get("mock") === "1" || !noteId || noteId === "mock-note";
        if (!isMock) {
          router.push(`/note/topic/${encodeURIComponent(noteId)}?study=quiz`);
        } else if (window.location.pathname.startsWith("/note/")) {
          router.push("/note");
        } else {
          router.push("/auth/signup");
        }
      }
    };
    window.addEventListener("quizli:game", onGameEvent);
    return () => window.removeEventListener("quizli:game", onGameEvent);
  }, [router]);

  // Scoped .qg-host locks viewport height (h-dvh) so gameplay never scrolls underneath a demo banner.
  // DesktopQrRail sits outside .qg-host so global tokens apply and fixed positioning adds 0px height.
  return (
    <>
      <div className="qg-host flex h-dvh w-full flex-col overflow-hidden">{children}</div>
      <DesktopQrRail minGame />
    </>
  );
}

/** Shared loading state while a play page reads its deck. */
export function GameLoading() {
  return (
    <div className="qg-host flex h-dvh w-full items-center justify-center">
      <p role="status" className="text-callout opacity-75">
        Loading the deck…
      </p>
    </div>
  );
}
