export type Answer = "correct" | "wrong";
export type BoxedCard = { box: number };

export function moveCard<T extends BoxedCard>(card: T, answer: Answer): T {
  const box = answer === "wrong" ? 1 : Math.min(card.box + 1, 5);
  return { ...card, box };
}

export function nextCard<T extends BoxedCard>(cards: readonly T[]): T | null {
  if (cards.length === 0) return null;
  return cards.reduce((next, card) => card.box < next.box ? card : next);
}

export function sortCardsByBox<T extends BoxedCard>(cards: readonly T[]): T[] {
  return [...cards].sort((left, right) => left.box - right.box);
}
