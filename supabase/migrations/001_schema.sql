-- BenfraProject: Centro Educativo Benjamin Franklin
-- Ejecutar en Supabase → SQL Editor → New query → Run

-- Extensiones
create extension if not exists "pgcrypto";

-- Tipos
create type user_role as enum ('director', 'teacher');
create type report_status as enum ('draft', 'submitted');
create type student_result as enum ('aprobado', 'en_riesgo', 'reprobado');
create type program_group as enum (
  'english_for_kids',
  'english_junior',
  'english_for_teens',
  'english_for_teens_and_adults'
);

-- Perfiles (vinculados a auth.users)
create table if not exists public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  full_name text not null,
  role user_role not null default 'teacher',
  created_at timestamptz not null default now()
);

-- Niveles del programa (PLAN DE ESTUDIO)
create table if not exists public.levels (
  level_number int primary key,
  book_name text not null,
  units_range text not null,
  cefr_level text not null,
  passing_threshold int not null check (passing_threshold between 50 and 100),
  description text
);

-- Cursos / grupos
create table if not exists public.courses (
  id uuid primary key default gen_random_uuid(),
  level_number int not null references public.levels(level_number),
  program_group program_group not null default 'english_for_teens_and_adults',
  schedule_time text not null,
  teacher_id uuid not null references public.profiles(id),
  academic_period text not null default '2026-1',
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);

-- Estudiantes
create table if not exists public.students (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id) on delete cascade,
  row_number int not null,
  ci text,
  full_name text not null,
  created_at timestamptz not null default now(),
  unique (course_id, row_number)
);

