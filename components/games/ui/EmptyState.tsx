type EmptyStateProps = { minCards: number; onDone: () => void };

export default function EmptyState({ minCards, onDone }: EmptyStateProps) {
  return (
    <div className="qg-root">
      <main className="qg-empty" lang="en">
        <div className="qg-paper qg-empty__card" style={{ marginTop: "auto" }}>
          <h1 className="qg-empty__title">Not enough cards yet</h1>
          <p className="qg-empty__body">Add at least {minCards} flashcards to this note to play.</p>
        </div>
        <div style={{ marginTop: "auto" }}>
          <button type="button" className="qg-btn qg-btn--primary" onClick={onDone}>Done</button>
        </div>
      </main>
    </div>
  );
}
