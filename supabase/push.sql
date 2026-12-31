-- Replace OWNER_UUID with the original account and DIGEST_HASH with the delivery token fingerprint.
begin;
create table if not exists public.calendar_devices (
 device uuid primary key,
 subscription jsonb not null check (jsonb_typeof(subscription)='object')
);
alter table public.calendar_devices enable row level security;
revoke all on public.calendar_devices from public,anon,authenticated;
grant select,insert,update,delete on public.calendar_devices to authenticated;
drop policy if exists calendar_devices_owner on public.calendar_devices;
create policy calendar_devices_owner on public.calendar_devices for all to authenticated
using ((select public.is_calendar_owner())) with check ((select public.is_calendar_owner()));
create or replace function public.calendar_digest(delivery_token text) returns jsonb
language plpgsql security definer set search_path='' as $$
declare
 today_th date := (now() at time zone 'Asia/Bangkok')::date;
 prefs jsonb;
 amount int;
begin
 if encode(sha256(convert_to(coalesce(delivery_token,''),'UTF8')),'hex') <> 'DIGEST_HASH' then
 raise insufficient_privilege;
 end if;
 select body into prefs from public.entries where owner='OWNER_UUID'::uuid and id='prefs';
 select count(*) into amount from public.entries where owner='OWNER_UUID'::uuid and
 body->>'date' between to_char(today_th,'YYYY-MM-DD') and to_char(today_th+7,'YYYY-MM-DD')
 and coalesce(body->>'deleted','false')='false' and coalesce(body->>'done','false')='false'
 and (body->>'kind' in ('countdown','holiday','memory','goal','internship') or body->>'remind' in ('true','on') or body->>'star' in ('true','on'));
 return jsonb_build_object('devices',(select jsonb_agg(subscription) from public.calendar_devices),
 'count',amount,'thai',coalesce(prefs->>'thai','on'),'islam',coalesce(prefs->>'islam','on'),'lang',coalesce(prefs->>'lang','th'));
end;$$;
revoke all on function public.calendar_digest(text) from public,authenticated;
grant execute on function public.calendar_digest(text) to anon;
commit;
