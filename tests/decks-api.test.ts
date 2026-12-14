import { beforeEach, describe, expect, it, vi } from "vitest";

const WORKSPACE_A = "123e4567-e89b-42d3-a456-426614174000";
const WORKSPACE_B = "987e6543-e21b-42d3-a456-426614174000";
const createdDeck = {
  id: "456e4567-e89b-42d3-a456-426614174000",
  workspace_id: WORKSPACE_A,
  name: "Biology",
  created_at: "2026-12-14T00:00:00.000Z",
};
let capturedRequests: Request[] = [];

describe("decks API", () => {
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
        if (request.method === "POST") {
          const deck = await request.clone().json();
          return Response.json({ ...createdDeck, ...deck }, { status: 201 });
        }
        const records = url.searchParams.get("workspace_id") === `eq.${WORKSPACE_A}`
          ? [createdDeck]
          : [];
        return Response.json(records);
      }),
    );
  });

  it("lists only the current workspace's decks", async () => {
    const { GET } = await import("../app/api/decks/route");
    const response = await GET(new Request("http://localhost/api/decks", {
      headers: { "x-workspace-id": WORKSPACE_A },
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([createdDeck]);
    const requestedUrl = new URL(vi.mocked(fetch).mock.calls[0][0] as string);
    expect(requestedUrl.searchParams.get("workspace_id")).toBe(`eq.${WORKSPACE_A}`);
    expect(requestedUrl.searchParams.get("workspace_id")).not.toContain(WORKSPACE_B);
  });

  it("does not return one workspace's decks to a different workspace", async () => {
    const { GET } = await import("../app/api/decks/route");
    const response = await GET(new Request("http://localhost/api/decks", {
      headers: { "x-workspace-id": WORKSPACE_B },
    }));

    expect(response.status).toBe(200);
    expect(await response.json()).toEqual([]);
    const requestedUrl = new URL(vi.mocked(fetch).mock.calls[0][0] as string);
    expect(requestedUrl.searchParams.get("workspace_id")).toBe(`eq.${WORKSPACE_B}`);
  });

  it("creates a deck inside the current workspace", async () => {
    const { POST } = await import("../app/api/decks/route");
    const response = await POST(new Request("http://localhost/api/decks", {
      method: "POST",
      headers: { "x-workspace-id": WORKSPACE_A, "content-type": "application/json" },
      body: JSON.stringify({ name: "Biology" }),
    }));

    expect(response.status).toBe(201);
    expect(await response.json()).toEqual(createdDeck);
    const request = capturedRequests[0];
    expect(await request.clone().json()).toEqual({
      name: "Biology",
      workspace_id: WORKSPACE_A,
    });
  });

  it("rejects requests without a valid workspace", async () => {
    const { GET, POST } = await import("../app/api/decks/route");
    const missing = await GET(new Request("http://localhost/api/decks"));
    const malformed = await POST(new Request("http://localhost/api/decks", {
      method: "POST",
      headers: { "x-workspace-id": "other", "content-type": "application/json" },
      body: JSON.stringify({ name: "Biology" }),
    }));

    expect(missing.status).toBe(400);
    expect(malformed.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });

  it("rejects an empty deck name", async () => {
    const { POST } = await import("../app/api/decks/route");
    const response = await POST(new Request("http://localhost/api/decks", {
      method: "POST",
      headers: { "x-workspace-id": WORKSPACE_A, "content-type": "application/json" },
      body: JSON.stringify({ name: "   " }),
    }));

    expect(response.status).toBe(400);
    expect(fetch).not.toHaveBeenCalled();
  });
});
