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
    <main className="app-shell">
      <div className="app-content">
        <header className="brand-bar">
          <a className="brand-name" href="/">StudySprint</a>
          <span className="workspace-note">Your study space</span>
        </header>

        <section className="home-grid">
          <div>
            <p className="page-kicker">A steady place to study</p>
            <h1 className="home-title">Give your learning a place to land.</h1>
            <p className="home-copy">Make a deck for the ideas you want to remember. When you have a few minutes, your next study session is ready.</p>
          </div>

          <form onSubmit={createDeck} className="create-panel">
            <label htmlFor="deck-name" className="field-label">New deck</label>
            <div className="grid gap-3 sm:grid-cols-[1fr_auto]">
              <input
                id="deck-name"
                value={name}
                onChange={(event) => setName(event.target.value)}
                placeholder="e.g. Biology midterm"
                className="paper-input"
              />
              <button disabled={saving || loading || !name.trim()} className="primary-button">
                {saving ? "Creating…" : "Create deck"}
              </button>
            </div>
          </form>
        </section>

        <section aria-labelledby="decks-title">
          <div className="section-heading">
            <div>
              <p className="page-kicker">Your library</p>
              <h2 id="decks-title" className="section-title">Study decks</h2>
            </div>
            {!loading && decks.length > 0 && <span className="workspace-note">{decks.length} {decks.length === 1 ? "deck" : "decks"}</span>}
          </div>

          {message && <p role="status" className="mb-4 text-sm font-semibold text-[var(--pine-deep)]">{message}</p>}
          {loading ? (
            <p className="workspace-note py-6">Loading your decks…</p>
          ) : decks.length === 0 ? (
            <div className="quiet-panel">
              <h3>Your first deck starts here</h3>
              <p>Add a subject above to make a home for your flashcards. You can come back to this space anytime.</p>
            </div>
          ) : (
            <ul className="deck-list">
              {decks.map((deck) => (
                <li key={deck.id} className="deck-row">
                  <a href={`/decks/${deck.id}`} className="deck-link">
                    <div>
                      <h3 className="deck-name">{deck.name}</h3>
                      <p className="deck-date">Created {new Date(deck.created_at).toLocaleDateString()}</p>
                    </div>
                    <span className="deck-open">Open deck</span>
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
