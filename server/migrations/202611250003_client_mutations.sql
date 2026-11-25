-- Phase 3 foundation: authenticated client mutations, revision conflicts and retry receipts.
-- No client SDK or replication service is enabled by this migration.
BEGIN;
ALTER TABLE public.trainote_clients
 ADD COLUMN revision bigint NOT NULL DEFAULT 1 CHECK (revision BETWEEN 1 AND 9007199254740991),
 ADD COLUMN deleted_at timestamptz;
CREATE SCHEMA trainote_private;
REVOKE ALL ON SCHEMA trainote_private FROM PUBLIC, anon, authenticated;
CREATE TABLE trainote_private.client_mutation_receipts (
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 operation_id uuid NOT NULL,
 request_hash bytea NOT NULL,
 result jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(owner_id,operation_id)
);
ALTER TABLE trainote_private.client_mutation_receipts ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON trainote_private.client_mutation_receipts FROM PUBLIC, anon, authenticated;

-- Full snapshots, not partial patches. All ownership comes from auth.uid().
-- expected_revision=0 means create; deletes require an existing revision.
-- Tombstones retain the ID/revision, but remove personal fields.
CREATE FUNCTION public.trainote_mutate_client(
 p_operation_id uuid, p_client_id uuid, p_expected_revision bigint,
 p_action text, p_payload jsonb
) RETURNS jsonb
LANGUAGE plpgsql SECURITY DEFINER SET search_path = ''
AS $$
DECLARE
 v_owner uuid := auth.uid();
 v_hash bytea;
 v_receipt trainote_private.client_mutation_receipts%ROWTYPE;
 v_row public.trainote_clients%ROWTYPE;
 v_result jsonb;
 v_key text;
