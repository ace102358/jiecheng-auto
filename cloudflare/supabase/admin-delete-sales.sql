grant delete on table public.sales_people to authenticated;
create policy admin_delete_sales on public.sales_people
  for delete to authenticated
  using ((select private.is_admin()));
