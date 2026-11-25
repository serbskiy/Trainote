-- Run on the disposable CI database after the migration.
BEGIN;
INSERT INTO auth.users(id) VALUES ('10000000-0000-4000-8000-000000000001'),('10000000-0000-4000-8000-000000000002');
INSERT INTO public.trainote_clients(id,owner_id,name) VALUES
 ('20000000-0000-4000-8000-000000000001','10000000-0000-4000-8000-000000000001','Synthetic A'),
 ('20000000-0000-4000-8000-000000000002','10000000-0000-4000-8000-000000000002','Synthetic B');
SET LOCAL ROLE authenticated;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000001',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.trainote_clients) <> 1 OR NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE name='Synthetic A') THEN RAISE EXCEPTION 'A read boundary failed'; END IF;
 IF EXISTS(SELECT 1 FROM public.trainote_clients WHERE name='Synthetic B') THEN RAISE EXCEPTION 'B data exposed'; END IF;
 BEGIN
  UPDATE public.trainote_clients SET name='unauthorized';
  RAISE EXCEPTION 'writes must be disabled';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
 BEGIN
  INSERT INTO public.trainote_clients(id,owner_id,name) VALUES ('20000000-0000-4000-8000-000000000003','10000000-0000-4000-8000-000000000002','unauthorized');
  RAISE EXCEPTION 'insert must be disabled';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
SELECT set_config('request.jwt.claim.sub','10000000-0000-4000-8000-000000000002',true);
DO $$ BEGIN
 IF (SELECT count(*) FROM public.trainote_clients) <> 1 OR NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE name='Synthetic B') THEN RAISE EXCEPTION 'B read boundary failed'; END IF;
END $$;
SELECT set_config('request.jwt.claim.sub','',true);
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.trainote_clients) THEN RAISE EXCEPTION 'missing identity read'; END IF;
END $$;
RESET ROLE;
SET LOCAL ROLE anon;
DO $$ BEGIN
 BEGIN
  PERFORM 1 FROM public.trainote_clients;
  RAISE EXCEPTION 'anonymous read permitted';
 EXCEPTION WHEN insufficient_privilege THEN NULL; END;
END $$;
RESET ROLE;
DELETE FROM auth.users WHERE id='10000000-0000-4000-8000-000000000001';
DO $$ BEGIN
 IF EXISTS(SELECT 1 FROM public.trainote_clients WHERE name='Synthetic A') OR NOT EXISTS(SELECT 1 FROM public.trainote_clients WHERE name='Synthetic B') THEN RAISE EXCEPTION 'account cascade failed'; END IF;
END $$;
ROLLBACK;
