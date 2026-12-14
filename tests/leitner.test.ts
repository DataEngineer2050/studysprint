import { describe, expect, it } from "vitest";
import { moveCard, nextCard } from "../lib/leitner";

describe("Leitner rules", () => {
  it("moves a card from box 2 to box 3 after a correct answer", () => {
    expect(moveCard({ id: "card-2", box: 2 }, "correct")).toEqual({ id: "card-2", box: 3 });
  });

  it("keeps a correct box 5 card in box 5", () => {
    expect(moveCard({ id: "card-5", box: 5 }, "correct")).toEqual({ id: "card-5", box: 5 });
  });

  it("moves a wrong box 4 card back to box 1", () => {
    expect(moveCard({ id: "card-4", box: 4 }, "wrong")).toEqual({ id: "card-4", box: 1 });
  });

  it("selects the box 1 card next from cards in boxes 3, 1, and 2", () => {
    const cards = [
      { id: "box-3", box: 3 },
      { id: "box-1", box: 1 },
      { id: "box-2", box: 2 },
    ];

    expect(nextCard(cards)).toEqual({ id: "box-1", box: 1 });
    expect(cards.map((card) => card.id)).toEqual(["box-3", "box-1", "box-2"]);
  });

  it("returns no next card for an empty study queue", () => {
    expect(nextCard([])).toBeNull();
  });
});
