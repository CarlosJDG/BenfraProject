-- 021: Ajustes 30.08 — bloqueo portal estudiante
-- Nota: el guardado usa service role en la API del director (RLS bloquea upsert directo).
-- Solo ejecuta si aún no tienes portal_access_enabled de la migración 019.

alter table public.student_portal
  add column if not exists portal_access_enabled boolean not null default true;

comment on column public.student_portal.portal_access_enabled is
  'false = estudiante no puede entrar al portal (ej. no solvente)';
