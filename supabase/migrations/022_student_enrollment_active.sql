-- Estado de matrícula del estudiante (vigente / pausado)
alter table public.student_portal
  add column if not exists enrollment_active boolean not null default true;

comment on column public.student_portal.enrollment_active is
  'false = estudiante pausado (histórico); true = vigente y puede retomarse';

notify pgrst, 'reload schema';
