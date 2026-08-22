/*
  Ejecutar en Supabase > SQL Editor si faltan columnas/tablas (013-015).
  Es seguro volver a ejecutar: usa IF NOT EXISTS.
  Copia TODO este archivo tal cual (sin lineas que empiecen con un solo guion).
*/

/* WhatsApp profesor + enlaces PDF compartidos (013) */
alter table public.profiles
  add column if not exists phone_whatsapp text;

alter table public.reports
  add column if not exists share_token text unique,
  add column if not exists share_token_expires timestamptz;

create index if not exists reports_share_token_idx on public.reports (share_token)
  where share_token is not null;

/* Retroalimentacion director (012) */
alter table public.reports
  add column if not exists director_feedback text,
  add column if not exists director_feedback_sent_at timestamptz,
  add column if not exists director_feedback_by uuid references public.profiles(id);

/* WhatsApp estudiantes (014) */
alter table public.students
  add column if not exists phone_whatsapp text;

/* Portal estudiante (015) */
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

/* Indice documento: cedula, pasaporte o ID extranjero (alfanumerico) */
drop index if exists public.students_ci_lookup_idx;
create index if not exists students_ci_lookup_idx
  on public.students (upper(regexp_replace(trim(ci), '[^0-9A-Za-z]', '', 'g')))
  where ci is not null;

alter table public.student_portal enable row level security;

drop policy if exists "student_portal_no_direct_access" on public.student_portal;
create policy "student_portal_no_direct_access"
  on public.student_portal for select
  to authenticated
  using (false);

/* Escaneos PDF (010) por si falta */
alter table public.reports
  add column if not exists scan_storage_path text,
  add column if not exists scan_original_name text,
  add column if not exists scan_uploaded_at timestamptz,
  add column if not exists scan_uploaded_by uuid references public.profiles(id);

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-scans',
  'report-scans',
  false,
  10485760,
  array['application/pdf']::text[]
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

notify pgrst, 'reload schema';
