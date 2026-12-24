-- Run with a database administrator in a transaction. No real account IDs are used.
do $test$
declare a uuid:=gen_random_uuid(); b uuid:=gen_random_uuid(); c uuid:=gen_random_uuid();
  sa uuid:=gen_random_uuid(); sb uuid:=gen_random_uuid(); sc uuid:=gen_random_uuid(); fresh uuid:=gen_random_uuid();
  listing text; result text;
begin
  insert into auth.users(id,email,aud,role,created_at,updated_at)
  values(a,a||'@example.invalid','authenticated','authenticated',now(),now()),
        (b,b||'@example.invalid','authenticated','authenticated',now(),now()),
        (c,c||'@example.invalid','authenticated','authenticated',now(),now());
  insert into auth.sessions(id,user_id,created_at,updated_at)
   values(sa,a,now()-interval '10 minutes',now()),(sb,b,now(),now()),(sc,c,now(),now());
  insert into public.ac_profiles(user_id,field) values(a,'synthetic A'),(b,'synthetic B');
  select id into listing from public.ac_opportunities limit 1;
  if listing is null then raise exception 'Fixture requires one opportunity'; end if;
  insert into public.ac_saved(user_id,opportunity_id,status) values(a,listing,'applied'),(b,listing,'saved');
  insert into ac_ingest.admin_users(user_id) values(c);
  if has_function_privilege('anon','public.ac_account_deletion(text,text)','execute') then raise exception 'anon grant'; end if;
  if has_table_privilege('authenticated','ac_security.deletion_intents','select') then raise exception 'intent exposed'; end if;
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','session_id',sa,'amr',jsonb_build_array(jsonb_build_object('method','password')))::text,true);
  execute 'set local role authenticated';
  if public.ac_account_deletion('delete','DELETE') <> 'reauth' then raise exception 'delete without intent'; end if;
  if public.ac_account_deletion('begin',null) <> 'reauth' then raise exception 'begin'; end if;
  if public.ac_account_deletion('delete','DELETE') <> 'reauth' then raise exception 'old session accepted'; end if;
  execute 'reset role';
  insert into auth.sessions(id,user_id,created_at,updated_at) values(fresh,a,clock_timestamp()+interval '1 millisecond',clock_timestamp());
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','session_id',sb,'amr',jsonb_build_array(jsonb_build_object('method','password')))::text,true);
  execute 'set local role authenticated';
  begin
    perform public.ac_account_deletion('delete','DELETE'); raise exception 'cross-account session accepted';
  exception when insufficient_privilege then null; end;
  execute 'reset role';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',c,'role','authenticated','session_id',sc,'amr',jsonb_build_array(jsonb_build_object('method','password')))::text,true);
  execute 'set local role authenticated';
  if public.ac_account_deletion('begin',null) <> 'protected' then raise exception 'admin unprotected'; end if;
  if public.ac_account_deletion('delete','DELETE') <> 'protected' then raise exception 'admin deletion permitted'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','session_id',fresh,'amr',jsonb_build_array(jsonb_build_object('method','otp')))::text,true);
  execute 'set local role authenticated';
  if public.ac_account_deletion('delete','DELETE') <> 'reauth' then raise exception 'recovery session accepted'; end if;
  execute 'reset role';
  perform set_config('request.jwt.claims',jsonb_build_object('sub',a,'role','authenticated','session_id',fresh,'amr',jsonb_build_array(jsonb_build_object('method','password')))::text,true);
  execute 'set local role authenticated';
  if public.ac_account_deletion('status',null) <> 'ready' then raise exception 'new session not accepted'; end if;
  if public.ac_account_deletion('delete','delete') <> 'confirmation_required' then raise exception 'confirmation bypass'; end if;
  if public.ac_account_deletion('delete','DELETE') <> 'deleted' then raise exception 'deletion failed'; end if;
  if exists(select 1 from public.ac_profiles where user_id=a) or exists(select 1 from public.ac_saved where user_id=a) then raise exception 'stale JWT data access'; end if;
  begin
    perform public.ac_account_deletion('delete','DELETE'); raise exception 'deleted session accepted';
  exception when insufficient_privilege then null; end;
  execute 'reset role';
  if exists(select 1 from auth.users where id=a) or exists(select 1 from auth.sessions where user_id=a)
    or exists(select 1 from public.ac_profiles where user_id=a) or exists(select 1 from public.ac_saved where user_id=a)
    or exists(select 1 from ac_security.deletion_intents where user_id=a) then raise exception 'cascade incomplete'; end if;
  if not exists(select 1 from auth.users where id=b) or not exists(select 1 from auth.users where id=c)
    or not exists(select 1 from public.ac_saved where user_id=b) or not exists(select 1 from public.ac_profiles where user_id=b) then raise exception 'other data deleted'; end if;
end
$test$;
