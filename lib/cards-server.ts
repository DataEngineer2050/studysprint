import { getSupabaseAdmin } from "./supabase-admin";

const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

export type CardFields = { front: string; back: string };

export function isUuid(value: string): boolean {
  return UUID_PATTERN.test(value);
}

export function readWorkspaceId(request: Request): string | null {
  const workspaceId = request.headers.get("x-workspace-id");
  return workspaceId && isUuid(workspaceId) ? workspaceId : null;
}

export function validateCardFields(body: unknown): { fields?: CardFields; error?: string } {
  const fields = typeof body === "object" && body !== null
    ? body as Record<string, unknown>
    : {};
  if (typeof fields.front !== "string" || !fields.front.trim()) {
    return { error: "Front is required" };
  }
  if (typeof fields.back !== "string" || !fields.back.trim()) {
    return { error: "Back is required" };
  }
  if (Array.from(fields.front).length > 200) {
    return { error: "Front must be 200 characters or fewer" };
  }
  if (Array.from(fields.back).length > 200) {
    return { error: "Back must be 200 characters or fewer" };
  }
  return { fields: { front: fields.front, back: fields.back } };
}

export async function findWorkspaceDeck(deckId: string, workspaceId: string) {
  return getSupabaseAdmin()
    .from("decks")
    .select("id")
    .eq("id", deckId)
    .eq("workspace_id", workspaceId)
    .maybeSingle();
}
