BEGIN;
INSERT INTO auth.users(id) VALUES ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$ BEGIN
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000001','20000000-0000-4000-8000-000000000001',0,'upsert','{"name":"A","archived":0,"pinned":0,"training_format":"offline"}');
  RAISE EXCEPTION 'beta gate bypass';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
INSERT INTO trainote_internal.client_sync_beta VALUES ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
SET LOCAL ROLE authenticated;
DO $$
DECLARE a uuid:='20000000-0000-4000-8000-000000000001'; op uuid:='30000000-0000-4000-8000-000000000001';
 payload jsonb:='{"name":"Synthetic A","phone":"000","notes":"synthetic","archived":0,"pinned":0,"training_format":"offline"}';
BEGIN
 IF public.trainote_mutate_client(op,a,0,'upsert',payload)<>'{"status":"applied","revision":1}'::jsonb THEN RAISE EXCEPTION 'create failed'; END IF;
 IF public.trainote_mutate_client(op,a,0,'upsert',payload)<>'{"status":"applied","revision":1}'::jsonb THEN RAISE EXCEPTION 'retry failed'; END IF;
 BEGIN
  PERFORM public.trainote_mutate_client(op,a,0,'upsert',payload||'{"name":"changed"}');
  RAISE EXCEPTION 'operation id reused';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000002',a,1,'upsert',payload||'{"name":"Edited A"}')<>'{"status":"applied","revision":2}'::jsonb THEN RAISE EXCEPTION 'update failed'; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000003',a,1,'upsert',payload)<>'{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'stale write accepted'; END IF;
 BEGIN
  PERFORM public.trainote_mutate_client('30000000-0000-4000-8000-000000000004',a,2,'upsert',payload||'{"owner_id":"10000000-0000-4000-8000-000000000002"}');
  RAISE EXCEPTION 'owner injection accepted';
 EXCEPTION WHEN invalid_parameter_value THEN NULL; END;
 IF (SELECT revision FROM public.trainote_clients WHERE id=a)<>2 THEN RAISE EXCEPTION 'unexpected revision'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
DO $$
DECLARE a uuid:='20000000-0000-4000-8000-000000000001'; payload jsonb:='{"name":"Synthetic B","archived":0,"pinned":0,"training_format":"online"}';
BEGIN
 IF EXISTS(SELECT 1 FROM public.trainote_clients WHERE id=a) THEN RAISE EXCEPTION 'cross-owner read'; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000001',a,2,'upsert',payload)<>'{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'cross-owner update'; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000002',a,0,'upsert',payload)<>'{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'cross-owner create collision'; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000003',a,2,'delete','{}')<>'{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'cross-owner delete'; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000004','20000000-0000-4000-8000-000000000002',0,'upsert',payload)<>'{"status":"applied","revision":1}'::jsonb THEN RAISE EXCEPTION 'B create failed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$
DECLARE a uuid:='20000000-0000-4000-8000-000000000001'; op uuid:='30000000-0000-4000-8000-000000000005'; payload jsonb:='{"name":"Old","archived":0,"pinned":0,"training_format":"offline"}';
BEGIN
 IF public.trainote_mutate_client(op,a,2,'delete','{}')<>'{"status":"applied","revision":3}'::jsonb THEN RAISE EXCEPTION 'delete failed'; END IF;
 IF public.trainote_mutate_client(op,a,2,'delete','{}')<>'{"status":"applied","revision":3}'::jsonb THEN RAISE EXCEPTION 'delete retry failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE id=a AND deleted_at IS NOT NULL AND phone IS NULL AND notes IS NULL AND name='[deleted]') THEN RAISE EXCEPTION 'tombstone not redacted'; END IF;
 IF public.trainote_mutate_client('30000000-0000-4000-8000-000000000006',a,3,'upsert',payload)<>'{"status":"conflict"}'::jsonb THEN RAISE EXCEPTION 'resurrection accepted'; END IF;
 BEGIN
  PERFORM 1 FROM trainote_internal.client_mutation_receipts;
  RAISE EXCEPTION 'receipt read allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN
  PERFORM public.trainote_mutate_client(NULL,NULL,0,'upsert','{}');
  RAISE EXCEPTION 'anonymous mutation allowed';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
DELETE FROM auth.users WHERE id='10000000-0000-4000-8000-000000000001';
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM trainote_internal.client_mutation_receipts WHERE owner_id='10000000-0000-4000-8000-000000000001') OR EXISTS(SELECT 1 FROM trainote_internal.client_sync_beta WHERE owner_id='10000000-0000-4000-8000-000000000001') OR EXISTS(SELECT 1 FROM public.trainote_clients WHERE owner_id='10000000-0000-4000-8000-000000000001') THEN RAISE EXCEPTION 'account cleanup failed'; END IF;
 IF NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE name='Synthetic B') THEN RAISE EXCEPTION 'other owner removed'; END IF;
END $$;
ROLLBACK;
