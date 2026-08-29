-- 018: Récord histórico + inscripción Avanzado + editar unidades de nivel
-- Ejecutar en Supabase → SQL Editor

alter table public.student_portal
  add column if not exists enrolled_avanzado boolean not null default false;

create table if not exists public.student_level_scores (
  id uuid primary key default gen_random_uuid(),
  ci_normalized text not null,
  track text not null default 'intermedio-avanzado'
    check (track in ('intermedio-avanzado', 'avanzado')),
  display_level int not null check (display_level >= 1 and display_level <= 18),
  level_number int references public.levels(level_number),
  score_percent numeric(5,2) check (score_percent is null or (score_percent >= 0 and score_percent <= 100)),
  notes text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (ci_normalized, track, display_level)
);

create index if not exists student_level_scores_ci_idx
  on public.student_level_scores (ci_normalized);

drop trigger if exists student_level_scores_updated_at on public.student_level_scores;
create trigger student_level_scores_updated_at
  before update on public.student_level_scores
  for each row execute function public.set_updated_at();

alter table public.student_level_scores enable row level security;

drop policy if exists "student_level_scores_director_all" on public.student_level_scores;
create policy "student_level_scores_director_all"
  on public.student_level_scores for all
  using (public.current_user_role() = 'director')
  with check (public.current_user_role() = 'director');

-- Director puede editar unidades / libro del plan de niveles
drop policy if exists "levels_update_director" on public.levels;
create policy "levels_update_director"
  on public.levels for update
  using (public.current_user_role() = 'director')
  with check (public.current_user_role() = 'director');
