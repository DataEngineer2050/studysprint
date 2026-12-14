import StudySession from "./study-session";

export default async function StudyPage({ params }: { params: Promise<{ deckId: string }> }) {
  const { deckId } = await params;
  return <StudySession deckId={deckId} />;
}
