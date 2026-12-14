"use client";

import { useCallback, useEffect, useState } from "react";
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
    <main className="min-h-screen bg-[#f5f7f2] px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-3xl">
        <a href={`/decks/${deckId}`} className="font-bold text-emerald-800 hover:text-emerald-950">← Back to cards</a>
        <header className="mb-8 mt-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Study session</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">Recall, then reveal</h1>
          {!loading && total > 0 && <p className="mt-3 text-slate-600">Progress: {completed} of {total} cards</p>}
        </header>

        {message && <p role="status" className="mb-4 text-sm font-semibold text-emerald-900">{message}</p>}
        {loading ? (
          <p className="rounded-2xl bg-white p-6 text-slate-500">Loading your study cards…</p>
        ) : total === 0 ? (
          <section className="rounded-3xl border border-dashed border-emerald-300 bg-white px-6 py-10 text-center sm:py-14">
            <h2 className="text-xl font-extrabold">This deck is empty</h2>
            <p className="mx-auto mt-2 max-w-md text-slate-600">Add a few question and answer cards before starting a study session.</p>
            <a href={`/decks/${deckId}`} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-5 font-bold text-white hover:bg-emerald-900">Add cards</a>
          </section>
        ) : !current ? (
          <section className="rounded-3xl bg-white p-8 text-center shadow-sm sm:p-12">
            <h2 className="text-2xl font-extrabold">Session complete</h2>
            <p className="mt-2 text-slate-600">You reviewed all {total} cards. Your box progress is saved.</p>
            <button onClick={() => workspaceId && void reload(workspaceId)} className="mt-6 min-h-11 rounded-xl bg-emerald-800 px-5 font-bold text-white hover:bg-emerald-900">Study again</button>
          </section>
        ) : (
          <section className="rounded-3xl border border-emerald-100 bg-white p-6 shadow-sm sm:p-10">
            <div className="mb-6 flex items-center justify-between">
              <span className="rounded-full bg-amber-100 px-3 py-1 text-sm font-bold text-amber-950">Box {current.box}</span>
              <span className="text-sm text-slate-500">{completed + 1} / {total}</span>
            </div>
            <p className="text-xs font-bold uppercase tracking-[0.16em] text-slate-500">Question</p>
            <p className="mt-3 whitespace-pre-wrap break-words text-2xl font-bold leading-relaxed">{current.front}</p>
            {revealed ? (
              <div className="mt-8 border-t border-slate-200 pt-6">
                <p className="text-xs font-bold uppercase tracking-[0.16em] text-emerald-700">Answer</p>
                <p className="mt-3 whitespace-pre-wrap break-words text-lg leading-relaxed text-slate-700">{current.back}</p>
                <div className="mt-8 grid gap-3 sm:grid-cols-2">
                  <button onClick={() => void answerCard("wrong")} disabled={busy} className="min-h-12 rounded-xl border border-rose-200 px-5 font-bold text-rose-900 hover:bg-rose-50 disabled:opacity-50">Need to practice</button>
                  <button onClick={() => void answerCard("correct")} disabled={busy} className="min-h-12 rounded-xl bg-emerald-800 px-5 font-bold text-white hover:bg-emerald-900 disabled:opacity-50">Got it right</button>
                </div>
              </div>
            ) : (
              <button onClick={() => setRevealed(true)} className="mt-8 min-h-12 w-full rounded-xl bg-emerald-800 px-5 font-bold text-white hover:bg-emerald-900 focus:outline-none focus:ring-4 focus:ring-emerald-200">Show answer</button>
            )}
          </section>
        )}
      </div>
    </main>
  );
}
