import { useEffect, useState } from "react";

/** True when the user asked for less motion. Follows live changes to the setting. */
export function useReducedMotion(): boolean {
  const query = "(prefers-reduced-motion: reduce)";
  const [reduced, setReduced] = useState(
    () => typeof window !== "undefined" && window.matchMedia(query).matches
  );
  useEffect(() => {
    const mq = window.matchMedia(query);
    const onChange = () => setReduced(mq.matches);
    mq.addEventListener("change", onChange);
    return () => mq.removeEventListener("change", onChange);
  }, []);
  return reduced;
}

/** First sentence of a definition, for the one-line reason on the miss sheet. */
export function firstSentence(text: string): string {
  const trimmed = text.trim();
  const match = trimmed.match(/^.+?[.!?](?=\s|$)/);
  const sentence = (match ? match[0] : trimmed).trim();
  return /[.!?]$/.test(sentence) ? sentence : `${sentence}.`;
}

/** Hyphenate only when one word is longer than 12 characters; running text never hyphenates. */
export function needsHyphens(text: string): boolean {
  return text.split(/\s+/).some((w) => w.length > 12);
}
