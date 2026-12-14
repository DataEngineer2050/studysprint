"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { Card, getOrCreateWorkspaceId } from "../../../../lib/decks-client";
import { Answer, nextCard, sortCardsByBox } from "../../../../lib/leitner";

async function loadStudyCards(workspaceId: string, deckId: string): Promise<Card[]> {
  const response = await fetch(`/api/decks/${encodeURIComponent(deckId)}/study`, {
    headers: { "x-workspace-id": workspaceId },
  });
  if (!response.ok) throw new Error("Could not load this study deck. Please try again.");
  return response.json() as Promise<Card[]>;
}

async function saveAnswer(workspaceId: string, deckId: string, cardId: string, answer: Answer): Promise<Card> {
  const response = await fetch(`/api/decks/${encodeURIComponent(deckId)}/study`, {
    method: "POST",
    headers: { "content-type": "application/json", "x-workspace-id": workspaceId },
    body: JSON.stringify({ cardId, answer }),
  });
  if (!response.ok) throw new Error("Could not save your answer. Please try again.");
  return response.json() as Promise<Card>;
}

export default function StudySession({ deckId }: { deckId: string }) {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [remaining, setRemaining] = useState<Card[]>([]);
  const [total, setTotal] = useState(0);
  const [completed, setCompleted] = useState(0);
  const [revealed, setRevealed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");
  const firstAnswerRef = useRef<HTMLButtonElement>(null);

  const reload = useCallback(async (id: string) => {
    setLoading(true);
    setMessage("");
    try {
      const cards = sortCardsByBox(await loadStudyCards(id, deckId));
      setRemaining(cards);
      setTotal(cards.length);
      setCompleted(0);
      setRevealed(false);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not load this study deck.");
    } finally {
      setLoading(false);
    }
  }, [deckId]);

  useEffect(() => {
    const id = getOrCreateWorkspaceId(window.localStorage);
    setWorkspaceId(id);
    void reload(id);
  }, [reload]);

  const current = nextCard(remaining);

  useEffect(() => {
    if (revealed) firstAnswerRef.current?.focus();
  }, [revealed]);

  async function answerCard(answer: Answer) {
    if (!workspaceId || !current) return;
    setBusy(true);
    setMessage("");
    try {
      const updated = await saveAnswer(workspaceId, deckId, current.id, answer);
      setRemaining((cards) => cards.filter((card) => card.id !== current.id));
      setCompleted((count) => count + 1);
      setRevealed(false);
      setMessage(`Progress saved. This card is now in box ${updated.box}.`);
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not save your answer.");
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="app-shell">
      <div className="app-content study-content">
        <nav className="brand-bar" aria-label="Study navigation">
          <a href="/" className="brand-name">StudySprint</a>
          <a href={`/decks/${deckId}`} className="workspace-note">Back to cards</a>
        </nav>

        <header className="study-header">
          <div className="study-heading-row">
            <div>
              <p className="page-kicker">Study session</p>
              <h1 className="section-title">Recall, then reveal</h1>
            </div>
            {!loading && total > 0 && <span className="workspace-note">{completed} of {total} reviewed</span>}
          </div>
          {!loading && total > 0 && (
            <div className="study-progress" role="progressbar" aria-label="Study progress" aria-valuemin={0} aria-valuemax={total} aria-valuenow={completed}>
              <span style={{ width: `${(completed / total) * 100}%` }} />
            </div>
          )}
        </header>

        {message && <p role="status" className="form-message">{message}</p>}
        {loading ? (
          <p className="workspace-note py-8">Loading your study cards…</p>
        ) : total === 0 ? (
          <section className="quiet-panel">
            <h2>This deck is empty</h2>
            <p>Add a few question and answer cards before starting a study session.</p>
            <a href={`/decks/${deckId}`} className="primary-button mt-6">Add cards</a>
          </section>
        ) : !current ? (
          <section className="quiet-panel session-complete">
            <h2>Session complete</h2>
            <p>You reviewed all {total} cards. Your box progress is saved.</p>
            <button onClick={() => workspaceId && void reload(workspaceId)} className="primary-button mt-6">Study again</button>
          </section>
        ) : (
          <section className="study-stage" aria-label="Flashcard">
            <div className="study-card-scene" aria-live="polite">
              <div className="study-card" data-flipped={revealed}>
                <article className="study-card__face study-card__front" aria-hidden={revealed}>
                  <div className="study-face-meta">
                    <span>Question</span>
                    <span className="study-box">Box {current.box}</span>
                  </div>
                  <p className="study-copy">{current.front}</p>
                  <p className="study-card-hint">Take a moment to recall the answer.</p>
                </article>
                <article className="study-card__face study-card__back" aria-hidden={!revealed}>
                  <div className="study-face-meta"><span>Answer</span><span>{completed + 1} / {total}</span></div>
                  <p className="study-copy study-answer">{current.back}</p>
                  <div className="study-actions">
                    <button ref={firstAnswerRef} onClick={() => void answerCard("wrong")} disabled={!revealed || busy} className="secondary-button">Missed it</button>
                    <button onClick={() => void answerCard("correct")} disabled={!revealed || busy} className="primary-button">Got it</button>
                  </div>
                </article>
              </div>
            </div>
            {!revealed && <button onClick={() => setRevealed(true)} disabled={busy} className="primary-button reveal-button">Show answer</button>}
          </section>
        )}
      </div>
    </main>
  );
}
