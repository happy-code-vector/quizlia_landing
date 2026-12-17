import React, { useEffect, useId, useRef, useState } from "react";
import { firstSentence } from "./useGameEnv";
import { CheckIcon, ChevronIcon, CrossIcon } from "./Icons";

export type MissCard = { id: string; term: string; definition: string };

type MissSheetProps = {
  /** What the right answer was, as shown in the game (a term, or a definition). */
  answerLabel: string;
  /** What the player picked, as shown in the game. */
  pickLabel: string;
  /** Cards behind the answer and the pick; their definitions write the reason. */
  answerCard: MissCard;
  pickCard: MissCard | null;
  onContinue: () => void;
  /** Wired to the explain endpoint by the host app. Called only when tapped. */
  onExplainMore?: (cardIds: string[]) => void;
  /** Sheet title; defaults to "Not this one". */
  title?: string;
  /** One line under the rows that says where the shown text came from. */
  note?: React.ReactNode;
  /** Row labels are plain words (True, False), set like the answer buttons, not like terms. */
  plainLabels?: boolean;
};

export default function MissSheet({
  answerLabel,
  pickLabel,
  answerCard,
  pickCard,
  onContinue,
  onExplainMore,
  title = "Not this one",
  note,
  plainLabels = false,
}: MissSheetProps) {
  const titleId = useId();
  const sheetRef = useRef<HTMLElement>(null);
  const [more, setMore] = useState(false);

  useEffect(() => {
    const previous = document.activeElement as HTMLElement | null;
    sheetRef.current?.focus({ preventScroll: true });
    return () => previous?.focus?.({ preventScroll: true });
  }, []);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        e.preventDefault();
        onContinue();
        return;
      }
      if (e.key === "Tab" && sheetRef.current) {
        const items = Array.from(sheetRef.current.querySelectorAll<HTMLElement>("button"));
        if (items.length === 0) return;
        const first = items[0]!;
        const last = items[items.length - 1]!;
        const active = document.activeElement;
        if (e.shiftKey && (active === first || active === sheetRef.current)) {
          e.preventDefault();
          last.focus();
        } else if (!e.shiftKey && active === last) {
          e.preventDefault();
          first.focus();
        }
      }
    };
    window.addEventListener("keydown", onKey);
    return () => window.removeEventListener("keydown", onKey);
  }, [onContinue]);

  const samePick = pickCard && pickCard.id === answerCard.id;
  // Same order as the rows above: the answer first, then the pick.
  const reasonCards = [answerCard, pickCard && !samePick ? pickCard : null].filter(
    (c): c is MissCard => c !== null
  );

  return (
    <>
      <div className="qg-scrim" aria-hidden="true" />
      <section
        ref={sheetRef}
        tabIndex={-1}
        className="qg-sheet"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        lang="en"
      >
        <div className="qg-sheet__grabber" aria-hidden="true" />
        <h2 id={titleId} className="qg-sheet__title">{title}</h2>
        <div className="qg-sheet__rows">
          <div className="qg-row qg-row--answer">
            <span className="qg-row__dot"><CheckIcon className="qg-icon" /></span>
            <span className={`qg-row__text${plainLabels ? " qg-row__text--plain" : " qg-hyphen"}`}>{answerLabel}</span>
            <span className="qg-row__label">Answer</span>
          </div>
          <div className="qg-row qg-row--pick">
            <span className="qg-row__dot"><CrossIcon className="qg-icon" /></span>
            <span className={`qg-row__text${plainLabels ? " qg-row__text--plain" : " qg-hyphen"}`}>{pickLabel}</span>
            <span className="qg-row__label">Your pick</span>
          </div>
        </div>
        {note ? <p className="qg-sheet__note">{note}</p> : null}
        <div className="qg-sheet__more">
          {reasonCards.map((c) => (
            <p key={c.id} className="qg-sheet__reason">
              <b>{c.term}:</b> {more ? c.definition : firstSentence(c.definition)}
            </p>
          ))}
        </div>
        {!more ? (
          <button
            type="button"
            className="qg-btn qg-btn--link"
            style={{ alignSelf: "flex-start" }}
            onClick={() => {
              setMore(true);
              onExplainMore?.(reasonCards.map((c) => c.id));
            }}
          >
            Explain more
            <ChevronIcon />
          </button>
        ) : null}
        <button type="button" className="qg-btn qg-btn--primary" onClick={onContinue}>
          Continue
        </button>
      </section>
    </>
  );
}
