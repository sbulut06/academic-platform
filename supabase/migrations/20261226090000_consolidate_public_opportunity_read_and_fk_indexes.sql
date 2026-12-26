-- Consolidate equivalent published-opportunity SELECT rules while preserving saved-history access.
-- This migration is intentionally staged in Git only; do not apply to production until the release gate is approved.

begin;

drop policy if exists ac_saved_published_history on public.ac_opportunities;

drop policy if exists ac_public_read on public.ac_opportunities;
create policy ac_public_read
on public.ac_opportunities
for select
to anon, authenticated
using (
  review_status = 'published'
  and (
    (
      (deadline is null or deadline >= current_date)
      and (ends_on is null or ends_on >= current_date)
    )
    or (
      auth.uid() is not null
      and exists (
        select 1
        from public.ac_saved as saved
        where saved.opportunity_id = ac_opportunities.id
          and saved.user_id = (select auth.uid())
      )
    )
  )
);

-- Cover the two FK lookup paths flagged by the Supabase performance advisor.
create index if not exists candidates_public_id_idx
  on ac_ingest.candidates (public_id)
  where public_id is not null;

create index if not exists runs_source_idx
  on ac_ingest.runs (source);

commit;
