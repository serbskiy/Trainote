BEGIN;
INSERT INTO auth.users(id) VALUES ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002'),('10000000-0000-4000-8000-000000000003');
INSERT INTO trainote_internal.commercial_grants VALUES
 ('10000000-0000-4000-8000-000000000001',ARRAY['cloud_sync','multi_device'],now()+interval '1 day'),
 ('10000000-0000-4000-8000-000000000002',ARRAY['advanced_analytics'],now()-interval '1 day');
DO $$ BEGIN
 BEGIN
 INSERT INTO trainote_internal.commercial_grants VALUES ('10000000-0000-4000-8000-000000000003',ARRAY['cloud_sync','cloud_sync'],now()+interval '1 day');
 RAISE EXCEPTION 'duplicate features accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
 BEGIN
 INSERT INTO trainote_internal.commercial_grants VALUES ('10000000-0000-4000-8000-000000000003',ARRAY['unknown'],now()+interval '1 day');
 RAISE EXCEPTION 'unknown feature accepted';
 EXCEPTION WHEN check_violation THEN NULL; END;
END $$;
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$ DECLARE g jsonb; BEGIN
 g:=public.trainote_my_commercial_grant();
 IF g IS NULL OR g->>'owner'<>'10000000-0000-4000-8000-000000000001' OR jsonb_array_length(g->'features')<>2 THEN RAISE EXCEPTION 'own grant missing'; END IF;
 IF NOT public.trainote_has_commercial_feature('cloud_sync') OR NOT public.trainote_has_commercial_feature('multi_device') OR public.trainote_has_commercial_feature('advanced_analytics') OR public.trainote_has_commercial_feature('unknown') THEN RAISE EXCEPTION 'feature boundary failed'; END IF;
 BEGIN
 UPDATE trainote_internal.commercial_grants SET valid_until=now()+interval '1 year';
 RAISE EXCEPTION 'self renewal allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
 PERFORM 1 FROM trainote_internal.commercial_grants;
 RAISE EXCEPTION 'direct grant read allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
 IF public.trainote_my_commercial_grant() IS NOT NULL OR public.trainote_has_commercial_feature('advanced_analytics') OR public.trainote_has_commercial_feature('cloud_sync') THEN RAISE EXCEPTION 'expired or other grant exposed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000003',true);
DO $$ BEGIN
 IF public.trainote_my_commercial_grant() IS NOT NULL OR public.trainote_has_commercial_feature('cloud_sync') THEN RAISE EXCEPTION 'unpaid account has grant'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ BEGIN
 IF public.trainote_my_commercial_grant() IS NOT NULL OR public.trainote_has_commercial_feature('cloud_sync') THEN RAISE EXCEPTION 'missing identity granted access'; END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN
 PERFORM public.trainote_my_commercial_grant();
 RAISE EXCEPTION 'anonymous grant read allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
DELETE FROM auth.users WHERE id='10000000-0000-4000-8000-000000000001';
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM trainote_internal.commercial_grants WHERE owner_id='10000000-0000-4000-8000-000000000001') OR NOT EXISTS(SELECT 1 FROM trainote_internal.commercial_grants WHERE owner_id='10000000-0000-4000-8000-000000000002') THEN RAISE EXCEPTION 'grant deletion cascade failed'; END IF;
END $$;
ROLLBACK;