BEGIN
 IF v_owner IS NULL THEN
  RAISE EXCEPTION 'authentication required' USING ERRCODE='42501';
 END IF;
 IF p_operation_id IS NULL OR p_client_id IS NULL OR p_expected_revision IS NULL
  OR p_expected_revision < 0 OR p_expected_revision >= 9007199254740991
  OR p_action IS NULL OR p_action NOT IN ('upsert','delete') THEN
  RAISE EXCEPTION 'invalid mutation' USING ERRCODE='22023';
 END IF;
 IF p_action='upsert' THEN
  IF p_payload IS NULL OR jsonb_typeof(p_payload)<>'object'
   OR octet_length(p_payload::text)>65536 THEN
   RAISE EXCEPTION 'invalid snapshot' USING ERRCODE='22023';
  END IF;
  IF NOT (p_payload ?& ARRAY['name','phone','telegram','email','goal','notes','avatar_color','archived','pinned','training_format'])
   OR (p_payload - ARRAY['name','phone','telegram','email','goal','notes','avatar_color','archived','pinned','training_format']) <> '{}'::jsonb
   OR jsonb_typeof(p_payload->'name')<>'string'
   OR length(btrim(p_payload->>'name')) NOT BETWEEN 1 AND 150
   OR NOT ((p_payload->'archived') IN ('0'::jsonb,'1'::jsonb))
   OR NOT ((p_payload->'pinned') IN ('0'::jsonb,'1'::jsonb))
   OR jsonb_typeof(p_payload->'training_format')<>'string'
   OR (p_payload->>'training_format') NOT IN ('unspecified','online','offline') THEN
   RAISE EXCEPTION 'invalid snapshot fields' USING ERRCODE='22023';
  END IF;
  FOREACH v_key IN ARRAY ARRAY['phone','telegram','email','goal','notes','avatar_color'] LOOP
   IF jsonb_typeof(p_payload->v_key) NOT IN ('string','null') THEN
    RAISE EXCEPTION 'invalid optional field' USING ERRCODE='22023';
   END IF;
  END LOOP;
 ELSE
  IF p_expected_revision=0 OR p_payload IS NOT NULL THEN
   RAISE EXCEPTION 'invalid deletion' USING ERRCODE='22023';
  END IF;
 END IF;
 v_hash := sha256(convert_to(jsonb_build_array(p_client_id,p_expected_revision,p_action,p_payload)::text,'UTF8'));
 -- Serialize one trainer's mutations, including retries and competing devices.
 -- Row locks also protect the revision check from concurrent privileged writes.
 PERFORM pg_advisory_xact_lock(hashtextextended('trainote-client:'||v_owner::text,0));
 SELECT * INTO v_receipt FROM trainote_private.client_mutation_receipts
  WHERE owner_id=v_owner AND operation_id=p_operation_id;
 IF FOUND THEN
  IF v_receipt.request_hash<>v_hash THEN
   RAISE EXCEPTION 'operation ID already used for a different mutation' USING ERRCODE='22023';
  END IF;
  RETURN v_receipt.result;
 END IF;
 SELECT * INTO v_row FROM public.trainote_clients
  WHERE owner_id=v_owner AND id=p_client_id FOR UPDATE;
 IF NOT FOUND THEN
  IF p_expected_revision=0 AND p_action='upsert' THEN
   INSERT INTO public.trainote_clients(id,owner_id,name,phone,telegram,email,goal,notes,avatar_color,archived,pinned,training_format)
   VALUES(p_client_id,v_owner,btrim(p_payload->>'name'),p_payload->>'phone',p_payload->>'telegram',p_payload->>'email',
    p_payload->>'goal',p_payload->>'notes',p_payload->>'avatar_color',
    CASE WHEN p_payload->'archived'='1'::jsonb THEN 1 ELSE 0 END,
    CASE WHEN p_payload->'pinned'='1'::jsonb THEN 1 ELSE 0 END,p_payload->>'training_format')
   ON CONFLICT(id) DO NOTHING RETURNING * INTO v_row;
   IF FOUND THEN
    v_result := jsonb_build_object('status','applied','revision',v_row.revision,'deleted',false);
   ELSE
    v_result := jsonb_build_object('status','conflict');
   END IF;
  ELSE
   v_result := jsonb_build_object('status','conflict');
  END IF;
 ELSIF v_row.revision<>p_expected_revision OR v_row.deleted_at IS NOT NULL THEN
  v_result := jsonb_build_object('status','conflict','revision',v_row.revision,'deleted',v_row.deleted_at IS NOT NULL);
 ELSIF p_action='delete' THEN
  UPDATE public.trainote_clients SET name='Удалённый подопечный',phone=NULL,telegram=NULL,email=NULL,goal=NULL,notes=NULL,
   avatar_color=NULL,archived=1,pinned=0,training_format='unspecified',deleted_at=clock_timestamp(),
   updated_at=clock_timestamp(),revision=revision+1
   WHERE id=p_client_id AND owner_id=v_owner RETURNING * INTO v_row;
  v_result := jsonb_build_object('status','applied','revision',v_row.revision,'deleted',true);
 ELSE
  UPDATE public.trainote_clients SET name=btrim(p_payload->>'name'),phone=p_payload->>'phone',telegram=p_payload->>'telegram',
   email=p_payload->>'email',goal=p_payload->>'goal',notes=p_payload->>'notes',avatar_color=p_payload->>'avatar_color',
   archived=CASE WHEN p_payload->'archived'='1'::jsonb THEN 1 ELSE 0 END,
   pinned=CASE WHEN p_payload->'pinned'='1'::jsonb THEN 1 ELSE 0 END,training_format=p_payload->>'training_format',
   revision=revision+1,updated_at=clock_timestamp()
   WHERE id=p_client_id AND owner_id=v_owner RETURNING * INTO v_row;
  v_result := jsonb_build_object('status','applied','revision',v_row.revision,'deleted',false);
 END IF;
 INSERT INTO trainote_private.client_mutation_receipts(owner_id,operation_id,request_hash,result)
 VALUES(v_owner,p_operation_id,v_hash,v_result);
 RETURN v_result;
END;
$$;
REVOKE ALL ON FUNCTION public.trainote_mutate_client(uuid,uuid,bigint,text,jsonb) FROM PUBLIC, anon, authenticated;
GRANT EXECUTE ON FUNCTION public.trainote_mutate_client(uuid,uuid,bigint,text,jsonb) TO authenticated;
COMMIT;
