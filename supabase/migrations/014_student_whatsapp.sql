-- WhatsApp del estudiante / representante (para envío de resultados)
alter table public.students
  add column if not exists phone_whatsapp text;
