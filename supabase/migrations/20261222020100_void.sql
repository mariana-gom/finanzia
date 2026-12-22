alter table public.transactions add column voided_at timestamptz, add column voided_by uuid references auth.users;
create function public.void_transaction(movement uuid) returns void
language plpgsql security definer set search_path='' as $$
begin
 update public.transactions t set voided_at=now(), voided_by=auth.uid()
 where t.id=movement and t.voided_at is null and exists(
 select from public.household_members m where m.user_id=auth.uid() and m.household_id=t.household_id);
 if not found then raise exception 'unavailable'; end if;
end $$;
revoke execute on function public.void_transaction(uuid) from public,anon;
grant execute on function public.void_transaction(uuid) to authenticated;
