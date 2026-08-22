create table if not exists public.conversational_sessions (
  id uuid primary key default gen_random_uuid(),
  course_id uuid references public.courses(id) on delete cascade,
  session_date date not null,
  topic text not null,
  dynamic text,
  class_number int,
  created_at timestamptz not null default now()
);

create index if not exists conversational_sessions_course_idx
  on public.conversational_sessions (course_id, session_date desc);

create table if not exists public.conversational_performance (
  id uuid primary key default gen_random_uuid(),
  session_id uuid not null references public.conversational_sessions(id) on delete cascade,
  student_id uuid not null references public.students(id) on delete cascade,
  fluency smallint check (fluency between 1 and 5),
  accuracy smallint check (accuracy between 1 and 5),
  self_confidence smallint check (self_confidence between 1 and 5),
  grammar numeric(3, 1) check (grammar >= 0 and grammar <= 5),
  pronunciation numeric(3, 1) check (pronunciation >= 0 and pronunciation <= 5),
  created_at timestamptz not null default now(),
  unique (session_id, student_id)
);

create index if not exists conversational_performance_student_idx
  on public.conversational_performance (student_id);

alter table public.conversational_sessions enable row level security;
alter table public.conversational_performance enable row level security;

drop policy if exists "conversational_sessions_no_direct" on public.conversational_sessions;
create policy "conversational_sessions_no_direct"
  on public.conversational_sessions for select to authenticated using (false);

drop policy if exists "conversational_performance_no_direct" on public.conversational_performance;
create policy "conversational_performance_no_direct"
  on public.conversational_performance for select to authenticated using (false);

notify pgrst, 'reload schema';
