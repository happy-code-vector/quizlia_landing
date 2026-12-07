"use client"

import { useEffect } from "react"
import { cleanVideoCode, videoCampaign } from "@/lib/campaign"

const KEY = "quizliai-video-source"

// Marks visitors who came from a short video address (/study/<slug>?v=<alias>).
// When such a visitor taps an App Store link, the link's campaign code changes from the page code (s-ww1...) to the video code (v-ww1-s).
// The code is kept for the browser session, so it also covers the next study pages the visitor opens.
// Storage can be blocked, so every read and write is wrapped. Without a video code, links stay as they are.
export function VideoSource() {
  useEffect(() => {
    let video = cleanVideoCode(new URLSearchParams(window.location.search).get("v"))
    try {
      if (video) sessionStorage.setItem(KEY, video)
      else video = cleanVideoCode(sessionStorage.getItem(KEY))
    } catch {}
    if (!video) return
    const code = video

    function tag(e: Event) {
      const a = (e.target as Element | null)?.closest?.("a[href*='apps.apple.com']") as HTMLAnchorElement | null
      if (!a) return
      try {
        const url = new URL(a.href)
        const surface = url.searchParams.get("ct")?.charAt(0) ?? "s"
        url.searchParams.set("ct", videoCampaign(code, surface))
        a.href = url.toString()
      } catch {}
    }
    document.addEventListener("click", tag, true)
    document.addEventListener("auxclick", tag, true)
    return () => {
      document.removeEventListener("click", tag, true)
      document.removeEventListener("auxclick", tag, true)
    }
  }, [])

  return null
}
