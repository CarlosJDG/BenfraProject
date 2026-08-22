-- Corrige: "new row violates row-level security policy for table report_entries"
-- Ejecutar en Supabase → SQL Editor

-- Director: insertar y actualizar entradas (upsert al editar informes enviados)
DROP POLICY IF EXISTS "entries_insert_director" ON public.report_entries;
CREATE POLICY "entries_insert_director"
  ON public.report_entries FOR INSERT
  WITH CHECK (public.current_user_role() = 'director');

DROP POLICY IF EXISTS "entries_update_director" ON public.report_entries;
CREATE POLICY "entries_update_director"
  ON public.report_entries FOR UPDATE
  USING (public.current_user_role() = 'director')
  WITH CHECK (public.current_user_role() = 'director');

-- Profesor: WITH CHECK en update (requerido por upsert)
DROP POLICY IF EXISTS "entries_update_teacher_draft_report" ON public.report_entries;
CREATE POLICY "entries_update_teacher_draft_report"
  ON public.report_entries FOR UPDATE
  USING (
    EXISTS (
      SELECT 1 FROM public.reports r
      WHERE r.id = report_entries.report_id
        AND r.teacher_id = auth.uid()
        AND r.status = 'draft'
    )
  )
  WITH CHECK (
    EXISTS (
      SELECT 1 FROM public.reports r
      WHERE r.id = report_entries.report_id
        AND r.teacher_id = auth.uid()
        AND r.status = 'draft'
    )
  );

-- Profesor: simplificar políticas de reports (sin depender de current_user_role)
DROP POLICY IF EXISTS "reports_insert_teacher_draft" ON public.reports;
CREATE POLICY "reports_insert_teacher_draft"
  ON public.reports FOR INSERT
  WITH CHECK (teacher_id = auth.uid() AND status = 'draft');

DROP POLICY IF EXISTS "reports_update_teacher_draft_only" ON public.reports;
CREATE POLICY "reports_update_teacher_draft_only"
  ON public.reports FOR UPDATE
  USING (teacher_id = auth.uid() AND status = 'draft')
  WITH CHECK (teacher_id = auth.uid() AND status IN ('draft', 'submitted'));
