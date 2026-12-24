begin;

alter table public.vehicles
  drop constraint vehicles_status_check,
  add constraint vehicles_status_check
    check (status in ('available', 'preparing', 'sold', 'hidden'));

alter policy "Public can view available and sold vehicles" on public.vehicles
  using (status in ('available', 'preparing', 'sold'));

alter policy "Public can view images for public vehicles" on public.vehicle_images
  using (exists (
    select 1 from public.vehicles v
    where v.id = vehicle_images.vehicle_id
      and v.status in ('available', 'preparing', 'sold')
  ));

alter policy analytics_public_insert on public.site_analytics_events
  with check (
    (vehicle_id is null or exists (
      select 1 from public.vehicles v
      where v.id = site_analytics_events.vehicle_id
        and v.status in ('available', 'preparing', 'sold')
    ))
    and (sales_slug is null or exists (
      select 1 from public.sales_people s
      where s.slug = site_analytics_events.sales_slug and s.active
    ))
  );

commit;
