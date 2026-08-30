-- Correcciones post-despliegue (Julio)
-- 1) LEVEL % = (CLASS + ORAL + WRITTEN) / 2
-- 2) Profesor puede borrar sus borradores
-- 3) Renumera alumnos 1..n por grupo

CREATE OR REPLACE FUNCTION public.calculate_entry_scores()
RETURNS trigger AS $$
DECLARE
  v_threshold int;
BEGIN
  IF new.class_perf_1 IS NOT NULL
     OR new.class_perf_2 IS NOT NULL
     OR new.class_perf_3 IS NOT NULL THEN
    new.final_oral_grade := coalesce(new.class_perf_1, 0)
                          + coalesce(new.class_perf_2, 0)
                          + coalesce(new.class_perf_3, 0);
  END IF;

  IF new.class_performance_score IS NOT NULL
     AND new.final_oral_grade IS NOT NULL
     AND new.final_written_grade IS NOT NULL THEN
    new.level_score_percent := round(
      (new.class_performance_score + new.final_oral_grade + new.final_written_grade) / 2.0,
      2
    );
  END IF;

  SELECT l.passing_threshold INTO v_threshold
  FROM public.reports r
  JOIN public.levels l ON l.level_number = r.level_number
  WHERE r.id = new.report_id;

  IF new.level_score_percent IS NOT NULL AND v_threshold IS NOT NULL THEN
    IF new.level_score_percent >= v_threshold THEN
      new.result_status := 'aprobado';
    ELSIF new.level_score_percent >= (v_threshold - 10) THEN
      new.result_status := 'en_riesgo';
    ELSE
      new.result_status := 'reprobado';
    END IF;
  END IF;

  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

DROP POLICY IF EXISTS "reports_delete_teacher_draft" ON public.reports;
CREATE POLICY "reports_delete_teacher_draft"
  ON public.reports FOR DELETE
  USING (teacher_id = auth.uid() AND status = 'draft');

-- Recalcular LEVEL % en informes existentes
UPDATE public.report_entries
SET class_performance_score = class_performance_score
WHERE class_performance_score IS NOT NULL
  AND final_oral_grade IS NOT NULL
  AND final_written_grade IS NOT NULL;

-- Renumera alumnos por grupo (fase 1: offset temporal)
UPDATE public.students s
SET row_number = sub.temp_rn
FROM (
  SELECT
    id,
    1000 + row_number() OVER (
      PARTITION BY course_id
      ORDER BY row_number, full_name, id
    ) AS temp_rn
  FROM public.students
) sub
WHERE s.id = sub.id;

UPDATE public.students s
SET row_number = sub.final_rn
FROM (
  SELECT
    id,
    row_number() OVER (
      PARTITION BY course_id
      ORDER BY row_number, full_name, id
    ) AS final_rn
  FROM public.students
) sub
WHERE s.id = sub.id;
