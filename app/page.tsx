"use client";

import { FormEvent, useEffect, useState } from "react";
import { Deck, getOrCreateWorkspaceId, listDecks, saveDeck } from "../lib/decks-client";

export default function Home() {
  const [workspaceId, setWorkspaceId] = useState<string | null>(null);
  const [decks, setDecks] = useState<Deck[]>([]);
  const [name, setName] = useState("");
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState("");

  useEffect(() => {
    let active = true;
    const id = getOrCreateWorkspaceId(window.localStorage);
    setWorkspaceId(id);
    listDecks(id)
      .then((items) => { if (active) setDecks(items); })
      .catch(() => { if (active) setMessage("We couldn’t load your decks. Please refresh to try again."); })
      .finally(() => { if (active) setLoading(false); });
    return () => { active = false; };
  }, []);

  async function createDeck(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    if (!workspaceId || !name.trim()) return;
    setSaving(true);
    setMessage("");
    try {
      const deck = await saveDeck(workspaceId, name);
      setDecks((current) => [deck, ...current]);
      setName("");
      setMessage("Deck created.");
    } catch {
      setMessage("We couldn’t create that deck. Please try again.");
    } finally {
      setSaving(false);
    }
  }

  return (
    <main className="min-h-screen bg-[#f5f7f2] px-4 py-8 text-slate-900 sm:px-8 sm:py-12">
      <div className="mx-auto max-w-5xl">
        <header className="mb-12 flex items-center justify-between">
          <a className="text-xl font-extrabold tracking-tight text-emerald-950" href="/">StudySprint</a>
          <span className="rounded-full bg-white px-4 py-2 text-sm font-medium text-slate-600 shadow-sm">Your study space</span>
        </header>

        <section className="grid gap-10 lg:grid-cols-[1fr_0.8fr] lg:items-end">
          <div>
            <p className="mb-3 text-sm font-bold uppercase tracking-[0.18em] text-emerald-700">A little progress, every day</p>
            <h1 className="max-w-xl text-4xl font-black leading-tight tracking-tight sm:text-5xl">Make room for what you’re learning.</h1>
            <p className="mt-4 max-w-xl text-lg leading-7 text-slate-600">Create a deck for each subject and keep your study materials in one calm, focused place.</p>
          </div>

          <form onSubmit={createDeck} className="rounded-3xl border border-emerald-100 bg-white p-5 shadow-sm sm:p-6">
            <label htmlFor="deck-name" className="mb-2 block text-sm font-bold text-slate-800">New deck</label>
            <div className="flex flex-col gap-3 sm:flex-row">
              <input
                id="deck-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Biology midterm"
                className="min-h-12 min-w-0 flex-1 rounded-xl border border-slate-300 px-4 outline-none transition focus:border-emerald-700 focus:ring-2 focus:ring-emerald-100"
              />
              <button disabled={saving || loading || !name.trim()} className="min-h-12 rounded-xl bg-emerald-800 px-5 font-bold text-white transition hover:bg-emerald-900 focus:outline-none focus:ring-4 focus:ring-emerald-200 disabled:cursor-not-allowed disabled:opacity-50">
                {saving ? "Creating…" : "Create deck"}
              </button>
            </div>
          </form>
        </section>

        <section className="mt-14" aria-labelledby="decks-title">
          <div className="mb-5 flex items-end justify-between gap-4">
            <div>
              <p className="text-sm font-semibold text-slate-500">Your library</p>
              <h2 id="decks-title" className="mt-1 text-2xl font-extrabold tracking-tight">Study decks</h2>
            </div>
            {!loading && decks.length > 0 && <span className="text-sm text-slate-500">{decks.length} {decks.length === 1 ? "deck" : "decks"}</span>}
          </div>

          {message && <p role="status" className="mb-4 text-sm font-medium text-emerald-800">{message}</p>}
          {loading ? (
            <p className="rounded-2xl border border-slate-200 bg-white p-6 text-slate-500">Loading your decks…</p>
          ) : decks.length === 0 ? (
            <div className="rounded-3xl border border-dashed border-emerald-300 bg-white/70 px-6 py-10 text-center sm:py-14">
              <div className="mx-auto mb-4 grid size-12 place-items-center rounded-2xl bg-emerald-100 text-2xl" aria-hidden="true">✦</div>
              <h3 className="text-lg font-bold">Your first deck starts here</h3>
              <p className="mx-auto mt-2 max-w-md text-slate-600">Add a subject above to make a home for your flashcards. You can come back to this space anytime.</p>
            </div>
          ) : (
            <ul className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
              {decks.map((deck) => (
                <li key={deck.id} className="rounded-2xl border border-slate-200 bg-white shadow-sm transition hover:-translate-y-0.5 hover:shadow-md">
                  <a href={`/decks/${deck.id}`} className="block p-5 focus:outline-none focus:ring-4 focus:ring-emerald-200">
                  <div className="mb-5 grid size-10 place-items-center rounded-xl bg-amber-100 text-lg text-amber-900" aria-hidden="true">✎</div>
                  <h3 className="break-words text-lg font-bold">{deck.name}</h3>
                  <p className="mt-2 text-sm text-slate-500">Created {new Date(deck.created_at).toLocaleDateString()}</p>
                  <span className="mt-4 inline-block text-sm font-bold text-emerald-800">Manage cards →</span>
                  </a>
                </li>
              ))}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
