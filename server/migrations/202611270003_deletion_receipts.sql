-- Staged receipt ledger: only the privileged server may prepare/check a receipt.
-- A hard deletion of auth.users confirms its receipt in the same transaction.
BEGIN;
CREATE SCHEMA trainote_internal;
REVOKE ALL ON SCHEMA trainote_internal FROM PUBLIC, anon, authenticated, service_role;
CREATE TABLE trainote_internal.deletion_receipts (
 digest text PRIMARY KEY CHECK (digest ~ '^[0-9a-f]{64}$'),
 owner_id uuid UNIQUE,
 created_at timestamptz NOT NULL DEFAULT now(),
 deleted_at timestamptz,
 CHECK ((owner_id IS NOT NULL AND deleted_at IS NULL) OR (owner_id IS NULL AND deleted_at IS NOT NULL))
);
REVOKE ALL ON trainote_internal.deletion_receipts FROM PUBLIC, anon, authenticated, service_role;
CREATE FUNCTION public.trainote_prepare_account_deletion(p_owner uuid,p_digest text)
RETURNS boolean LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 IF p_owner IS NULL OR p_digest IS NULL OR p_digest !~ '^[0-9a-f]{64}$' THEN RETURN false; END IF;
 -- Serialize receipt creation with deletion of the user row.
 PERFORM 1 FROM auth.users WHERE id=p_owner FOR UPDATE;
 IF NOT FOUND THEN RETURN false; END IF;
 INSERT INTO trainote_internal.deletion_receipts(digest,owner_id) VALUES(p_digest,p_owner)
 ON CONFLICT DO NOTHING;
 RETURN EXISTS(SELECT 1 FROM trainote_internal.deletion_receipts WHERE digest=p_digest AND owner_id=p_owner AND deleted_at IS NULL);
END $$;
REVOKE ALL ON FUNCTION public.trainote_prepare_account_deletion(uuid,text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trainote_prepare_account_deletion(uuid,text) TO service_role;
CREATE FUNCTION public.trainote_deletion_status(p_digest text)
RETURNS text LANGUAGE sql STABLE SECURITY DEFINER SET search_path='' AS $$
 SELECT coalesce((SELECT CASE WHEN deleted_at IS NULL THEN 'pending' ELSE 'deleted' END
 FROM trainote_internal.deletion_receipts WHERE digest=p_digest),'unknown')
$$;
REVOKE ALL ON FUNCTION public.trainote_deletion_status(text) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trainote_deletion_status(text) TO service_role;
CREATE FUNCTION trainote_internal.confirm_account_deletion()
RETURNS trigger LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
BEGIN
 UPDATE trainote_internal.deletion_receipts SET owner_id=NULL,deleted_at=now() WHERE owner_id=OLD.id;
 RETURN OLD;
END $$;
REVOKE ALL ON FUNCTION trainote_internal.confirm_account_deletion() FROM PUBLIC, anon, authenticated, service_role;
CREATE TRIGGER trainote_confirm_account_deletion AFTER DELETE ON auth.users
 FOR EACH ROW EXECUTE FUNCTION trainote_internal.confirm_account_deletion();
COMMIT;