-- Informes (cabecera del reporte L.pdf)
create table if not exists public.reports (
  id uuid primary key default gen_random_uuid(),
  course_id uuid not null references public.courses(id),
  teacher_id uuid not null references public.profiles(id),
  status report_status not null default 'draft',
  level_number int not null references public.levels(level_number),
  program_group program_group not null default 'english_for_teens_and_adults',
  schedule_time text not null,
  oral_test_date date,
  written_test_date date,
  general_observations text,
  submitted_at timestamptz,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

-- Calificaciones por estudiante (filas del reporte)
create table if not exists public.report_entries (
  id uuid primary key default gen_random_uuid(),
  report_id uuid not null references public.reports(id) on delete cascade,
  student_id uuid not null references public.students(id),
  attendance_01 boolean not null default false,
  attendance_02 boolean not null default false,
  attendance_03 boolean not null default false,
  attendance_04 boolean not null default false,
  attendance_05 boolean not null default false,
  attendance_06 boolean not null default false,
  attendance_07 boolean not null default false,
  attendance_08 boolean not null default false,
  attendance_09 boolean not null default false,
  attendance_10 boolean not null default false,
  attendance_11 boolean not null default false,
  attendance_12 boolean not null default false,
  class_perf_1 numeric(5,2),
  class_perf_2 numeric(5,2),
  class_perf_3 numeric(5,2),
  class_performance_score numeric(5,2) check (class_performance_score between 0 and 10),
  final_oral_grade numeric(5,2) check (final_oral_grade between 0 and 90),
  final_written_grade numeric(5,2) check (final_written_grade between 0 and 100),
  level_score_percent numeric(5,2),
  result_status student_result,
  observations text,
  unique (report_id, student_id)
);

-- Trigger: actualizar updated_at
create or replace function public.set_updated_at()
returns trigger as $$
begin
  new.updated_at = now();
  return new;
end;
$$ language plpgsql;

drop trigger if exists reports_updated_at on public.reports;
create trigger reports_updated_at
  before update on public.reports
  for each row execute function public.set_updated_at();

-- Trigger: calcular ORAL (suma Oral Test), level_score_percent y result_status
create or replace function public.calculate_entry_scores()
returns trigger as $$
declare
  v_threshold int;
begin
  if new.class_perf_1 is not null
     or new.class_perf_2 is not null
     or new.class_perf_3 is not null then
    new.final_oral_grade := coalesce(new.class_perf_1, 0)
                          + coalesce(new.class_perf_2, 0)
                          + coalesce(new.class_perf_3, 0);
  end if;

  if new.class_performance_score is not null
     and new.final_oral_grade is not null
     and new.final_written_grade is not null then
    new.level_score_percent := round(
      (
        (new.class_performance_score / 10.0 * 100) +
        (new.final_oral_grade / 90.0 * 100) +
        (new.final_written_grade / 100.0 * 100)
      ) / 3.0,
      2
    );
  end if;

  select l.passing_threshold into v_threshold
  from public.reports r
  join public.levels l on l.level_number = r.level_number
  where r.id = new.report_id;

  if new.level_score_percent is not null and v_threshold is not null then
    if new.level_score_percent >= v_threshold then
      new.result_status := 'aprobado';
    elsif new.level_score_percent >= (v_threshold - 10) then
      new.result_status := 'en_riesgo';
    else
      new.result_status := 'reprobado';
    end if;
  end if;

  return new;
end;
$$ language plpgsql;

drop trigger if exists report_entries_calc on public.report_entries;
create trigger report_entries_calc
  before insert or update on public.report_entries
  for each row execute function public.calculate_entry_scores();

-- Perfiles: se crean con npm run setup:users (no usar trigger en auth.users)

-- Datos de niveles (PLAN DE ESTUDIO)
insert into public.levels (level_number, book_name, units_range, cefr_level, passing_threshold, description) values
(1, 'INTERCHANGE INTRO', '1-2-3-4', 'A1', 65, 'BEGINNER'),
(2, 'INTERCHANGE INTRO', '5-6-7-8', 'A1', 70, 'BEGINNER'),
(3, 'INTERCHANGE INTRO', '9-10-11-12', 'A1', 70, 'BEGINNER'),
(4, 'INTERCHANGE INTRO', '13-14-15-16', 'A1', 70, 'BEGINNER'),
(5, 'INTERCHANGE 1', '1-3-5-7', 'A2', 70, 'ELEMENTARY'),
(6, 'INTERCHANGE 1', '9-10-11-12', 'A2', 70, 'ELEMENTARY'),
(7, 'INTERCHANGE 1', '13-14-15-16', 'A2', 70, 'ELEMENTARY'),
(8, 'INTERCHANGE 2', '1-2-3-4', 'B1', 70, 'INTERMEDIATE'),
(9, 'INTERCHANGE 2', '5-6-7-8', 'B1', 70, 'INTERMEDIATE'),
(10, 'INTERCHANGE 2', '9-10-11-12', 'B1', 70, 'INTERMEDIATE'),
(11, 'INTERCHANGE 2', '13-14-15-16', 'B1', 70, 'INTERMEDIATE'),
(12, 'INTERCHANGE 3', '1-2-3-4', 'B1', 70, 'INTERMEDIATE'),
(13, 'INTERCHANGE 3', '5-6-7-8', 'B1', 70, 'INTERMEDIATE'),
(14, 'INTERCHANGE 3', '9-10-11-12', 'B1', 70, 'INTERMEDIATE'),
(15, 'INTERCHANGE 3', '13-14-15-16', 'B1', 70, 'INTERMEDIATE'),
(16, 'PASSAGES 1', '1-2-3', 'B2', 70, 'UPPER INTERMEDIATE'),
(17, 'PASSAGES 1', '4-7-9', 'B2', 70, 'UPPER INTERMEDIATE'),
(18, 'PASSAGES 1', '10-11-12', 'B2', 70, 'UPPER INTERMEDIATE')
on conflict (level_number) do nothing;

-- RLS
alter table public.profiles enable row level security;
alter table public.levels enable row level security;
alter table public.courses enable row level security;
alter table public.students enable row level security;
alter table public.reports enable row level security;
alter table public.report_entries enable row level security;

-- Helper: rol del usuario actual
create or replace function public.current_user_role()
returns user_role as $$
  select role from public.profiles where id = auth.uid();
$$ language sql stable security definer;

-- PROFILES
create policy "profiles_select_own_or_director"
  on public.profiles for select
  using (id = auth.uid() or public.current_user_role() = 'director');

create policy "profiles_update_own"
  on public.profiles for update
  using (id = auth.uid());

-- LEVELS (lectura pública autenticada)
create policy "levels_select_authenticated"
  on public.levels for select
  to authenticated
  using (true);

-- COURSES
create policy "courses_select_teacher_or_director"
  on public.courses for select
  using (
    teacher_id = auth.uid()
    or public.current_user_role() = 'director'
  );

create policy "courses_insert_director"
  on public.courses for insert
  with check (public.current_user_role() = 'director');

create policy "courses_update_director"
  on public.courses for update
  using (public.current_user_role() = 'director');

-- STUDENTS
create policy "students_select_via_course"
  on public.students for select
  using (
    exists (
      select 1 from public.courses c
      where c.id = students.course_id
        and (c.teacher_id = auth.uid() or public.current_user_role() = 'director')
    )
  );

create policy "students_manage_director"
  on public.students for all
  using (public.current_user_role() = 'director')
  with check (public.current_user_role() = 'director');

-- REPORTS
create policy "reports_select_own_or_director"
  on public.reports for select
  using (
    teacher_id = auth.uid()
    or public.current_user_role() = 'director'
  );

create policy "reports_insert_teacher_draft"
  on public.reports for insert
  with check (
    teacher_id = auth.uid()
    and status = 'draft'
  );

create policy "reports_update_teacher_draft_only"
  on public.reports for update
  using (
    teacher_id = auth.uid()
    and status = 'draft'
  )
  with check (
    teacher_id = auth.uid()
    and status in ('draft', 'submitted')
  );

create policy "reports_update_director_any"
  on public.reports for update
  using (public.current_user_role() = 'director');

create policy "reports_delete_director"
  on public.reports for delete
  using (public.current_user_role() = 'director');

-- REPORT ENTRIES
create policy "entries_select_via_report"
  on public.report_entries for select
  using (
    exists (
      select 1 from public.reports r
      where r.id = report_entries.report_id
        and (r.teacher_id = auth.uid() or public.current_user_role() = 'director')
    )
  );

create policy "entries_insert_teacher_draft_report"
  on public.report_entries for insert
  with check (
    exists (
      select 1 from public.reports r
      where r.id = report_entries.report_id
        and r.teacher_id = auth.uid()
        and r.status = 'draft'
    )
  );

create policy "entries_update_teacher_draft_report"
  on public.report_entries for update
  using (
    exists (
      select 1 from public.reports r
      where r.id = report_entries.report_id
        and r.teacher_id = auth.uid()
        and r.status = 'draft'
    )
  )
  with check (
    exists (
      select 1 from public.reports r
      where r.id = report_entries.report_id
        and r.teacher_id = auth.uid()
        and r.status = 'draft'
    )
  );

create policy "entries_insert_director"
  on public.report_entries for insert
  with check (public.current_user_role() = 'director');

create policy "entries_update_director"
  on public.report_entries for update
  using (public.current_user_role() = 'director')
  with check (public.current_user_role() = 'director');

create policy "entries_delete_director"
  on public.report_entries for delete
  using (public.current_user_role() = 'director');

-- Permisos para service_role, anon y authenticated
GRANT USAGE ON SCHEMA public TO postgres, anon, authenticated, service_role;
GRANT ALL ON ALL TABLES IN SCHEMA public TO postgres, service_role;
GRANT SELECT ON ALL TABLES IN SCHEMA public TO anon, authenticated;
GRANT INSERT, UPDATE, DELETE ON ALL TABLES IN SCHEMA public TO authenticated;
GRANT ALL ON ALL SEQUENCES IN SCHEMA public TO postgres, service_role;
GRANT USAGE ON ALL SEQUENCES IN SCHEMA public TO authenticated;
