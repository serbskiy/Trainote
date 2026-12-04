-- Staged commercial access boundary. No checkout, billing provider or paid feature activation.
BEGIN;
CREATE TABLE trainote_internal.commercial_grants (
 owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE,
 features text[] NOT NULL CHECK (
  cardinality(features) BETWEEN 1 AND 3 AND
  array_position(features,NULL) IS NULL AND
  features <@ ARRAY['cloud_sync','multi_device','advanced_analytics']::text[] AND
  cardinality(features) = (CASE WHEN 'cloud_sync'=ANY(features) THEN 1 ELSE 0 END
    + CASE WHEN 'multi_device'=ANY(features) THEN 1 ELSE 0 END
    + CASE WHEN 'advanced_analytics'=ANY(features) THEN 1 ELSE 0 END)
 ),
 valid_until timestamptz NOT NULL CHECK (valid_until >= '2000-01-01'::timestamptz AND valid_until < '2100-01-01'::timestamptz)
);
REVOKE ALL ON trainote_internal.commercial_grants FROM PUBLIC, anon, authenticated, service_role;
-- Only authenticated identity can read its own current grant. No caller-supplied owner.
CREATE FUNCTION public.trainote_my_commercial_grant()
RETURNS jsonb LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT jsonb_build_object('owner',owner_id::text,'features',to_jsonb(features),
  'validUntil',floor(extract(epoch FROM valid_until)*1000)::bigint)
 FROM trainote_internal.commercial_grants
 WHERE owner_id=auth.uid() AND valid_until>now()
$$;
REVOKE ALL ON FUNCTION public.trainote_my_commercial_grant() FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.trainote_my_commercial_grant() TO authenticated;
-- Future authenticated server operations must enforce this at execution time.
-- This predicate does not itself grant access to any cloud data or endpoints.
CREATE FUNCTION public.trainote_has_commercial_feature(p_feature text)
RETURNS boolean LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT EXISTS(SELECT 1 FROM trainote_internal.commercial_grants
 WHERE owner_id=auth.uid() AND valid_until>now() AND p_feature=ANY(features))
$$;
REVOKE ALL ON FUNCTION public.trainote_has_commercial_feature(text) FROM PUBLIC, anon, authenticated, service_role;
GRANT EXECUTE ON FUNCTION public.trainote_has_commercial_feature(text) TO authenticated;
COMMIT;
