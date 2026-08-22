-- Adjuntos escaneados / manuscritos de informes
alter table public.reports
  add column if not exists scan_storage_path text,
  add column if not exists scan_original_name text,
  add column if not exists scan_uploaded_at timestamptz,
  add column if not exists scan_uploaded_by uuid references public.profiles(id);

-- Bucket de archivos (solo PDF)
insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values (
  'report-scans',
  'report-scans',
  false,
  10485760,
  array['application/pdf']
)
on conflict (id) do update set
  file_size_limit = excluded.file_size_limit,
  allowed_mime_types = excluded.allowed_mime_types;

-- Lectura: profesor del informe o director
drop policy if exists "report_scans_select" on storage.objects;
create policy "report_scans_select"
  on storage.objects for select
  to authenticated
  using (
    bucket_id = 'report-scans'
    and (storage.foldername(name))[1] = 'reports'
    and exists (
      select 1 from public.reports r
      where r.id::text = (storage.foldername(name))[2]
        and (r.teacher_id = auth.uid() or public.current_user_role() = 'director')
    )
  );

-- Subida: borrador del profesor o cualquier informe del director
drop policy if exists "report_scans_insert" on storage.objects;
create policy "report_scans_insert"
  on storage.objects for insert
  to authenticated
  with check (
    bucket_id = 'report-scans'
    and (storage.foldername(name))[1] = 'reports'
    and exists (
      select 1 from public.reports r
      where r.id::text = (storage.foldername(name))[2]
        and (
          (r.teacher_id = auth.uid() and r.status = 'draft')
          or public.current_user_role() = 'director'
        )
    )
  );

-- Reemplazo / eliminación del archivo
drop policy if exists "report_scans_update" on storage.objects;
create policy "report_scans_update"
  on storage.objects for update
  to authenticated
  using (
    bucket_id = 'report-scans'
    and (storage.foldername(name))[1] = 'reports'
    and exists (
      select 1 from public.reports r
      where r.id::text = (storage.foldername(name))[2]
        and (
          (r.teacher_id = auth.uid() and r.status = 'draft')
          or public.current_user_role() = 'director'
        )
    )
  );

drop policy if exists "report_scans_delete" on storage.objects;
create policy "report_scans_delete"
  on storage.objects for delete
  to authenticated
  using (
    bucket_id = 'report-scans'
    and (storage.foldername(name))[1] = 'reports'
    and exists (
      select 1 from public.reports r
      where r.id::text = (storage.foldername(name))[2]
        and (
          (r.teacher_id = auth.uid() and r.status = 'draft')
          or public.current_user_role() = 'director'
        )
    )
  );
