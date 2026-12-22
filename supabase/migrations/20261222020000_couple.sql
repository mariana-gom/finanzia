create schema if not exists private;
create table public.households (
 id uuid primary key default gen_random_uuid(),
 first_name text not null check (length(trim(first_name)) between 1 and 40),
 second_name text not null check (length(trim(second_name)) between 1 and 40),
 check(lower(trim(first_name)) <> lower(trim(second_name)))
);
create table public.household_members (
 user_id uuid primary key references auth.users,
 household_id uuid not null references public.households,
 slot smallint not null check(slot in (1,2)),
 unique(household_id,slot)
);
create table private.invites (
 household_id uuid primary key references public.households,
 code uuid unique not null default gen_random_uuid(),
 expires_at timestamptz not null default now()+interval '24 hours'
);
create table public.accounts (
 id uuid primary key default gen_random_uuid(),
 household_id uuid not null references public.households,
 person smallint not null check(person in (1,2)),
 name text not null check(length(trim(name)) between 1 and 50),
 opening bigint not null check(opening between 0 and 999999999999),
 opened date not null default (now() at time zone 'America/Bogota')::date,
 unique(household_id,id), unique(household_id,person,name)
);
create table public.transactions (
 id uuid primary key,
 household_id uuid not null references public.households,
 author uuid not null default auth.uid() references auth.users,
 account_id uuid not null,
 destination uuid,
 kind text not null check(kind in ('income','expense','transfer','settlement')),
 shared boolean not null default false,
 amount bigint not null check(amount between 1 and 999999999999),
 description text not null check(length(trim(description)) between 1 and 120),
 category text not null check(length(trim(category)) between 1 and 40),
 day date not null,
 created_at timestamptz not null default now(),
 foreign key(household_id,account_id) references public.accounts(household_id,id),
 foreign key(household_id,destination) references public.accounts(household_id,id),
 check ((kind in ('transfer','settlement')) = (destination is not null)),
 check (destination <> account_id),
 check (not shared or kind='expense')
);
create index movements_by_day on public.transactions(household_id,day desc,created_at desc,id);
alter table public.households enable row level security;
alter table public.household_members enable row level security;
alter table public.accounts enable row level security;
alter table public.transactions enable row level security;
alter table private.invites enable row level security;
revoke all on public.households, public.household_members, public.accounts, public.transactions from public,anon,authenticated;
grant select on public.households,public.household_members,public.accounts,public.transactions to authenticated;
grant insert(household_id,person,name,opening,opened) on public.accounts to authenticated;
grant insert(id,household_id,account_id,destination,kind,shared,amount,description,category,day) on public.transactions to authenticated;

create policy own_membership on public.household_members for select to authenticated using (user_id=(select auth.uid()));
create policy pair_read on public.households for select to authenticated using (id in (select household_id from public.household_members));
create policy account_read on public.accounts for select to authenticated using (household_id in (select household_id from public.household_members));
create policy account_add on public.accounts for insert to authenticated with check (
 household_id in (select household_id from public.household_members)
 and opened <= (now() at time zone 'America/Bogota')::date);
create policy movement_read on public.transactions for select to authenticated using (household_id in (select household_id from public.household_members));
create policy movement_add on public.transactions for insert to authenticated with check (
 household_id in (select household_id from public.household_members)
 and author=(select auth.uid()) and day <= (now() at time zone 'America/Bogota')::date
 and exists (select from public.accounts a where a.id=account_id and a.opened<=day
 and (destination is null or exists (select from public.accounts b where b.id=destination and b.opened<=day
 and ((a.person=b.person)=(kind='transfer')))))
);

create function public.create_pair(p_first text,p_second text) returns void
language plpgsql security definer set search_path='' as $$
declare h uuid;
begin
 insert into public.households(first_name,second_name) values(trim(p_first),trim(p_second)) returning id into h;
 insert into public.household_members values(auth.uid(),h,1);
end $$;

create function public.new_invite() returns uuid language plpgsql security definer set search_path='' as $$
declare h uuid; token uuid;
begin
 select household_id into strict h from public.household_members where user_id=auth.uid() and slot=1;
 perform from public.households where id=h for update;
 if exists(select from public.household_members where household_id=h and slot=2) then raise exception 'occupied'; end if;
 insert into private.invites(household_id) values(h) on conflict(household_id)
 do update set code=gen_random_uuid(),expires_at=now()+interval '24 hours' returning code into token;
 return token;
end $$;

create function public.join_pair(token uuid) returns void language plpgsql security definer set search_path='' as $$
declare h uuid;
begin
 delete from private.invites where code=token and expires_at>now() returning household_id into strict h;
 insert into public.household_members values(auth.uid(),h,2);
end $$;
revoke execute on function public.create_pair(text,text), public.new_invite(),public.join_pair(uuid) from public,anon;
grant execute on function public.create_pair(text,text), public.new_invite(),public.join_pair(uuid) to authenticated;
