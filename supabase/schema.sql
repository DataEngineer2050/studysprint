create table if not exists public.decks (
  id uuid primary key default gen_random_uuid(),
  workspace_id uuid not null,
  name text not null,
  created_at timestamptz not null default now()
);

create index if not exists decks_workspace_created_at_idx
  on public.decks (workspace_id, created_at desc);

alter table public.decks enable row level security;
