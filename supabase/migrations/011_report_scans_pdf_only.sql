-- Restringir bucket a solo PDF (si ya ejecutaste 010 con imágenes)
update storage.buckets
set allowed_mime_types = array['application/pdf']
where id = 'report-scans';
