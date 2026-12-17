// Inline SVG icons. Stroke icons use currentColor so color comes from the theme.

type IconProps = { className?: string };

export function CloseIcon({ className = "qg-icon" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M3.5 3.5l9 9M12.5 3.5l-9 9" />
    </svg>
  );
}

export function SoundIcon({ on, className = "qg-icon qg-icon--m" }: IconProps & { on: boolean }) {
  return (
    <svg className={className} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 7h3l4-3.5v11L6 11H3z" />
      {on ? <path d="M12.5 6.5a3.5 3.5 0 0 1 0 5M14.5 4.5a6.5 6.5 0 0 1 0 9" /> : <path d="M12.5 7l4 4M16.5 7l-4 4" />}
    </svg>
  );
}

export function PauseIcon({ paused, className = "qg-icon" }: IconProps & { paused: boolean }) {
  return paused ? (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <path d="M4.5 2.8v10.4a.6.6 0 0 0 .9.5l8.2-5.2a.6.6 0 0 0 0-1L5.4 2.3a.6.6 0 0 0-.9.5z" />
    </svg>
  ) : (
    <svg className={className} viewBox="0 0 16 16" fill="currentColor" aria-hidden="true">
      <rect x="3.5" y="3" width="3" height="10" rx="1" />
      <rect x="9.5" y="3" width="3" height="10" rx="1" />
    </svg>
  );
}

export function CheckIcon({ className = "qg-icon" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 18 18" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3.5 9.5l3.5 3.5 7.5-8" />
    </svg>
  );
}

export function CrossIcon({ className = "qg-icon" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2.6" strokeLinecap="round" aria-hidden="true">
      <path d="M4 4l8 8M12 4l-8 8" />
    </svg>
  );
}

export function ChevronIcon({ open = false, className = "qg-icon" }: IconProps & { open?: boolean }) {
  return (
    <svg className={className} viewBox="0 0 16 16" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" style={{ transform: open ? "rotate(90deg)" : undefined }}>
      <path d="M6 3.5l4.5 4.5L6 12.5" />
    </svg>
  );
}

/** Small rust mark printed on card backs (pass-3: replaces the "Q"). */
export function CardMark({ className = "mf-mark" }: IconProps) {
  return (
    <svg className={className} viewBox="0 0 22 22" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <rect x="4" y="5" width="14" height="12" rx="2" />
      <path d="M7.5 9.5h7M7.5 12.5h4.5" />
    </svg>
  );
}
