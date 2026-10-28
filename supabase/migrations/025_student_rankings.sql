-- 025: Ranking mensual Top 10 (nota por nivel ≥ 90%)
-- Ejecutar en Supabase → SQL Editor (Carlos)
-- Nota: si ya corriste 025 con Top 5, ejecuta también 026_ranking_top10.sql

create table if not exists public.ranking_periods (
  year_month text primary key
    check (year_month ~ '^[0-9]{4}-[0-9]{2}$'),
  label text not null,
  published_at timestamptz not null default now(),
  created_at timestamptz not null default now()
);

create table if not exists public.ranking_entries (
  id uuid primary key default gen_random_uuid(),
  year_month text not null references public.ranking_periods(year_month) on delete cascade,
  rank int not null check (rank >= 1 and rank <= 10),
  ci_normalized text not null,
  full_name text not null,
  level_number int not null check (level_number >= 1 and level_number <= 99),
  average_percent numeric(5,2) not null
    check (average_percent >= 90 and average_percent <= 100),
  created_at timestamptz not null default now(),
  unique (year_month, rank),
  unique (year_month, ci_normalized)
);

create index if not exists ranking_entries_period_idx
  on public.ranking_entries (year_month, rank);

-- Si la tabla ya existía sin level_number (intento previo):
alter table public.ranking_entries
  add column if not exists level_number int;

alter table public.ranking_periods enable row level security;
alter table public.ranking_entries enable row level security;

drop policy if exists "ranking_periods_read_authenticated" on public.ranking_periods;
create policy "ranking_periods_read_authenticated"
  on public.ranking_periods for select
  using (true);

drop policy if exists "ranking_entries_read_authenticated" on public.ranking_entries;
create policy "ranking_entries_read_authenticated"
  on public.ranking_entries for select
  using (true);

drop policy if exists "ranking_periods_director_write" on public.ranking_periods;
create policy "ranking_periods_director_write"
  on public.ranking_periods for all
  using (public.current_user_role() = 'director')
  with check (public.current_user_role() = 'director');

drop policy if exists "ranking_entries_director_write" on public.ranking_entries;
create policy "ranking_entries_director_write"
  on public.ranking_entries for all
  using (public.current_user_role() = 'director')
  with check (public.current_user_role() = 'director');
