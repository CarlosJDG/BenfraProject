-- Actualiza fórmula LEVEL % = promedio de CLASS, ORAL y WRITTEN
-- Ejecutar en Supabase → SQL Editor

CREATE OR REPLACE FUNCTION public.calculate_entry_scores()
RETURNS trigger AS $$
DECLARE
  v_threshold int;
BEGIN
  -- ORAL = suma de Oral Test 1 + 2 + 3 (máx 30 c/u → 90 total)
  IF new.class_perf_1 IS NOT NULL
     OR new.class_perf_2 IS NOT NULL
     OR new.class_perf_3 IS NOT NULL THEN
    new.final_oral_grade := coalesce(new.class_perf_1, 0)
                          + coalesce(new.class_perf_2, 0)
                          + coalesce(new.class_perf_3, 0);
  END IF;

  -- LEVEL % = promedio de porcentajes CLASS (10), ORAL (90), WRITTEN (100)
  IF new.class_performance_score IS NOT NULL
     AND new.final_oral_grade IS NOT NULL
     AND new.final_written_grade IS NOT NULL THEN
    new.level_score_percent := round(
      (
        (new.class_performance_score / 10.0 * 100) +
        (new.final_oral_grade / 90.0 * 100) +
        (new.final_written_grade / 100.0 * 100)
      ) / 3.0,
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

-- Validar Oral Test (máx 30 por casilla)
ALTER TABLE public.report_entries DROP CONSTRAINT IF EXISTS report_entries_class_perf_1_check;
ALTER TABLE public.report_entries DROP CONSTRAINT IF EXISTS report_entries_class_perf_2_check;
ALTER TABLE public.report_entries DROP CONSTRAINT IF EXISTS report_entries_class_perf_3_check;

ALTER TABLE public.report_entries
  ADD CONSTRAINT report_entries_class_perf_1_check
  CHECK (class_perf_1 IS NULL OR (class_perf_1 >= 0 AND class_perf_1 <= 30));

ALTER TABLE public.report_entries
  ADD CONSTRAINT report_entries_class_perf_2_check
  CHECK (class_perf_2 IS NULL OR (class_perf_2 >= 0 AND class_perf_2 <= 30));

ALTER TABLE public.report_entries
  ADD CONSTRAINT report_entries_class_perf_3_check
  CHECK (class_perf_3 IS NULL OR (class_perf_3 >= 0 AND class_perf_3 <= 30));
