# StudySprint

StudySprint is a flashcard app. This first slice lets each browser workspace create and view its own decks.

## Run locally

1. Run `supabase/schema.sql` in the Supabase SQL editor to create the decks table.
2. Set `SUPABASE_URL` and `SUPABASE_SECRET_KEY` in `.env.local`.
3. Run `npm run dev` and open the local URL printed by Next.js.

The Supabase secret key is used only by the server route. The browser stores a generated workspace ID in local storage and sends it with deck requests.

## Commands

- `npm test` runs the Vitest suite.
- `npm run lint` runs the TypeScript check.
- `npm run build` creates a production build.
