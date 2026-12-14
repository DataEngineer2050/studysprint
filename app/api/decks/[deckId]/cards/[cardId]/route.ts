import { NextResponse } from "next/server";
import { getSupabaseAdmin } from "../../../../../../lib/supabase-admin";
import { findWorkspaceDeck, isUuid, readWorkspaceId, validateCardFields } from "../../../../../../lib/cards-server";

const CARD_COLUMNS = "id, deck_id, front, back, box, created_at, updated_at";
type Context = { params: Promise<{ deckId: string; cardId: string }> };

export async function PATCH(request: Request, context: Context) {
  const workspaceId = readWorkspaceId(request);
  const { deckId, cardId } = await context.params;
  if (!workspaceId || !isUuid(deckId) || !isUuid(cardId)) {
    return NextResponse.json({ error: "A valid workspace, deck, and card are required." }, { status: 400 });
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
      .update({ ...validation.fields, updated_at: new Date().toISOString() })
      .eq("id", cardId)
      .eq("deck_id", deckId)
      .select(CARD_COLUMNS)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Card not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Could not update the card." }, { status: 500 });
  }
}

export async function DELETE(request: Request, context: Context) {
  const workspaceId = readWorkspaceId(request);
  const { deckId, cardId } = await context.params;
  if (!workspaceId || !isUuid(deckId) || !isUuid(cardId)) {
    return NextResponse.json({ error: "A valid workspace, deck, and card are required." }, { status: 400 });
  }

  try {
    const { data: deck, error: deckError } = await findWorkspaceDeck(deckId, workspaceId);
    if (deckError) throw deckError;
    if (!deck) return NextResponse.json({ error: "Deck not found." }, { status: 404 });

    const { data, error } = await getSupabaseAdmin()
      .from("cards")
      .delete()
      .eq("id", cardId)
      .eq("deck_id", deckId)
      .select("id")
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Card not found." }, { status: 404 });
    return NextResponse.json({ deleted: true });
  } catch {
    return NextResponse.json({ error: "Could not delete the card." }, { status: 500 });
  }
}
