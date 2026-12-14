export type Deck = {
  id: string;
  workspace_id: string;
  name: string;
  created_at: string;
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
