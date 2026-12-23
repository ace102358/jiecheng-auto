-- Additive analytics migration. No changes to existing inventory or accounts.
create table public.site_analytics_events (
  id uuid primary key default gen_random_uuid(),
  occurred_at timestamptz not null default now(),
  event_type text not null check (event_type in ('page_view','line_click','phone_click')),
  vehicle_id uuid,
  source text not null check (source in ('facebook','instagram','google','line','direct','other','facebook_paid','instagram_paid','google_paid','other_paid')),
  sales_slug text check (sales_slug is null or sales_slug ~ '^[a-z0-9][a-z0-9-]{0,39}$')
);
create index site_analytics_events_time_idx on public.site_analytics_events (occurred_at desc);
alter table public.site_analytics_events enable row level security;
revoke all on public.site_analytics_events from public, anon, authenticated;
grant insert (event_type, vehicle_id, source, sales_slug) on public.site_analytics_events to anon, authenticated;
grant select on public.site_analytics_events to authenticated;
create policy analytics_public_insert on public.site_analytics_events for insert to anon, authenticated
with check (
  (vehicle_id is null or exists (select 1 from public.vehicles v where v.id = vehicle_id and v.status in ('available','sold')))
  and (sales_slug is null or exists (select 1 from public.sales_people s where s.slug = sales_slug and s.active))
);
create policy analytics_admin_read on public.site_analytics_events for select to authenticated
using ((select private.is_admin()));

create function public.site_analytics_report(p_days integer default 30)
returns jsonb language sql stable security invoker set search_path = ''
as $$
with e as (
  select * from public.site_analytics_events
  where occurred_at >= ((date_trunc('day', now() at time zone 'Asia/Taipei') - (greatest(1,least(coalesce(p_days,30),90))-1)*interval '1 day') at time zone 'Asia/Taipei')
), totals as (
  select count(*) filter(where event_type='page_view') as views,
         count(*) filter(where event_type='line_click') as line_clicks,
         count(*) filter(where event_type='phone_click') as phone_clicks
  from e
), sources as (
  select source, count(*) filter(where event_type='page_view') as views, count(*) filter(where event_type='line_click') as line_clicks, count(*) filter(where event_type='phone_click') as phone_clicks
  from e group by source order by views desc, source
), cars as (
  select e.vehicle_id, coalesce(concat_ws(' ',v.year,v.brand,v.model,v.trim),'') as label,
  count(*) filter(where event_type='page_view') as views, count(*) filter(where event_type='line_click') as line_clicks, count(*) filter(where event_type='phone_click') as phone_clicks
  from e left join public.vehicles v on v.id=e.vehicle_id where e.vehicle_id is not null group by e.vehicle_id,v.year,v.brand,v.model,v.trim order by views desc, e.vehicle_id
), sales as (
  select e.sales_slug, coalesce(s.contact_name,e.sales_slug,'未指定業務') as label,
  count(*) filter(where event_type='page_view') as views, count(*) filter(where event_type='line_click') as line_clicks, count(*) filter(where event_type='phone_click') as phone_clicks
  from e left join public.sales_people s on s.slug=e.sales_slug group by e.sales_slug,s.contact_name order by views desc, e.sales_slug
)
select jsonb_build_object('totals',(select to_jsonb(totals) from totals),
'sources',coalesce((select jsonb_agg(to_jsonb(sources) order by views desc, source) from sources),'[]'::jsonb),
'cars',coalesce((select jsonb_agg(to_jsonb(cars) order by views desc, vehicle_id) from cars),'[]'::jsonb),
'sales',coalesce((select jsonb_agg(to_jsonb(sales) order by views desc, sales_slug) from sales),'[]'::jsonb))
where (select private.is_admin());
$$;
revoke execute on function public.site_analytics_report(integer) from public, anon, authenticated;
grant execute on function public.site_analytics_report(integer) to authenticated;
