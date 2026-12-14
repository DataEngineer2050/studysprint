import { beforeEach, describe, expect, it, vi } from "vitest";

const WORKSPACE_ID = "123e4567-e89b-42d3-a456-426614174000";
const DECK_ID = "456e4567-e89b-42d3-a456-426614174000";
const CARD_ID = "987e6543-e21b-42d3-a456-426614174000";
const cards = [
  { id: "card-three", deck_id: DECK_ID, front: "Q3", back: "A3", box: 3 },
  { id: "card-one", deck_id: DECK_ID, front: "Q1", back: "A1", box: 1 },
  { id: CARD_ID, deck_id: DECK_ID, front: "Q2", back: "A2", box: 2 },
];
let capturedRequests: Request[] = [];

function studyRequest(method: string, body?: unknown) {
  return new Request(`http://localhost/api/decks/${DECK_ID}/study`, {
    method,
    headers: {
      "x-workspace-id": WORKSPACE_ID,
      ...(body === undefined ? {} : { "content-type": "application/json" }),
    },
    ...(body === undefined ? {} : { body: JSON.stringify(body) }),
  });
}

const context = { params: Promise.resolve({ deckId: DECK_ID }) };

describe("study API", () => {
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
        if (request.method === "GET") {
          const card = cards.find((candidate) => url.searchParams.get("id") === `eq.${candidate.id}`);
          return Response.json(card ?? cards);
        }
        const changes = await request.clone().json();
        const card = cards.find((candidate) => url.searchParams.get("id") === `eq.${candidate.id}`) ?? cards[2];
        return Response.json({ ...card, ...changes });
      }),
    );
  });

  it("loads every study card ordered by its box", async () => {
    const { GET } = await import("../app/api/decks/[deckId]/study/route");
    const response = await GET(studyRequest("GET"), context);

    expect(response.status).toBe(200);
    expect((await response.json()).map((card: { id: string }) => card.id)).toEqual([
      "card-one",
      CARD_ID,
      "card-three",
    ]);
    const deckQuery = capturedRequests.find((request) => new URL(request.url).pathname.endsWith("/decks"));
    expect(new URL(deckQuery!.url).searchParams.get("workspace_id")).toBe(`eq.${WORKSPACE_ID}`);
  });

  it("saves a correct answer's new box through the server", async () => {
    const { POST } = await import("../app/api/decks/[deckId]/study/route");
    const response = await POST(studyRequest("POST", { cardId: CARD_ID, answer: "correct" }), context);

    expect(response.status).toBe(200);
    expect(await response.json()).toMatchObject({ id: CARD_ID, box: 3 });
    const update = capturedRequests.find((request) => request.method === "PATCH");
    expect(update).toBeDefined();
    expect(await update!.clone().json()).toMatchObject({ box: 3 });
    expect(new URL(update!.url).searchParams.get("deck_id")).toBe(`eq.${DECK_ID}`);
  });
});
