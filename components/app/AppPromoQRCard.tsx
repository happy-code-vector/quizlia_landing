"use client";

import { useEffect, useState } from "react";
import Image from "next/image";
import { X } from "lucide-react";
import { APP_STORE_URL } from "@/lib/constants";
import { SHOW_APP_QR_EVENT, isOptedOut, optOutQr, shouldShowSigninQr } from "@/lib/appPromo";

// Floating App Store QR nudge: shown once per profile on first app visit,
// on the 1st generation, and every 5th (event-driven — see useGenerateContent).
// ✕ hides until the next trigger; "Don't show again" opts out permanently.
export function AppPromoQRCard() {
  const [visible, setVisible] = useState(false);
  const [profileId, setProfileId] = useState<number | string | null>(null);

  useEffect(() => {
    if (typeof window === "undefined") return;
    const current = localStorage.getItem("currentProfile");
    const pid = current ? (JSON.parse(current).id ?? null) : null;
    setProfileId(pid);
    if (pid === null || isOptedOut(pid)) return;
    if (shouldShowSigninQr(pid)) setVisible(true);
  }, []);

  useEffect(() => {
    const onShow = () => {
      if (profileId === null || isOptedOut(profileId)) return;
      setVisible(true);
    };
    window.addEventListener(SHOW_APP_QR_EVENT, onShow);
    return () => window.removeEventListener(SHOW_APP_QR_EVENT, onShow);
  }, [profileId]);

  if (!visible) return null;

  return (
    <div className="fixed bottom-4 right-4 z-40 hidden lg:block">
      <div className="ds-card relative w-44 rounded-2xl p-4">
        <button
          type="button"
          onClick={() => setVisible(false)}
          className="absolute right-2 top-2 inline-flex size-8 items-center justify-center rounded-full text-supporting transition-colors hover:bg-hover-fill hover:text-label"
          aria-label="Hide for now"
          title="Hide for now"
        >
          <X aria-hidden="true" strokeWidth={1.75} className="size-4" />
        </button>
        <a
          href={APP_STORE_URL}
          target="_blank"
          rel="noopener noreferrer"
          className="flex flex-col items-center gap-2 pt-3"
        >
          <span className="rounded-xl border border-black/10 bg-white p-1.5">
            <Image
              src="/app-qr.svg"
              alt="QR code to download QuizliAI on the App Store"
              width={112}
              height={112}
              unoptimized
              className="block size-28"
            />
          </span>
          <span className="text-subheadline font-semibold text-label">QuizliAI on your phone</span>
          <span className="text-center text-footnote text-supporting">Scan to open App Store</span>
        </a>
        <button
          type="button"
          onClick={() => {
            if (profileId !== null) optOutQr(profileId);
            setVisible(false);
          }}
          className="mt-2 w-full text-footnote text-supporting underline underline-offset-2 transition-colors hover:text-label"
        >
          Don&rsquo;t show again
        </button>
      </div>
    </div>
  );
}
