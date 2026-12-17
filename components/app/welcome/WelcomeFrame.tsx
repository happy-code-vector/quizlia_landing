import Link from "next/link";
import { APP_STORE_URL } from "@/lib/constants";
import { AppQrFooterRow, DesktopQrRail } from "@/components/app-qr";

/**
 * Full-screen welcome-family frame (auth, pricing, subscription success). No app shell:
 * these screens are reached before a profile exists or as a purchase flow (lock rule 4).
 * Forms are 480 px wide (W-3.1).
 */
export function WelcomeFrame({
  children,
  width = "form",
  headerEnd,
}: {
  children: React.ReactNode;
  width?: "form" | "wide";
  headerEnd?: React.ReactNode;
}) {
  const max = width === "wide" ? "max-w-[70rem]" : "max-w-[30rem]";
  return (
    <>
      <a href="#main" className="skip-link">Skip to content</a>
      <div aria-hidden="true" className="family-surface family-welcome" />
      <header className={`mx-auto flex h-14 w-full ${max} items-center justify-between px-4 sm:px-6`}>
        <Link href="/" className="inline-flex min-h-11 items-center rounded-full text-headline text-label">QuizliAI</Link>
        {headerEnd}
      </header>
      <main id="main" className={`mx-auto w-full ${max} px-4 pt-2 pb-10 sm:px-6`}>{children}</main>
      <DesktopQrRail minWide={width === "wide"} />
      <footer className={`mx-auto w-full ${max} px-4 pb-10 sm:px-6 ${width === "wide" ? "min-[1340px]:hidden" : "lg:hidden"}`}>
        <div className="flex items-center justify-between border-t border-divider pt-5">
          <a
            href={APP_STORE_URL}
            target="_blank"
            rel="noopener noreferrer"
            className="inline-flex min-h-11 items-center text-footnote font-semibold text-rust-on-tint underline-offset-4 hover:underline sm:hidden"
          >
            Get the iPhone app →<span className="sr-only"> (opens the App Store)</span>
          </a>
          <AppQrFooterRow className={width === "wide" ? "min-[1340px]:!hidden" : "lg:!hidden"} />
        </div>
      </footer>
    </>
  );
}

/** Token spinner for welcome-family loading states. */
export function WelcomeLoading({ label }: { label: string }) {
  return (
    <div className="flex min-h-dvh items-center justify-center" role="status">
      <div aria-hidden="true" className="family-surface family-welcome" />
      <div aria-hidden="true" className="size-8 animate-spin rounded-full border-2 border-track border-b-rust" />
      <span className="sr-only">{label}</span>
    </div>
  );
}
