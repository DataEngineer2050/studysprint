create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists decks_workspace_created_at_idx
  on public.decks (workspace_id, created_at desc);

alter table public.decks enable row level security;

create table if not exists public.cards (
  id uuid primary key default gen_random_uuid(),
  deck_id uuid not null references public.decks(id) on delete cascade,
  front text not null check (char_length(front) <= 200 and length(trim(front)) > 0),
  back text not null check (char_length(back) <= 200 and length(trim(back)) > 0),
  box smallint not null default 1 check (box between 1 and 5),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists cards_deck_created_at_idx
  on public.cards (deck_id, created_at);

alter table public.cards enable row level security;

grant select, insert, update, delete on public.decks to service_role;
grant select, insert, update, delete on public.cards to service_role;
