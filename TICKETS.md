# StudySprint MVP Tickets

Tickets are ordered by dependency. Each ticket delivers a demonstrable user outcome when its listed blockers are complete. Tests for logic should be written before implementation.

## 1. Create and view decks

**Blocked by:** None (can start immediately)

**What to build:** A student can create a deck and see it in the deck list, saved in Supabase and scoped to the current browser workspace.

- [ ] The app shell connects to Supabase and supports creating and listing decks.
- [ ] An empty deck list guides the student to create a deck.
- [ ] A deck remains visible in the same browser workspace after reload.
- [ ] A different browser workspace does not see or change the deck through the app.
- [ ] The deck flow works on phone and desktop.
- [ ] Tests cover the observable behavior before implementation.

## 2. Add and manage cards

**Blocked by:** Ticket 1

**What to build:** A student can add, edit, and delete cards in a deck.

- [ ] Each card has a required front and back, each limited to 200 characters.
- [ ] Saving an empty front shows “Front is required” and does not save the card.
- [ ] Saving an empty back shows “Back is required” and does not save the card.
- [ ] A 200-character front or back can be saved; longer values are rejected.
- [ ] A new card starts in box 1.
- [ ] Card changes remain available after reload in the same browser workspace.
- [ ] Tests cover the observable behavior before implementation.

## 3. Study one deck with Leitner boxes

**Blocked by:** Ticket 2

**What to build:** A student can study all cards in a deck, reveal answers, mark them right or wrong, and see progress saved.

- [ ] Study mode includes every card in the selected deck.
- [ ] The front appears first; revealing the answer displays the back.
- [ ] A right answer moves a card up one box, capped at box 5.
- [ ] A wrong answer returns a card to box 1 from any box.
- [ ] Cards in lower-numbered boxes appear before cards in higher-numbered boxes.
- [ ] Progress remains saved after reload in the same browser workspace.
- [ ] An empty deck prompts the student to add cards and cannot start a study session.
- [ ] Tests cover the observable behavior before implementation.

## 4. Polish the deck and card flow with `frontend-design`

**Blocked by:** Tickets 1 and 2

**What to build:** A student can create a deck and manage its cards through a clear, visually cohesive, accessible interface.

- [ ] Prepare a focused design plan for the deck list and card management flow, grounded in StudySprint's student audience and flashcard use.
- [ ] Apply the reviewed design to the deck list and card management screens.
- [ ] The flow works at phone and desktop sizes.
- [ ] Keyboard focus is visible and color contrast is accessible.
- [ ] Motion respects reduced-motion preferences.

## 5. Deploy the app to Vercel

**Blocked by:** Ticket 1 only

**What to build:** The deck creation and listing flow is available on Vercel, with later changes deployed automatically.

- [ ] Deploy the working deck flow to Vercel.
- [ ] Configure the required Supabase environment values without exposing server-only secrets to client code.
- [ ] Verify the deployed app can create and list a deck.
- [ ] Confirm changes pushed to the deployment branch trigger a new deployment.

