-- Run once in a NEW project after replacing the placeholder with the Auth user UUID.
begin;
create table public.entries (
 owner uuid not null references auth.users(id),
 id text primary key,
 rev bigint not null check (rev>0),
 body jsonb not null check(jsonb_typeof(body)='object')
);
alter table public.entries enable row level security;
revoke all on public.entries from public, anon, authenticated;
grant select, insert, update on public.entries to authenticated;
create policy owner_only on public.entries for all to authenticated
 using (owner = (select auth.uid()) and owner = 'OWNER_UUID'::uuid)
 with check (owner = (select auth.uid()) and owner = 'OWNER_UUID'::uuid);
insert into storage.buckets(id,name,public,file_size_limit,allowed_mime_types)
 values('memories','memories',false,5242880,array['image/jpeg','image/png','image/webp']);
create policy photo_read on storage.objects for select to authenticated
 using(bucket_id='memories' and (select auth.uid())='OWNER_UUID'::uuid and split_part(name,'/',1)=(select auth.uid())::text);
create policy photo_add on storage.objects for insert to authenticated
 with check(bucket_id='memories' and (select auth.uid())='OWNER_UUID'::uuid and split_part(name,'/',1)=(select auth.uid())::text);
create function public.is_calendar_owner() returns boolean language sql stable security invoker set search_path='' as $$
 select auth.uid()='OWNER_UUID'::uuid
$$;
revoke execute on function public.is_calendar_owner() from public, anon;
grant execute on function public.is_calendar_owner() to authenticated;
commit;
