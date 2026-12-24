-- Self-service deletion: use only the authenticated JWT subject, never a supplied user ID.
-- All writes, including removal of Auth sessions and records, are atomic.
create table if not exists ac_security.deletion_intents (
  user_id uuid primary key references auth.users(id) on delete cascade,
  requested_at timestamptz not null default clock_timestamp()
);
alter table ac_security.deletion_intents enable row level security;
revoke all on ac_security.deletion_intents from public, anon, authenticated;

create or replace function ac_security.account_deletion(action text, confirmation text)
returns text language plpgsql security definer set search_path = '' as $$
declare
  account_owner uuid := auth.uid();
  session_id uuid;
  started timestamptz;
  requested timestamptz;
begin
  if account_owner is null or auth.jwt()->>'role' is distinct from 'authenticated' then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  if coalesce(auth.jwt()->>'session_id','') !~ '^[0-9a-fA-F-]{36}$' then
    raise exception 'Authentication required' using errcode='42501';
  end if;
  session_id := (auth.jwt()->>'session_id')::uuid;
  select s.created_at into started from auth.sessions s
    where s.id=session_id and s.user_id=account_owner
      and (s.not_after is null or s.not_after>clock_timestamp());
  if started is null then raise exception 'Authentication required' using errcode='42501'; end if;
  -- Prevent a concurrent administrator assignment racing the final delete.
  if action='delete' then lock table ac_ingest.admin_users in share mode; end if;
  if exists(select 1 from ac_ingest.admin_users a where a.user_id=account_owner) then return 'protected'; end if;
  if action='begin' then
    insert into ac_security.deletion_intents(user_id,requested_at) values(account_owner,clock_timestamp())
      on conflict (user_id) do update set requested_at=excluded.requested_at;
    return 'reauth';
  end if;
  if action not in ('status','delete') or action is null then raise exception 'Invalid action' using errcode='22023'; end if;
  select i.requested_at into requested from ac_security.deletion_intents i where i.user_id=account_owner;
  if requested is null or started<=requested or started<clock_timestamp()-interval '5 minutes'
      or requested<clock_timestamp()-interval '15 minutes'
      or not exists(select 1 from jsonb_array_elements(coalesce(auth.jwt()->'amr','[]'::jsonb)) m
                    where m->>'method' in ('password','oauth')) then return 'reauth'; end if;
  if action='status' then return 'ready'; end if;
  if confirmation is distinct from 'DELETE' then return 'confirmation_required'; end if;
  -- The user owns no uploaded files in the current product. Fail safely if this changes.
  if exists(select 1 from storage.objects o where o.owner_id=account_owner::text) then return 'manual'; end if;
  -- Includes refresh tokens without a session_id (legacy tokens).
  delete from auth.refresh_tokens r where r.user_id=account_owner::text;
  delete from auth.users u where u.id=account_owner;
  if not found then raise exception 'Account unavailable' using errcode='42501'; end if;
  return 'deleted';
end;
$$;
revoke all on function ac_security.account_deletion(text,text) from public, anon, authenticated;
grant execute on function ac_security.account_deletion(text,text) to authenticated;
create or replace function public.ac_account_deletion(action text, confirmation text default null)
returns text language sql security invoker set search_path = '' as $$
  select ac_security.account_deletion(action,confirmation)
$$;
revoke all on function public.ac_account_deletion(text,text) from public, anon, authenticated;
grant execute on function public.ac_account_deletion(text,text) to authenticated;
