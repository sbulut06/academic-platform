begin;
create table public.ac_opportunities (
 id text primary key check (length(id) between 1 and 150),
 title text not null, title_fi text, category text not null check(category in ('conference','funding','career','mobility','school','network')),
 organizer text not null, country text not null, city text, mode text check(mode in ('in_person','online','hybrid','unknown')) default 'unknown',
 summary text not null, summary_fi text, source_url text not null check(source_url like 'https://%'), deadline date, starts_on date, ends_on date,
 source_checked_at timestamptz not null, review_status text not null default 'pending' check(review_status in ('pending','published','withdrawn')), tags text[] not null default '{}', created_at timestamptz not null default now(), check(ends_on is null or starts_on is null or ends_on>=starts_on)
);
create table public.ac_profiles (
 user_id uuid primary key references auth.users(id) on delete cascade, field text check(length(field)<=200), career_stage text check(career_stage in ('master','doctoral','postdoc','faculty','other')), preferred_country text check(length(preferred_country)<=100), language text not null default 'en' check(language in ('en','fi')), updated_at timestamptz not null default now()
);
create table public.ac_saved (
 user_id uuid not null references auth.users(id) on delete cascade, opportunity_id text not null references public.ac_opportunities(id) on delete cascade, status text not null default 'saved' check(status in ('saved','applied','accepted','declined')), created_at timestamptz not null default now(), primary key(user_id,opportunity_id)
);
alter table public.ac_opportunities enable row level security;
alter table public.ac_profiles enable row level security;
alter table public.ac_saved enable row level security;
revoke all on public.ac_opportunities,public.ac_profiles,public.ac_saved from public,anon,authenticated;
grant select on public.ac_opportunities to anon,authenticated;
grant select,insert,update,delete on public.ac_profiles,public.ac_saved to authenticated;
create policy ac_public_read on public.ac_opportunities for select to anon,authenticated using (review_status='published' and (deadline is null or deadline >= current_date) and (ends_on is null or ends_on >= current_date));
create policy ac_own_profile on public.ac_profiles for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create policy ac_own_saved on public.ac_saved for all to authenticated using ((select auth.uid())=user_id) with check ((select auth.uid())=user_id);
create index ac_opportunities_listing_idx on public.ac_opportunities(review_status,category,deadline);
create index ac_saved_opportunity_idx on public.ac_saved(opportunity_id);
commit;