create or replace function public.is_public_media(object_path text)
returns boolean
language plpgsql
stable
security invoker
set search_path = ''
as $function$
declare
  certificate text;
begin
  if exists (
    select 1
    from public.vehicle_images i
    join public.vehicles v on v.id = i.vehicle_id
    where i.storage_path = object_path
      and v.status in ('available', 'preparing', 'sold')
  ) then
    return true;
  end if;

  if exists (
    select 1 from public.sales_people s
    where s.line_qr_path = object_path and s.active
  ) then
    return true;
  end if;

  select v.certificate_storage_path into certificate
  from public.vehicles v
  where v.id::text = split_part(object_path, '/', 1)
    and v.status in ('available', 'preparing', 'sold');

  if certificate is null then
    return false;
  end if;
  if certificate = object_path then
    return true;
  end if;

  begin
    return exists (
      select 1 from jsonb_array_elements(certificate::jsonb) item
      where item->>'path' = object_path
    );
  exception when invalid_text_representation or invalid_parameter_value then
    return false;
  end;
end;
$function$;
