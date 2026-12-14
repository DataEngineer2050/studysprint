"use client";

import { FormEvent, useEffect, useState } from "react";
import { Card, deleteCard, getOrCreateWorkspaceId, listCards, saveCard, updateCard } from "../../../lib/decks-client";

function limitCharacters(value: string): string {
  return Array.from(value).slice(0, 200).join("");
}

export default function CardManager({ deckId }: { deckId: string }) {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [cards, setCards] = useState<Card[]>([]);
  const [front, setFront] = useState("");
  const [back, setBack] = useState("");
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editFront, setEditFront] = useState("");
  const [editBack, setEditBack] = useState("");
  const [busy, setBusy] = useState(false);
  const [loading, setLoading] = useState(true);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    const id = getOrCreateWorkspaceId(window.localStorage);
    setWorkspaceId(id);
    listCards(id, deckId)
      .then((items) => { if (active) setCards(items); })
      .catch((error: unknown) => { if (active) setMessage(error instanceof Error ? error.message : "Could not load cards."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, [deckId]);

  async function addCard(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceId) return;
    setBusy(true);
    setMessage("");
    try {
      const card = await saveCard(workspaceId, deckId, front, back);
      setCards((current) => [...current, card]);
      setFront("");
      setBack("");
      setMessage("Card added.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not create the card.");
    } finally {
      setBusy(false);
    }
  }

  async function saveEdit(cardId: string) {
    if (!workspaceId) return;
    setBusy(true);
    setMessage("");
    try {
      const updated = await updateCard(workspaceId, deckId, cardId, editFront, editBack);
      setCards((current) => current.map((card) => card.id === cardId ? updated : card));
      setEditingId(null);
      setMessage("Card updated.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not update the card.");
    } finally {
      setBusy(false);
    }
  }

  async function removeCard(cardId: string) {
    if (!workspaceId) return;
    setBusy(true);
    setMessage("");
    try {
      await deleteCard(workspaceId, deckId, cardId);
      setCards((current) => current.filter((card) => card.id !== cardId));
      setMessage("Card deleted.");
    } catch (error) {
      setMessage(error instanceof Error ? error.message : "Could not delete the card.");
    } finally {
      setBusy(false);
    }
  }

  function beginEdit(card: Card) {
    setEditingId(card.id);
    setEditFront(card.front);
    setEditBack(card.back);
    setMessage("");
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-4xl">
        <a href="/" className="font-bold text-emerald-800 hover:text-emerald-950">← Back to decks</a>
        <header className="mb-8 mt-8">
          <p className="text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">Build your study set</p>
          <h1 className="mt-2 text-4xl font-black tracking-tight">Cards</h1>
          <p className="mt-3 text-slate-600">Add a question on the front and its answer on the back. Each side can be up to 200 characters.</p>
          {cards.length > 0 && <a href={`/decks/${deckId}/study`} className="mt-5 inline-flex min-h-11 items-center rounded-xl bg-emerald-800 px-5 font-bold text-white hover:bg-emerald-900">Study deck</a>}
          {!loading && cards.length === 0 && <p className="mt-5 text-sm font-semibold text-slate-600">Add cards before starting a study session.</p>}
        </header>

        <form onSubmit={addCard} className="grid gap-4 rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
          <label className="grid gap-2 text-sm font-bold">Front
            <textarea value={front} onChange={(event) => setFront(limitCharacters(event.target.value))} maxLength={400} rows={2} className="rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <label className="grid gap-2 text-sm font-bold">Back
            <textarea value={back} onChange={(event) => setBack(limitCharacters(event.target.value))} maxLength={400} rows={2} className="rounded-xl border border-slate-300 px-4 py-3 font-normal outline-none focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100" />
          </label>
          <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
            <span className="text-xs text-slate-500">{Array.from(front).length}/200 front · {Array.from(back).length}/200 back</span>
            <button disabled={busy || loading} className="min-h-11 rounded-xl bg-emerald-800 px-5 font-bold text-white hover:bg-emerald-900 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:opacity-50">Add card</button>
          </div>
        </form>

        {message && <p role="status" className="mt-4 text-sm font-semibold text-emerald-900">{message}</p>}
        <section className="mt-10" aria-labelledby="card-list-title">
          <div className="mb-4 flex items-center justify-between">
            <h2 id="card-list-title" className="text-2xl font-extrabold tracking-tight">Your cards</h2>
            {!loading && <span className="text-sm text-slate-500">{cards.length} {cards.length === 1 ? "card" : "cards"}</span>}
          </div>
          {loading ? <p className="rounded-2xl bg-white p-6 text-slate-500">Loading cards…</p> : cards.length === 0 ? (
            <p className="rounded-2xl border border-dashed border-emerald-300 bg-white p-8 text-center text-slate-600">No cards yet. Add your first question above to get started.</p>
          ) : (
            <ul className="grid gap-4">
              {cards.map((card) => <li key={card.id} className="rounded-2xl border border-slate-200 bg-white p-5 shadow-sm">
                {editingId === card.id ? (
                  <div className="grid gap-3">
                    <label className="grid gap-1 text-sm font-semibold">Front
                      <textarea value={editFront} onChange={(event) => setEditFront(limitCharacters(event.target.value))} maxLength={400} rows={2} className="rounded-lg border border-slate-300 px-3 py-2 font-normal" />
                    </label>
                    <label className="grid gap-1 text-sm font-semibold">Back
                      <textarea value={editBack} onChange={(event) => setEditBack(limitCharacters(event.target.value))} maxLength={400} rows={2} className="rounded-lg border border-slate-300 px-3 py-2 font-normal" />
                    </label>
                    <div className="flex gap-3">
                      <button onClick={() => saveEdit(card.id)} disabled={busy} className="rounded-lg bg-emerald-800 px-4 py-2 font-bold text-white disabled:opacity-50">Save</button>
                      <button onClick={() => setEditingId(null)} className="rounded-lg px-4 py-2 font-semibold text-slate-600">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
                    <div className="min-w-0 space-y-3">
                      <p className="break-words font-bold">{card.front}</p>
                      <p className="break-words text-slate-600">{card.back}</p>
                      <span className="inline-block rounded-full bg-amber-100 px-3 py-1 text-xs font-bold text-amber-950">Box {card.box}</span>
                    </div>
                    <div className="flex shrink-0 gap-2">
                      <button onClick={() => beginEdit(card)} className="rounded-lg border border-slate-300 px-3 py-2 text-sm font-semibold hover:bg-slate-50">Edit</button>
                      <button onClick={() => removeCard(card.id)} disabled={busy} className="rounded-lg border border-rose-200 px-3 py-2 text-sm font-semibold text-rose-800 hover:bg-rose-50 disabled:opacity-50">Delete</button>
                    </div>
                  </div>
                )}
              </li>)}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
