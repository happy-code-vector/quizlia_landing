import Image from "next/image";
import { APP_STORE_URL } from "@/lib/constants";

/**
 * Hero desktop QR badge: sits inline beneath hero actions on 1024px+ screens.
 * Hidden on phones/tablets where visitors can tap the App Store CTA directly.
 */
export function AppQrInline({
  href = APP_STORE_URL,
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group hidden items-center gap-3.5 rounded-2xl border border-divider bg-card/85 p-2.5 pr-4 shadow-pill transition-[border-color,transform] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:border-input active:scale-[0.99] lg:inline-flex ${className}`}
    >
      <span className="shrink-0 rounded-xl border border-black/10 bg-white p-1">
        <Image
          src="/app-qr.svg"
          alt="QR code to download QuizliAI on the App Store"
          width={68}
          height={68}
          unoptimized
          className="size-[4.25rem]"
        />
      </span>
      <span className="flex flex-col">
        <span className="text-subheadline font-semibold text-label transition-colors group-hover:text-rust">
          Scan for the iPhone app
        </span>
        <span className="text-footnote text-supporting">
          Point your camera to open the App Store
        </span>
      </span>
    </a>
  );
}

/**
 * Open un-boxed horizontal QR row for footers.
 */
export function AppQrFooterRow({
  href = APP_STORE_URL,
  className = "",
}: {
  href?: string;
  className?: string;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={`group hidden items-center gap-3 sm:inline-flex ${className}`}
    >
      <span className="shrink-0 rounded-xl border border-black/10 bg-white p-1">
        <Image
          src="/app-qr.svg"
          alt="QR code to download QuizliAI on the App Store"
          width={56}
          height={56}
          unoptimized
          className="size-14"
        />
      </span>
      <span className="flex flex-col">
        <span className="text-subheadline font-semibold text-label transition-colors group-hover:text-rust-on-tint">
          Get the iPhone app
        </span>
        <span className="text-footnote text-supporting">Scan with your camera</span>
      </span>
    </a>
  );
}

/**
 * Slim right-edge sticky desktop QR tab matching DownloadRail geometry.
 * Fixed position adds 0px height to 100dvh viewports.
 */
export function DesktopQrRail({
  href = APP_STORE_URL,
  minWide = false,
}: {
  href?: string;
  minWide?: boolean;
}) {
  return (
    <aside aria-label="Get the QuizliAI app" className={minWide ? "hidden min-[1340px]:block" : "hidden lg:block"}>
      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label="Get the app. Scan the QR code with your iPhone camera, or click it to open the App Store."
        style={{ boxShadow: "var(--card-shadow-raised)" }}
        className={`fixed right-0 top-28 z-30 w-[7.25rem] flex-col items-center gap-2 rounded-l-[1.25rem] border border-r-0 border-card-stroke bg-card py-3 pl-3 pr-3 ${
          minWide ? "hidden min-[1340px]:flex" : "hidden lg:flex"
        }`}
      >
        <span className="block rounded-lg bg-white p-1.5">
          <Image
            src="/app-qr.svg"
            alt=""
            aria-hidden="true"
            width={84}
            height={84}
            unoptimized
            className="size-[5.25rem]"
          />
        </span>
        <span className="text-subheadline font-semibold text-rust">Get the app</span>
      </a>
    </aside>
  );
}
