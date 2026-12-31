-- Apply once after schema.sql. Replace OWNER_UUID with the original owner's UUID.
begin;
-- Keep the original push service restricted to its original account.
do $migration$
declare
 original uuid := 'OWNER_UUID';
 digest text;
begin
 if not exists(select from auth.users where id=original)
 or exists(select from public.entries where owner<>original) then
   raise exception 'Check original owner';
 end if;
 if to_regprocedure('public.calendar_digest(text)') is not null then
   digest := pg_get_functiondef('public.calendar_digest(text)'::regprocedure);
   if array_length(string_to_array(digest,'from public.entries where'),1)<>3 then
     raise exception 'Review custom calendar_digest before migration';
   end if;
   execute replace(digest,'from public.entries where',
     format('from public.entries where owner=%L and',original));
 end if;
end $migration$;
alter table public.entries drop constraint entries_pkey, add primary key(owner,id);
alter policy owner_only on public.entries using(owner=(select auth.uid()))
 with check(owner=(select auth.uid()));
alter policy photo_read on storage.objects using
 (bucket_id='memories' and split_part(name,'/',1)=(select auth.uid())::text);
alter policy photo_add on storage.objects with check
 (bucket_id='memories' and split_part(name,'/',1)=(select auth.uid())::text);

create table public.event_shares (
 owner uuid not null,
 event_id text not null,
 recipient uuid not null references auth.users(id) on delete cascade,
 primary key(owner,event_id,recipient),
 foreign key(owner,event_id) references public.entries(owner,id) on delete cascade,
 check(owner<>recipient)
);
create index on public.event_shares(recipient);
alter table public.event_shares enable row level security;
revoke all on public.event_shares from public,anon,authenticated;
grant select,insert,delete on public.event_shares to authenticated;
create policy manage_shares on public.event_shares to authenticated
 using(owner=(select auth.uid()) or recipient=(select auth.uid()))
 with check(owner=(select auth.uid()) and exists(
  select from public.entries e where e.owner=event_shares.owner and e.id=event_id
  and e.body->>'kind'='event' and coalesce(e.body->>'deleted','false')='false'));

create function public.shared_events() returns table(
 sender uuid,event_id text,title text,event_date text,event_time text)
 language sql stable security definer set search_path='' as $$
 select s.owner,s.event_id,left(e.body->>'title',160),left(e.body->>'date',10),left(e.body->>'time',5)
 from public.event_shares s join public.entries e on e.owner=s.owner and e.id=s.event_id
 where s.recipient=auth.uid() and e.body->>'kind'='event'
 and coalesce(e.body->>'deleted','false')='false' order by 4,5
$$;
revoke all on function public.shared_events() from public,anon;
grant execute on function public.shared_events() to authenticated;
create function public.clear_event_shares() returns trigger
 language plpgsql security definer set search_path='' as $$
begin
 if new.body->>'kind' is distinct from 'event' or coalesce(new.body->>'deleted','false')<>'false' then
   delete from public.event_shares where owner=old.owner and event_id=old.id;
 end if;
 return new;
end $$;
revoke all on function public.clear_event_shares() from public,anon,authenticated;
create trigger clear_shares after update of body on public.entries
 for each row execute function public.clear_event_shares();
commit;
