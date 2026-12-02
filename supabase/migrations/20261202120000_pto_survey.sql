-- Анкета клиента ПТО: ответы + файлы.
-- Всё пишет только сервер (функции Vercel с service_role), поэтому для anon/authenticated доступа нет.

create table if not exists public.pto_survey (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  completed_at timestamptz,
  company text,
  contact_name text,
  contact_phone text,
  answers jsonb not null default '{}'::jsonb,
  files jsonb not null default '[]'::jsonb
);

alter table public.pto_survey enable row level security;
-- политик нет намеренно: anon и authenticated не могут ни читать, ни писать

insert into storage.buckets (id, name, public, file_size_limit)
values ('pto-survey', 'pto-survey', false, 52428800)
on conflict (id) do nothing;
-- политик на storage.objects для этого бакета нет: загрузка только по подписанным ссылкам от сервера
