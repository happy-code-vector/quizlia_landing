"use client";

import { useEffect, useState } from "react";
import { useTheme } from "next-themes";
import { Monitor, Moon, Sun } from "lucide-react";

const OPTIONS = [
  { value: "system", label: "System", Icon: Monitor },
  { value: "light", label: "Light", Icon: Sun },
  { value: "dark", label: "Dark", Icon: Moon },
] as const;

/** W-8.2: three-option appearance control. Selection pairs fill with a weight change and aria-checked. */
export function ThemeSegmented({ labelledBy, ariaLabel }: { labelledBy?: string; ariaLabel?: string }) {
  const { theme, setTheme } = useTheme();
  const [mounted, setMounted] = useState(false);
  useEffect(() => setMounted(true), []);
  const current = mounted ? theme ?? "system" : "system";

  const index = Math.max(0, OPTIONS.findIndex((o) => o.value === current));
  const thumbTranslate =
    index === 0 ? "translate-x-0" : index === 1 ? "translate-x-full" : "translate-x-[200%]";

  return (
    <div
      role="radiogroup"
      aria-labelledby={labelledBy}
      aria-label={labelledBy ? undefined : ariaLabel}
      className="relative grid w-full grid-cols-3 rounded-full bg-control p-1 sm:inline-grid sm:w-auto sm:min-w-[18.5rem]"
      onKeyDown={(e) => {
        if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
        e.preventDefault();
        const i = OPTIONS.findIndex((o) => o.value === current);
        const next = OPTIONS[(i + (e.key === "ArrowRight" ? 1 : OPTIONS.length - 1)) % OPTIONS.length];
        setTheme(next.value);
        (e.currentTarget.querySelector(`[data-value="${next.value}"]`) as HTMLElement | null)?.focus();
      }}
    >
      <span
        aria-hidden="true"
        className={`pointer-events-none absolute inset-y-1 left-1 w-[calc((100%-0.5rem)/3)] rounded-full bg-card shadow-pill transition-transform duration-[180ms] ease-[cubic-bezier(0.23,1,0.32,1)] ${thumbTranslate}`}
      />
      {OPTIONS.map(({ value, label, Icon }) => {
        const selected = current === value;
        return (
          <button
            key={value}
            type="button"
            role="radio"
            data-value={value}
            aria-checked={selected}
            tabIndex={selected ? 0 : -1}
            onClick={() => setTheme(value)}
            className={`relative z-10 inline-flex min-h-11 items-center justify-center gap-1.5 rounded-full px-3 text-subheadline transition-colors duration-150 sm:px-4 ${
              selected ? "font-semibold text-label" : "text-supporting hover:text-label"
            }`}
          >
            <Icon aria-hidden="true" strokeWidth={1.75} className="size-4 max-[399px]:hidden" />
            {label}
          </button>
        );
      })}
    </div>
  );
}
