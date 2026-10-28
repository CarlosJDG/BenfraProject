-- 026: Ampliar ranking de Top 5 a Top 10
-- Ejecutar en Supabase → SQL Editor (Carlos)

alter table public.ranking_entries
  drop constraint if exists ranking_entries_rank_check;

alter table public.ranking_entries
  add constraint ranking_entries_rank_check
  check (rank >= 1 and rank <= 10);
