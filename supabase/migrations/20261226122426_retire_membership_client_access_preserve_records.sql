-- Account-free release: preserve every row and all service/admin grants.
-- Remove the legacy saved-record dependency before revoking client access.
SET LOCAL lock_timeout = '5s';
ALTER POLICY ac_public_read ON public.ac_opportunities TO anon, authenticated
  USING (review_status = 'published' AND (deadline IS NULL OR deadline >= CURRENT_DATE) AND (ends_on IS NULL OR ends_on >= CURRENT_DATE));
REVOKE ALL PRIVILEGES ON TABLE public.ac_profiles, public.ac_saved FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION public.ac_account_deletion(text,text), public.ac_admin_overview() FROM PUBLIC, anon, authenticated;
REVOKE EXECUTE ON FUNCTION ac_security.account_deletion(text,text), ac_security.ac_admin_overview() FROM PUBLIC, anon, authenticated;
REVOKE USAGE ON SCHEMA ac_security FROM PUBLIC, anon, authenticated;
-- Defense in depth: fail the migration if client grants remain or the public read grant is lost.
DO $guard$
DECLARE role_name text; t text; perm text;
BEGIN
  FOREACH role_name IN ARRAY ARRAY['anon','authenticated'] LOOP
    FOREACH t IN ARRAY ARRAY['public.ac_profiles','public.ac_saved'] LOOP
      FOREACH perm IN ARRAY ARRAY['SELECT','INSERT','UPDATE','DELETE','TRUNCATE','REFERENCES','TRIGGER'] LOOP
        IF has_table_privilege(role_name,t,perm) THEN RAISE EXCEPTION 'Legacy table grant remains'; END IF;
      END LOOP;
      IF has_any_column_privilege(role_name,t,'SELECT,INSERT,UPDATE,REFERENCES') THEN RAISE EXCEPTION 'Legacy column grant remains'; END IF;
    END LOOP;
    IF has_schema_privilege(role_name,'ac_security','USAGE') OR
       has_function_privilege(role_name,'public.ac_account_deletion(text,text)','EXECUTE') OR
       has_function_privilege(role_name,'public.ac_admin_overview()','EXECUTE') OR
       has_function_privilege(role_name,'ac_security.account_deletion(text,text)','EXECUTE') OR
       has_function_privilege(role_name,'ac_security.ac_admin_overview()','EXECUTE')
    THEN RAISE EXCEPTION 'Legacy RPC access remains'; END IF;
    IF NOT has_table_privilege(role_name,'public.ac_opportunities','SELECT') THEN RAISE EXCEPTION 'Catalogue read grant missing'; END IF;
  END LOOP;
END $guard$;
