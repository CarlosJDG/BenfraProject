-- Retroalimentación del director al profesor (separada de observaciones del informe)
alter table public.reports
  add column if not exists director_feedback text,
  add column if not exists director_feedback_sent_at timestamptz,
  add column if not exists director_feedback_by uuid references public.profiles(id);
