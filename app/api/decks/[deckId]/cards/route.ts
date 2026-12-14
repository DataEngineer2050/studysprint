import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../lib/supabase-admin";
import { findWorkspaceDeck, isUuid, readWorkspaceId, validateCardFields } from "../../../../../lib/cards-server";

const CARD_COLUMNS = "id, deck_id, front, back, box, created_at, updated_at";
type Context = { params: Promise<{ deckId: string }> };

export async function GET(request: Request, context: Context) {
  const workspaceId = readWorkspaceId(request);
  const { deckId } = await context.params;
  if (!workspaceId || !isUuid(deckId)) {
    return NextResponse.json({ error: "A valid workspace and deck are required." }, { status: 400 });
  }

  try {
    const { data: deck, error: deckError } = await findWorkspaceDeck(deckId, workspaceId);
    if (deckError) throw deckError;
    if (!deck) return NextResponse.json({ error: "Deck not found." }, { status: 404 });

    const { data, error } = await getSupabaseAdmin()
      .from("cards")
      .select(CARD_COLUMNS)
      .eq("deck_id", deckId)
      .order("created_at", { ascending: true });
    if (error) throw error;
    return NextResponse.json(data ?? []);
  } catch {
    return NextResponse.json({ error: "Could not load cards." }, { status: 500 });
  }
}

export async function POST(request: Request, context: Context) {
  const workspaceId = readWorkspaceId(request);
  const { deckId } = await context.params;
  if (!workspaceId || !isUuid(deckId)) {
    return NextResponse.json({ error: "A valid workspace and deck are required." }, { status: 400 });
  }

  let body: unknown;
  try {
    body = await request.json();
  } catch {
    return NextResponse.json({ error: "A valid card is required." }, { status: 400 });
  }
  const validation = validateCardFields(body);
  if (!validation.fields) {
    return NextResponse.json({ error: validation.error }, { status: 400 });
  }

  try {
    const { data: deck, error: deckError } = await findWorkspaceDeck(deckId, workspaceId);
    if (deckError) throw deckError;
    if (!deck) return NextResponse.json({ error: "Deck not found." }, { status: 404 });

    const { data, error } = await getSupabaseAdmin()
      .from("cards")
      .insert({ deck_id: deckId, ...validation.fields, box: 1 })
      .select(CARD_COLUMNS)
      .single();
    if (error) throw error;
    return NextResponse.json(data, { status: 201 });
  } catch {
    return NextResponse.json({ error: "Could not create the card." }, { status: 500 });
  }
}
