export type Deck = {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
};

export type Card = {
  id: string;
  deck_id: string;
  front: string;
  back: string;
  box: number;
  created_at: string;
  updated_at: string;
};

type StorageLike = Pick<Storage, "getItem" | "setItem">;

const WORKSPACE_STORAGE_KEY = "studysprint-workspace-id";

export function getOrCreateWorkspaceId(
  storage: StorageLike,
  createId: () => string = () => crypto.randomUUID(),
): string {
  const existingId = storage.getItem(WORKSPACE_STORAGE_KEY);
  if (existingId) return existingId;

  const workspaceId = createId();
  storage.setItem(WORKSPACE_STORAGE_KEY, workspaceId);
  return workspaceId;
}

export async function listDecks(workspaceId: string): Promise<Deck[]> {
  const response = await fetch("/api/decks", {
    headers: { "x-workspace-id": workspaceId },
  });
  if (!response.ok) throw new Error("Could not load decks. Please try again.");
  return response.json() as Promise<Deck[]>;
}

export async function saveDeck(workspaceId: string, name: string): Promise<Deck> {
  const response = await fetch("/api/decks", {
    method: "POST",
    headers: {
      "content-type": "application/json",
      "x-workspace-id": workspaceId,
    },
    body: JSON.stringify({ name }),
  });
  if (!response.ok) throw new Error("Could not create the deck. Please try again.");
  return response.json() as Promise<Deck>;
}

async function readResponse<T>(response: Response, fallback: string): Promise<T> {
  if (!response.ok) {
    const body = await response.json().catch(() => null) as { error?: unknown } | null;
    throw new Error(typeof body?.error === "string" ? body.error : fallback);
  }
  return response.json() as Promise<T>;
}

function cardsUrl(deckId: string): string {
  return `/api/decks/${encodeURIComponent(deckId)}/cards`;
}

export async function listCards(workspaceId: string, deckId: string): Promise<Card[]> {
  const response = await fetch(cardsUrl(deckId), {
    headers: { "x-workspace-id": workspaceId },
  });
  return readResponse(response, "Could not load cards. Please try again.");
}

export async function saveCard(workspaceId: string, deckId: string, front: string, back: string): Promise<Card> {
  const response = await fetch(cardsUrl(deckId), {
    method: "POST",
    headers: { "content-type": "application/json", "x-workspace-id": workspaceId },
    body: JSON.stringify({ front, back }),
  });
  return readResponse(response, "Could not create the card. Please try again.");
}

export async function updateCard(workspaceId: string, deckId: string, cardId: string, front: string, back: string): Promise<Card> {
  const response = await fetch(`${cardsUrl(deckId)}/${encodeURIComponent(cardId)}`, {
    method: "PATCH",
    headers: { "content-type": "application/json", "x-workspace-id": workspaceId },
    body: JSON.stringify({ front, back }),
  });
  return readResponse(response, "Could not update the card. Please try again.");
}

export async function deleteCard(workspaceId: string, deckId: string, cardId: string): Promise<void> {
  const response = await fetch(`${cardsUrl(deckId)}/${encodeURIComponent(cardId)}`, {
    method: "DELETE",
    headers: { "x-workspace-id": workspaceId },
  });
  await readResponse<{ deleted: boolean }>(response, "Could not delete the card. Please try again.");
}
