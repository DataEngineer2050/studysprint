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
    <main className="app-shell">
      <div className="app-content">
        <nav className="brand-bar" aria-label="Main navigation">
          <a href="/" className="brand-name">StudySprint</a>
          <a href="/" className="workspace-note">All decks</a>
        </nav>
        <header className="page-header">
          <p className="page-kicker">Build your study set</p>
          <div className="section-heading">
            <div>
              <h1 className="home-title">Cards</h1>
              <p className="home-copy">Add a question on the front and its answer on the back. Keep each side under 200 characters.</p>
            </div>
            {cards.length > 0 && <a href={`/decks/${deckId}/study`} className="primary-button">Study deck</a>}
          </div>
          {!loading && cards.length === 0 && <p className="workspace-note">Add cards before starting a study session.</p>}
        </header>

        <form onSubmit={addCard} className="create-panel card-form">
          <label className="field-label">Front
            <textarea value={front} onChange={(event) => setFront(limitCharacters(event.target.value))} maxLength={400} rows={3} className="paper-input font-normal" />
          </label>
          <label className="field-label">Back
            <textarea value={back} onChange={(event) => setBack(limitCharacters(event.target.value))} maxLength={400} rows={3} className="paper-input font-normal" />
          </label>
          <div className="card-form__footer">
            <span className="workspace-note">{Array.from(front).length}/200 front · {Array.from(back).length}/200 back</span>
            <button disabled={busy || loading} className="primary-button">Add card</button>
          </div>
        </form>

        {message && <p role="status" className="form-message">{message}</p>}
        <section className="card-list-section" aria-labelledby="card-list-title">
          <div className="section-heading">
            <h2 id="card-list-title" className="section-title">Your cards</h2>
            {!loading && <span className="workspace-note">{cards.length} {cards.length === 1 ? "card" : "cards"}</span>}
          </div>
          {loading ? <p className="workspace-note py-6">Loading cards…</p> : cards.length === 0 ? (
            <div className="quiet-panel"><p>No cards yet. Add your first question above to get started.</p></div>
          ) : (
            <ul className="card-record-list">
              {cards.map((card) => <li key={card.id} className="card-record">
                {editingId === card.id ? (
                  <div className="card-edit-form">
                    <label className="field-label">Front
                      <textarea value={editFront} onChange={(event) => setEditFront(limitCharacters(event.target.value))} maxLength={400} rows={2} className="paper-input font-normal" />
                    </label>
                    <label className="field-label">Back
                      <textarea value={editBack} onChange={(event) => setEditBack(limitCharacters(event.target.value))} maxLength={400} rows={2} className="paper-input font-normal" />
                    </label>
                    <div className="card-record__actions">
                      <button onClick={() => saveEdit(card.id)} disabled={busy} className="primary-button">Save</button>
                      <button onClick={() => setEditingId(null)} className="secondary-button">Cancel</button>
                    </div>
                  </div>
                ) : (
                  <>
                    <div className="card-record__side">
                      <span className="card-record__label">Front</span>
                      <p>{card.front}</p>
                    </div>
                    <div className="card-record__side">
                      <span className="card-record__label">Back · Box {card.box}</span>
                      <p>{card.back}</p>
                    </div>
                    <div className="card-record__actions">
                      <button onClick={() => beginEdit(card)} className="secondary-button">Edit</button>
                      <button onClick={() => removeCard(card.id)} disabled={busy} className="secondary-button">Delete</button>
                    </div>
                  </>
                )}
              </li>)}
            </ul>
          )}
        </section>
      </div>
    </main>
  );
}
