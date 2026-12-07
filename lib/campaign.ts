import { APP_STORE_URL } from "@/lib/constants"

// Apple provider token (the pt value of an App Store Connect campaign link). It is an ID, not a secret.
const APPLE_PROVIDER_TOKEN = "127599943"

// Campaign names are limited to 30 characters in App Store Connect. A one-letter surface prefix plus the page slug, cut to fit.
// s = card at the bottom of the page, q = QR tab on desktop, m = bar on phones, r = quiz result card.
export type Surface = "s" | "q" | "m" | "r"

export function studyCampaign(slug: string, surface: Surface = "s"): string {
  return `${surface}-${slug}`.slice(0, 30).replace(/-+$/, "")
}

export function studyStoreUrl(slug: string, surface: Surface = "s"): string {
  return `${APP_STORE_URL}?pt=${APPLE_PROVIDER_TOKEN}&ct=${encodeURIComponent(studyCampaign(slug, surface))}&mt=8`
}

// Traffic from a video. The short address redirects to /study/<slug>?v=<alias>, and the page tags App Store links with
// v-<alias>-<surface> (for example v-ww1-s). One code per video; the surface letter is the same as above.
export function cleanVideoCode(raw: string | null | undefined): string | null {
  const v = (raw ?? "").toLowerCase().replace(/[^a-z0-9]/g, "").slice(0, 12)
  return v || null
}

export function videoCampaign(video: string, surface: Surface | string): string {
  return `v-${video}-${String(surface).charAt(0)}`.slice(0, 30)
}
