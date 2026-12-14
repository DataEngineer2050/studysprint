import { NextResponse } from "next/server";
import { findWorkspaceDeck, isUuid, readWorkspaceId } from "../../../../../lib/cards-server";
import { getSupabaseAdmin } from "../../../../../lib/supabase-admin";
import { Answer, moveCard, sortCardsByBox } from "../../../../../lib/leitner";

const CARD_COLUMNS = "id, deck_id, front, back, box, created_at, updated_at";
const PAGE_SIZE = 1000;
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

    const cards = [];
    for (let offset = 0; ; offset += PAGE_SIZE) {
      const { data, error } = await getSupabaseAdmin()
        .from("cards")
        .select(CARD_COLUMNS)
        .eq("deck_id", deckId)
        .order("box", { ascending: true })
        .order("created_at", { ascending: true })
        .order("id", { ascending: true })
        .range(offset, offset + PAGE_SIZE - 1);
      if (error) throw error;
      const page = data ?? [];
      cards.push(...page);
      if (page.length < PAGE_SIZE) break;
    }
    return NextResponse.json(sortCardsByBox(cards));
  } catch {
    return NextResponse.json({ error: "Could not load the study deck." }, { status: 500 });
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
    return NextResponse.json({ error: "A valid answer is required." }, { status: 400 });
  }
  const cardId = typeof body === "object" && body !== null && "cardId" in body
    ? (body as { cardId: unknown }).cardId
    : null;
  const answer = typeof body === "object" && body !== null && "answer" in body
    ? (body as { answer: unknown }).answer
    : null;
  if (typeof cardId !== "string" || !isUuid(cardId) || (answer !== "correct" && answer !== "wrong")) {
    return NextResponse.json({ error: "A valid card and answer are required." }, { status: 400 });
  }

  try {
    const { data: deck, error: deckError } = await findWorkspaceDeck(deckId, workspaceId);
    if (deckError) throw deckError;
    if (!deck) return NextResponse.json({ error: "Deck not found." }, { status: 404 });

    const supabase = getSupabaseAdmin();
    const { data: card, error: cardError } = await supabase
      .from("cards")
      .select(CARD_COLUMNS)
      .eq("id", cardId)
      .eq("deck_id", deckId)
      .maybeSingle();
    if (cardError) throw cardError;
    if (!card) return NextResponse.json({ error: "Card not found." }, { status: 404 });

    const moved = moveCard(card, answer as Answer);
    const { data, error } = await supabase
      .from("cards")
      .update({ box: moved.box, updated_at: new Date().toISOString() })
      .eq("id", cardId)
      .eq("deck_id", deckId)
      .select(CARD_COLUMNS)
      .maybeSingle();
    if (error) throw error;
    if (!data) return NextResponse.json({ error: "Card not found." }, { status: 404 });
    return NextResponse.json(data);
  } catch {
    return NextResponse.json({ error: "Could not save the study answer." }, { status: 500 });
  }
}
