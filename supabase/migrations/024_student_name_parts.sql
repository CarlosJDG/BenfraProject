-- 024: Nombre estructurado del estudiante (nombres + paterno + materno)
-- Ejecutar en Supabase → SQL Editor

alter table public.students
  add column if not exists first_names text,
  add column if not exists paternal_surname text,
  add column if not exists maternal_surname text;

alter table public.student_portal
  add column if not exists first_names text,
  add column if not exists paternal_surname text,
  add column if not exists maternal_surname text;
