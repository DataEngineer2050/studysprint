import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../lib/supabase-admin";

const DECK_COLUMNS = "id, workspace_id, name, created_at";
const UUID_PATTERN = /^[0-9a-f]{8}-[0-9a-f]{4}-[1-8][0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i;

function readWorkspaceId(request: Request): string | null {
  const workspaceId = request.headers.get("x-workspace-id");
  return workspaceId && UUID_PATTERN.test(workspaceId) ? workspaceId : null;
}

export async function GET(request: Request) {
  const workspaceId = readWorkspaceId(request);
  if (!workspaceId) {
    return NextResponse.json({ error: "A valid workspace is required." }, { status: 400 });
  }

  try {
    const { data, error } = await getSupabaseAdmin()
      .from("decks")
      .select(DECK_COLUMNS)
      .eq("workspace_id", workspaceId)
      .order("created_at", { ascending: false });
    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch {
    return NextResponse.json({ error: "Could not load decks." }, { status: 500 });
  }
}

export async function POST(request: Request) {
  const workspaceId = readWorkspaceId(request);
  if (!workspaceId) {
    return NextResponse.json({ error: "A valid workspace is required." }, { status: 400 });
  }

  try {
    const body: unknown = await request.json();
    const name = typeof body === "object" && body !== null && "name" in body
      ? (body as { name: unknown }).name
      : null;
    if (typeof name !== "string" || !name.trim()) {
      return NextResponse.json({ error: "A deck name is required." }, { status: 400 });
    }

    const { data, error } = await getSupabaseAdmin()
      .from("decks")
      .insert({ name: name.trim(), workspace_id: workspaceId })
      .select(DECK_COLUMNS)
      .single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create the deck." }, { status: 500 });
  }
}
