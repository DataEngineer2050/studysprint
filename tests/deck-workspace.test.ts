import { describe, expect, it, vi } from "vitest";
import { getOrCreateWorkspaceId, listDecks, saveDeck } from "../lib/decks-client";

const WORKSPACE_ID = "123e4567-e89b-42d3-a456-426614174000";

function memoryStorage(): Storage {
  const values = new Map<string, string>();
  return {
    get length() { return values.size; },
    clear: () => values.clear(),
    getItem: (key) => values.get(key) ?? null,
    key: (index) => [...values.keys()][index] ?? null,
    removeItem: (key) => values.delete(key),
    setItem: (key, value) => values.set(key, String(value)),
  };
}

describe("browser workspace", () => {
  it("keeps its workspace ID across reloads and sends it with deck requests", async () => {
    const storage = memoryStorage();
    const firstLoadId = getOrCreateWorkspaceId(storage, () => WORKSPACE_ID);
    const reloadedId = getOrCreateWorkspaceId(storage, () => "a-different-id");
    const fetchMock = vi.fn(async (_input: RequestInfo | URL, _init?: RequestInit) =>
      Response.json([]),
    );
    vi.stubGlobal("fetch", fetchMock);

    await listDecks(reloadedId);
    await saveDeck(reloadedId, "Biology");

    expect(reloadedId).toBe(firstLoadId);
    expect(fetchMock.mock.calls[0][1]?.headers).toEqual({ "x-workspace-id": WORKSPACE_ID });
    expect(fetchMock.mock.calls[1][1]?.headers).toEqual({
      "content-type": "application/json",
      "x-workspace-id": WORKSPACE_ID,
    });
  });

  it("gives separate browser storage a separate workspace ID", () => {
    let next = 1;
    const makeId = () => `workspace-${next++}`;

    expect(getOrCreateWorkspaceId(memoryStorage(), makeId)).toBe("workspace-1");
    expect(getOrCreateWorkspaceId(memoryStorage(), makeId)).toBe("workspace-2");
  });
});
