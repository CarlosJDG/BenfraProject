-- Añade grupos de programa (Kids, Junior, Teens, Teens and Adults)
-- Ejecutar en Supabase → SQL Editor

DO $$ BEGIN
  CREATE TYPE public.program_group AS ENUM (
    'english_for_kids',
    'english_junior',
    'english_for_teens',
    'english_for_teens_and_adults'
  );
EXCEPTION
  WHEN duplicate_object THEN NULL;
END $$;

ALTER TABLE public.courses
  ADD COLUMN IF NOT EXISTS program_group public.program_group
  NOT NULL DEFAULT 'english_for_teens_and_adults';

ALTER TABLE public.reports
  ADD COLUMN IF NOT EXISTS program_group public.program_group
  NOT NULL DEFAULT 'english_for_teens_and_adults';

-- Sincronizar informes existentes con su curso
UPDATE public.reports r
SET program_group = c.program_group
FROM public.courses c
WHERE r.course_id = c.id;
