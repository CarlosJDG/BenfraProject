-- Portal del estudiante (acceso con cédula + PIN personal)
create table if not exists public.student_portal (
  ci_normalized text primary key,
  full_name text not null,
  pin_hash text,
  phone_whatsapp text,
  email text,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists student_portal_updated_at on public.student_portal;
create trigger student_portal_updated_at
  before update on public.student_portal
  for each row execute function public.set_updated_at();

create index if not exists students_ci_lookup_idx
  on public.students (lower(regexp_replace(trim(ci), '[^0-9]', '', 'g')))
  where ci is not null;

alter table public.student_portal enable row level security;

create policy "student_portal_no_direct_access"
  on public.student_portal for select
  to authenticated
  using (false);
