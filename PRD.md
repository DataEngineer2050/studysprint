# StudySprint MVP PRD

## Overview

StudySprint is a small, responsive flashcard app for students who want to create decks and practice question-and-answer cards. Study mode uses Leitner boxes to bring lower-box cards forward. The MVP is sized for a two-hour assignment and uses Next.js on Vercel with Supabase Postgres.

## Problem and users

Students need a quick way to organize study questions and practice recalling their answers. StudySprint lets a student add a deck, add cards, and review all cards in that deck with a simple right-or-wrong Leitner flow. The app has no login or accounts, and each browser workspace should see only its own decks.

## Goals

- Let a student create and view decks.
- Let a student add, edit, and delete cards.
- Let a student study every card in a deck and update its Leitner box.
- Persist decks, cards, and progress in Supabase for the same browser workspace.
- Keep the interface usable on phones and desktops.
- Keep the feature small enough for a two-hour assignment.

## User stories

1. As a student, I can view my decks so I can choose one to study.
2. As a student, I can create a deck so I can organize cards by subject.
3. As a student, I can add a card with a front and back so I can practice a question and its answer.
4. As a student, I can edit or delete a card so I can keep my study material accurate.
5. As a student, I can start studying a deck so I can practice its cards.
6. As a student, I can see a question before its answer so I can try to recall the answer.
7. As a student, I can reveal the answer and mark it right or wrong so the card's Leitner box updates.
8. As a student, I can see lower-box cards before higher-box cards so I practice harder cards first.
9. As a student, I can return later and find my decks, cards, and box progress saved.
10. As a student, I can use the app on a phone or desktop.

## User experience

### Deck list

- Show decks belonging to the current browser workspace.
- Let the student create a deck.
- Deck editing is not part of the MVP. Deck deletion is a stretch goal.
- An empty deck list should guide the student to create a deck.

### Card management

- A deck contains cards with a question on the front and answer on the back.
- Let the student add, edit, and delete cards.
- Both card fields are required and each is limited to 200 characters.
- An empty deck should explain that cards must be added before studying.

### Study mode

- Study every card in the selected deck; do not add due-date scheduling.
- Show the front first and keep the back hidden until the student reveals it.
- After revealing the back, offer right and wrong responses.
- Apply the Leitner rules below and order cards by ascending box number.

## Leitner rules

- There are exactly five boxes: 1, 2, 3, 4, and 5.
- A new card starts in box 1.
- A right answer moves a card up by one box: 1 → 2 → 3 → 4 → 5.
- A right answer in box 5 leaves the card in box 5.
- A wrong answer sends a card to box 1, regardless of its current box.
- Study mode includes every card in the selected deck.
- Cards appear in ascending box order: box 1 first, then 2, 3, 4, and 5. Order among cards in the same box is unspecified.

## Acceptance criteria

- Creating a deck adds it to the current workspace's deck list.
- Saving a card with an empty front shows **“Front is required”** and does not save the card.
- Saving a card with an empty back shows **“Back is required”** and does not save the card.
- A 200-character front or back can be saved. A value longer than 200 characters is rejected.
- A new card is saved in box 1.
- A study card initially shows its front and hides its back. Revealing the answer displays the back.
- Marking a card right advances it one box. Marking a box 5 card right leaves it in box 5.
- Marking a card wrong moves it to box 1 from any box.
- Study mode includes every card in the selected deck and places lower-numbered boxes before higher-numbered boxes.
- An empty deck shows a prompt to add cards and cannot start a study session.
- After reload, the same browser workspace can still see its decks, cards, and progress.
- A different browser workspace does not see or change those decks through the app.
- Deck editing is unavailable. Deck deletion is not required for MVP acceptance.

## Data model

### `decks`

| Column | Type | Constraints / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `workspace_id` | UUID | Required; scopes a deck to a browser workspace |
| `name` | Text | Required; deck name |
| `created_at` | Timestamp | Creation time |

### `cards`

| Column | Type | Constraints / purpose |
|---|---|---|
| `id` | UUID | Primary key |
| `deck_id` | UUID | Required; foreign key to `decks.id` |
| `front` | Text | Required; maximum 200 characters |
| `back` | Text | Required; maximum 200 characters |
| `box` | Integer | Required; default 1; constrained to 1–5 |
| `created_at` | Timestamp | Creation time |
| `updated_at` | Timestamp | Last edit time |

## Non-goals and out of scope

- Login or accounts
- Sharing decks or progress between users
- Editing decks; deck deletion is a stretch goal
- Images, rich text, and import/export
- Statistics pages, charts, streaks, and reminders
- Due-date scheduling
- AI features
- Paid services or API keys beyond Supabase

## Technical and testing notes

- Use Next.js on Vercel and Supabase Postgres.
- Validate card input on the server as well as in the user interface.
- Keep Supabase secrets in server code and load them from process environment variables.
- Test the user-visible deck and study flows at the app boundary, with Supabase at the persistence boundary. Cover card validation, empty decks, answer reveal, Leitner transitions, ordering, persistence, and workspace separation.
- There is currently no application code or test suite in the repository to use as test prior art.

## Open implementation constraint

The product requires no login and no sharing between users while storing data in Supabase. A browser-generated workspace ID can scope normal app queries, but it is not account-based identity and does not by itself provide strong authorization. The implementation must avoid exposing one workspace's data through the app; stronger security guarantees would require an additional identity or authorization mechanism and are not specified for this MVP.
