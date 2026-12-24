alter table public.vehicles
  add column if not exists has_five_warranties boolean not null default false,
  add column if not exists has_five_guarantees boolean not null default false;
