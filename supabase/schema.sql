-- Meterline leads table (run once in Supabase SQL editor)
create table if not exists public.leads (
  id bigint generated always as identity primary key,
  email text not null,
  company text,
  role text,
  spend_band text,
  monthly_saving numeric,
  created_at timestamptz not null default now()
);
alter table public.leads enable row level security;
-- No public policies: only the server-side service-role key can read/write.
