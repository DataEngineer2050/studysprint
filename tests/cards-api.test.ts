import { beforeEach, describe, expect, it, vi } from "vitest";

const WORKSPACE_ID = "123e4567-e89b-42d3-a456-426614174000";
const DECK_ID = "456e4567-e89b-42d3-a456-426614174000";
const CARD_ID = "987e6543-e21b-42d3-a456-426614174000";
const savedCard = {
  id: CARD_ID,
  deck_id: DECK_ID,
  front: "What is a cell?",
  back: "The basic unit of life.",
  box: 1,
  created_at: "2026-12-14T00:00:00.000Z",
  updated_at: "2026-12-14T00:00:00.000Z",
};
let capturedRequests: Request[] = [];

function cardRequest(method: string, body?: unknown) {
  return new Request(`http://localhost/api/decks/${DECK_ID}/cards`, {
    method,
    headers: {
      "x-workspace-id": WORKSPACE_ID,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const deckContext = { params: Promise.resolve({ deckId: DECK_ID }) };

describe("cards API", () => {
  beforeEach(() => {
    capturedRequests = [];
    process.env.SUPABASE_URL = "https://studysprint-test.supabase.co";
    process.env.SUPABASE_SECRET_KEY = "test-secret-key";
    vi.stubGlobal(
      "fetch",
      vi.fn(async (input: RequestInfo | URL, init?: RequestInit) => {
        const request = input instanceof Request ? input : new Request(input, init);
        capturedRequests.push(request);
        const url = new URL(request.url);

        if (url.pathname.endsWith("/decks")) return Response.json({ id: DECK_ID });
        if (request.method === "GET") return Response.json([savedCard]);
        if (request.method === "POST" || request.method === "PATCH") {
          const changes = await request.clone().json();
          return Response.json({ ...savedCard, ...changes }, { status: request.method === "POST" ? 201 : 200 });
        }
        return Response.json({ id: CARD_ID });
      }),
    );
  });

  it("rejects an empty front on the server with the required message", async () => {
    const { POST } = await import("../app/api/decks/[deckId]/cards/route");
    const response = await POST(cardRequest("POST", { front: "  ", back: "An answer" }), deckContext);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Front is required" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects an empty back on the server with the required message", async () => {
    const { POST } = await import("../app/api/decks/[deckId]/cards/route");
    const response = await POST(cardRequest("POST", { front: "A question", back: "" }), deckContext);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Back is required" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a back longer than 200 characters on the server", async () => {
    const { POST } = await import("../app/api/decks/[deckId]/cards/route");
    const response = await POST(cardRequest("POST", { front: "A question", back: "b".repeat(201) }), deckContext);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Back must be 200 characters or fewer" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects a front longer than 200 characters on the server", async () => {
    const { POST } = await import("../app/api/decks/[deckId]/cards/route");
    const response = await POST(cardRequest("POST", { front: "f".repeat(201), back: "An answer" }), deckContext);

    expect(response.status).toBe(400);
    expect(await response.json()).toEqual({ error: "Front must be 200 characters or fewer" });
    expect(fetch).not.toHaveBeenCalled();
  });

  it("saves a 200-character back in box 1", async () => {
    const { POST } = await import("../app/api/decks/[deckId]/cards/route");
    const front = "f".repeat(200);
    const back = "b".repeat(200);
    const response = await POST(cardRequest("POST", { front, back }), deckContext);

    expect(response.status).toBe(201);
    expect(await response.json()).toMatchObject({ front, back, box: 1 });
    const inserted = capturedRequests.find((request) => request.method === "POST");
    expect(inserted && await inserted.clone().json()).toEqual({
      deck_id: DECK_ID,
      front,
      back,
      box: 1,
    });
  });

  it("lists cards only after verifying the deck belongs to the workspace", async () => {
    const { GET } = await import("../app/api/decks/[deckId]/cards/route");
    const response = await GET(cardRequest("GET"), deckContext);

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([savedCard]);
    const deckLookup = capturedRequests.find((request) => new URL(request.url).pathname.endsWith("/decks"));
    expect(new URL(deckLookup!.url).searchParams.get("workspace_id")).toBe(`eq.${WORKSPACE_ID}`);
  });

  it("edits and deletes cards within the selected deck", async () => {
    const itemContext = { params: Promise.resolve({ deckId: DECK_ID, cardId: CARD_ID }) };
    const { PATCH, DELETE } = await import("../app/api/decks/[deckId]/cards/[cardId]/route");
    const edited = await PATCH(new Request("http://localhost/api/cards", {
      method: "PATCH",
      headers: { "x-workspace-id": WORKSPACE_ID, "content-type": "application/json" },
      body: JSON.stringify({ front: "Updated question", back: "Updated answer" }),
    }), itemContext);
    const deleted = await DELETE(new Request("http://localhost/api/cards", {
      method: "DELETE",
      headers: { "x-workspace-id": WORKSPACE_ID },
    }), itemContext);

    expect(edited.status).toBe(200);
    expect(await edited.json()).toMatchObject({ front: "Updated question", back: "Updated answer" });
    expect(deleted.status).toBe(200);
    expect(await deleted.json()).toEqual({ deleted: true });
    const cardMutation = capturedRequests.find((request) => request.method === "PATCH");
    expect(new URL(cardMutation!.url).searchParams.get("deck_id")).toBe(`eq.${DECK_ID}`);
  });
});
