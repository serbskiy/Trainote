BEGIN;
INSERT INTO auth.users(id) VALUES ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
SET LOCAL ROLE service_role;
DO $$ BEGIN
 IF NOT public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000001',repeat('a',64)) THEN RAISE EXCEPTION 'prepare failed'; END IF;
 IF NOT public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000001',repeat('a',64)) THEN RAISE EXCEPTION 'idempotent prepare failed'; END IF;
 IF public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000001',repeat('b',64)) THEN RAISE EXCEPTION 'replaced receipt'; END IF;
 IF public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000002',repeat('a',64)) THEN RAISE EXCEPTION 'cross-account receipt reuse'; END IF;
 IF NOT public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000002',repeat('b',64)) THEN RAISE EXCEPTION 'B prepare failed'; END IF;
 IF public.trainote_deletion_status(repeat('a',64))<>'pending' THEN RAISE EXCEPTION 'premature confirmation'; END IF;
 IF public.trainote_deletion_status(repeat('c',64))<>'unknown' THEN RAISE EXCEPTION 'unknown status failed'; END IF;
 BEGIN
  PERFORM 1 FROM trainote_internal.deletion_receipts;
  RAISE EXCEPTION 'service role direct table access';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE authenticated;
DO $$ BEGIN
 BEGIN
  PERFORM public.trainote_deletion_status(repeat('a',64));
  RAISE EXCEPTION 'authenticated status access';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  PERFORM public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000002',repeat('c',64));
  RAISE EXCEPTION 'authenticated prepare access';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN
  PERFORM public.trainote_deletion_status(repeat('a',64));
  RAISE EXCEPTION 'anon status access';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
SAVEPOINT failed_delete;
DELETE FROM auth.users WHERE id='10000000-0000-4000-8000-000000000001';
ROLLBACK TO SAVEPOINT failed_delete;
DO $$ BEGIN
 IF public.trainote_deletion_status(repeat('a',64))<>'pending' THEN RAISE EXCEPTION 'rolled-back deletion confirmed'; END IF;
END $$;
DELETE FROM auth.users WHERE id='10000000-0000-4000-8000-000000000001';
SET LOCAL ROLE service_role;
DO $$ BEGIN
 IF public.trainote_deletion_status(repeat('a',64))<>'deleted' THEN RAISE EXCEPTION 'missing confirmation'; END IF;
 IF public.trainote_deletion_status(repeat('b',64))<>'pending' THEN RAISE EXCEPTION 'B incorrectly confirmed'; END IF;
 IF public.trainote_prepare_account_deletion('10000000-0000-4000-8000-000000000001',repeat('c',64)) THEN RAISE EXCEPTION 'prepared deleted account'; END IF;
END $$;
RESET ROLE;
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM trainote_internal.deletion_receipts WHERE digest=repeat('a',64) AND owner_id IS NOT NULL) THEN RAISE EXCEPTION 'confirmed receipt retains identity'; END IF;
END $$;
ROLLBACK;
