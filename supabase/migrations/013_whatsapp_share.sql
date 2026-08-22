-- WhatsApp del profesor (solo dígitos, con código de país, ej. 584241234567)
alter table public.profiles
  add column if not exists phone_whatsapp text;

-- Enlace temporal para compartir PDF del informe por WhatsApp
alter table public.reports
  add column if not exists share_token text unique,
  add column if not exists share_token_expires timestamptz;

create index if not exists reports_share_token_idx on public.reports (share_token)
  where share_token is not null;
