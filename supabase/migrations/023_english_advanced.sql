-- 023: Programa Inglés Avanzado (4 niveles C1) + niveles 19–22
-- Ejecutar en Supabase → SQL Editor

ALTER TYPE public.program_group ADD VALUE IF NOT EXISTS 'english_advanced';

insert into public.levels (level_number, book_name, units_range, cefr_level, passing_threshold, description) values
(19, 'ADVANCED ENGLISH 1', '1-2-3-4', 'C1', 70, 'ADVANCED'),
(20, 'ADVANCED ENGLISH 2', '5-6-7-8', 'C1', 70, 'ADVANCED'),
(21, 'ADVANCED ENGLISH 3', '9-10-11-12', 'C1', 70, 'ADVANCED'),
(22, 'ADVANCED ENGLISH 4', '13-14-15-16', 'C1', 70, 'ADVANCED')
on conflict (level_number) do update set
  book_name = excluded.book_name,
  units_range = excluded.units_range,
  cefr_level = excluded.cefr_level,
  passing_threshold = excluded.passing_threshold,
  description = excluded.description;
