-- 019: Bloqueo portal estudiante + mejoras operativas
-- Ejecutar en Supabase → SQL Editor

alter table public.student_portal
  add column if not exists portal_access_enabled boolean not null default true;

comment on column public.student_portal.portal_access_enabled is
  'false = estudiante no puede entrar al portal (ej. no solvente)';
