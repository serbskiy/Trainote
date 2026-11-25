-- Test on disposable CI database only, after all three migrations.
BEGIN;
INSERT INTO auth.users(id) VALUES ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$
DECLARE
 p jsonb := '{"name":"Synthetic A","phone":"+70000000000","telegram":null,"email":null,"goal":null,"notes":"synthetic note","avatar_color":null,"archived":0,"pinned":0,"training_format":"online"}';
 c uuid := '20000000-0000-4000-8000-000000000001';
 r jsonb;
BEGIN
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000001',c,0,'upsert',p);
 IF r <> '{"status":"applied","revision":1,"deleted":false}'::jsonb THEN RAISE EXCEPTION 'create failed: %',r; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000001',c,0,'upsert',p) <> r THEN RAISE EXCEPTION 'retry changed response'; END IF;
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000001',c,0,'upsert',p||'{"name":"Different"}');
  RAISE EXCEPTION 'operation ID reuse allowed';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000002',c,1,'upsert',p||'{"owner_id":"10000000-0000-4000-8000-000000000002"}');
  RAISE EXCEPTION 'owner override allowed';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000002',c,1,'upsert',p||'{"pinned":true}');
  RAISE EXCEPTION 'invalid type accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000002',c,1,'upsert',p||'{"name":"Updated A","training_format":"offline"}');
 IF r <> '{"status":"applied","revision":2,"deleted":false}'::jsonb THEN RAISE EXCEPTION 'update failed: %',r; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000003',c,1,'upsert',p);
 IF r <> '{"status":"conflict","revision":2,"deleted":false}'::jsonb THEN RAISE EXCEPTION 'stale update accepted'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE id=c AND name='Updated A' AND revision=2 AND training_format='offline') THEN RAISE EXCEPTION 'stale update overwrote row'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
DO $$
DECLARE
 p jsonb := '{"name":"Synthetic B","phone":null,"telegram":null,"email":null,"goal":null,"notes":null,"avatar_color":null,"archived":0,"pinned":0,"training_format":"offline"}';
 c uuid := '20000000-0000-4000-8000-000000000001';
 r jsonb;
BEGIN
 IF EXISTS(SELECT 1 FROM public.trainote_clients) THEN RAISE EXCEPTION 'foreign row leaked'; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000001',c,2,'upsert',p);
 IF r <> '{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'foreign revision exposed or update applied'; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000002',c,0,'upsert',p);
 IF r <> '{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'foreign ID overwritten'; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000003',c,2,'delete',NULL);
 IF r <> '{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'foreign delete applied'; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000002',0,'upsert',p);
 IF r->>'status'<>'applied' THEN RAISE EXCEPTION 'B own create failed'; END IF;
 BEGIN
  UPDATE public.trainote_clients SET name='bypass';
  RAISE EXCEPTION 'direct write allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM 1 FROM trainote_private.client_mutation_receipts;
  RAISE EXCEPTION 'receipt access allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$
DECLARE
 p jsonb := '{"name":"Resurrection attempt","phone":null,"telegram":null,"email":null,"goal":null,"notes":null,"avatar_color":null,"archived":0,"pinned":0,"training_format":"online"}';
 c uuid := '20000000-0000-4000-8000-000000000001';
 r jsonb;
BEGIN
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000004',c,1,'delete',NULL);
 IF r <> '{"status":"conflict","revision":2,"deleted":false}'::jsonb THEN RAISE EXCEPTION 'stale delete accepted'; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000005',c,2,'delete',NULL);
 IF r <> '{"status":"applied","revision":3,"deleted":true}'::jsonb THEN RAISE EXCEPTION 'delete failed: %',r; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000005',c,2,'delete',NULL)<>r THEN RAISE EXCEPTION 'delete retry changed response'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE id=c AND deleted_at IS NOT NULL AND revision=3 AND phone IS NULL AND notes IS NULL AND name='Удалённый подопечный') THEN RAISE EXCEPTION 'tombstone failed'; END IF;
 r:=public.trainote_mutate_client('30000000-0000-4000-8000-000000000006',c,3,'upsert',p);
 IF r <> '{"status":"conflict","revision":3,"deleted":true}'::jsonb THEN RAISE EXCEPTION 'tombstone resurrected'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ BEGIN
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000009','20000000-0000-4000-8000-000000000001',3,'delete',NULL);
  RAISE EXCEPTION 'missing identity accepted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000009','20000000-0000-4000-8000-000000000001',3,'delete',NULL);
  RAISE EXCEPTION 'anon RPC allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
DELETE FROM auth.users WHERE id='10000000-0000-4000-8000-000000000001';
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM trainote_private.client_mutation_receipts WHERE owner_id='10000000-0000-4000-8000-000000000001') OR EXISTS(SELECT 1 FROM public.trainote_clients WHERE owner_id='10000000-0000-4000-8000-000000000001') THEN RAISE EXCEPTION 'account delete did not cascade'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE owner_id='10000000-0000-4000-8000-000000000002') THEN RAISE EXCEPTION 'B deleted with A'; END IF;
END $$;
ROLLBACK;
