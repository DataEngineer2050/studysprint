import CardManager from "./card-manager";

export default async function DeckPage({ params }: { params: Promise<{ deckId: string }> }) {
  const { deckId } = await params;
  return <CardManager deckId={deckId} />;
}
