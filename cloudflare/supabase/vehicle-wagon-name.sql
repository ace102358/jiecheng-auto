-- Keep the catalog family intact in the editor and normalize the public model on save.
create or replace function public.normalize_vehicle_wagon()
returns trigger
language plpgsql
security invoker
set search_path = ''
as $$
begin
  if new.trim ~* '(^|[^a-z])wagon([^a-z]|$)|旅行車' then
    if new.model !~* '(^|[^a-z])wagon([^a-z]|$)|旅行車' then
      new.model := rtrim(new.model) || ' Wagon';
    end if;
  elsif tg_op = 'UPDATE' and new.model = old.model
    and old.trim ~* '(^|[^a-z])wagon([^a-z]|$)|旅行車'
    and new.trim is distinct from old.trim then
    new.model := regexp_replace(new.model, ' +Wagon$', '', 'i');
  end if;
  return new;
end;
$$;

revoke execute on function public.normalize_vehicle_wagon() from public, anon, authenticated;
create trigger vehicles_normalize_wagon
before insert or update of model, trim on public.vehicles
for each row execute function public.normalize_vehicle_wagon();

update public.vehicles set model = rtrim(model) || ' Wagon'
where trim ~* '(^|[^a-z])wagon([^a-z]|$)|旅行車'
  and model !~* '(^|[^a-z])wagon([^a-z]|$)|旅行車';
