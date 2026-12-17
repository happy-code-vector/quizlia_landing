import { CloseIcon, PauseIcon, SoundIcon } from "./Icons";

type GameBarProps = {
  title: string;
  position: string;            // "2 of 6 pairs", "Card 4 of 10"
  progress: number;            // 0..1
  progressLabel?: string;      // spoken value of the bar, for a timed round
  soundOn: boolean;
  onToggleSound: () => void;
  onClose: () => void;
  paused?: boolean;
  onTogglePause?: () => void;  // omit for untimed games
};

export default function GameBar({
  title,
  position,
  progress,
  progressLabel,
  soundOn,
  onToggleSound,
  onClose,
  paused = false,
  onTogglePause,
}: GameBarProps) {
  const pct = Math.max(0, Math.min(1, progress));
  return (
    <header className="qg-bar">
      <button type="button" className="qg-icon-btn" aria-label="Close game" onClick={onClose}>
        <CloseIcon />
      </button>
      <div className="qg-bar__title">
        <h1 className="qg-bar__name" style={{ margin: 0 }}>{title}</h1>
        <span className="qg-bar__pos" aria-live="polite">{position}</span>
      </div>
      <div className="qg-bar__actions">
        <button
          type="button"
          className="qg-icon-btn"
          aria-label="Sound"
          aria-pressed={soundOn}
          onClick={onToggleSound}
        >
          <SoundIcon on={soundOn} />
        </button>
        {onTogglePause ? (
          <button
            type="button"
            className="qg-icon-btn"
            aria-label={paused ? "Resume" : "Pause"}
            onClick={onTogglePause}
          >
            <PauseIcon paused={paused} />
          </button>
        ) : null}
      </div>
      <div
        className="qg-bar__progress"
        role="progressbar"
        aria-label="Progress"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={Math.round(pct * 100)}
        aria-valuetext={progressLabel}
      >
        <span style={{ transform: `scaleX(${pct})` }} />
      </div>
    </header>
  );
}
