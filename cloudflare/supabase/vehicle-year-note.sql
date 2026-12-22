alter table public.vehicles
  add column if not exists year_note text,
  add column if not exists is_mild_hybrid boolean not null default false;
