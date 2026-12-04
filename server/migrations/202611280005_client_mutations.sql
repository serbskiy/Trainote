-- Staging-only client mutation contract. Do not enable for real accounts.
BEGIN;
ALTER TABLE public.trainote_clients ADD COLUMN revision integer NOT NULL DEFAULT 1 CHECK(revision>0);
ALTER TABLE public.trainote_clients ADD COLUMN deleted_at timestamptz;
CREATE TABLE trainote_internal.client_sync_beta (
 owner_id uuid PRIMARY KEY REFERENCES auth.users(id) ON DELETE CASCADE
);
CREATE TABLE trainote_internal.client_mutation_receipts (
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 operation_id uuid NOT NULL,
 request_digest text NOT NULL,
 response jsonb NOT NULL,
 created_at timestamptz NOT NULL DEFAULT now(),
 PRIMARY KEY(owner_id,operation_id)
);
REVOKE ALL ON trainote_internal.client_sync_beta,trainote_internal.client_mutation_receipts FROM PUBLIC,anon,authenticated,service_role;
-- Tombstones are visible to their owner, with personal fields erased. A future
-- pull/replication path must process them before advancing its durable cursor.
CREATE FUNCTION public.trainote_mutate_client(p_operation uuid,p_client uuid,p_expected integer,p_action text,p_data jsonb)
RETURNS jsonb LANGUAGE plpgsql SECURITY DEFINER SET search_path='' AS $$
DECLARE
 owner uuid := auth.uid();
 request_hash text;
 prior trainote_internal.client_mutation_receipts%ROWTYPE;
 current_row public.trainote_clients%ROWTYPE;
 result jsonb;
 field text;
BEGIN
 IF owner IS NULL THEN RAISE EXCEPTION 'authentication required' USING ERRCODE='42501'; END IF;
 -- Same lock order as account-deletion preparation; serialize all owner writes.
 PERFORM 1 FROM auth.users WHERE id=owner FOR UPDATE;
 IF NOT FOUND OR NOT EXISTS(SELECT 1 FROM trainote_internal.client_sync_beta WHERE owner_id=owner) THEN
  RAISE EXCEPTION 'client sync unavailable' USING ERRCODE='42501';
 END IF;
 IF p_operation IS NULL OR p_client IS NULL OR p_expected IS NULL OR p_expected<0 OR p_action IS NULL OR p_action NOT IN ('upsert','delete') OR p_data IS NULL OR pg_catalog.octet_length(p_data::text)>32000 THEN
  RAISE EXCEPTION 'invalid mutation' USING ERRCODE='22023';
 END IF;
 IF p_action='delete' THEN
  IF p_expected=0 OR p_data<>'{}'::jsonb THEN RAISE EXCEPTION 'invalid deletion' USING ERRCODE='22023'; END IF;
 ELSE
  IF pg_catalog.jsonb_typeof(p_data)<>'object' OR (p_data - ARRAY['name','phone','telegram','email','goal','notes','avatar_color','archived','pinned','training_format'])<>'{}'::jsonb THEN
   RAISE EXCEPTION 'invalid fields' USING ERRCODE='22023';
  END IF;
  IF pg_catalog.jsonb_typeof(p_data->'name') IS DISTINCT FROM 'string' OR pg_catalog.length(pg_catalog.btrim(p_data->>'name')) NOT BETWEEN 1 AND 200
   OR pg_catalog.jsonb_typeof(p_data->'training_format') IS DISTINCT FROM 'string' OR p_data->>'training_format' NOT IN ('unspecified','online','offline')
   OR pg_catalog.jsonb_typeof(p_data->'archived') IS DISTINCT FROM 'number' OR p_data->>'archived' NOT IN ('0','1')
   OR pg_catalog.jsonb_typeof(p_data->'pinned') IS DISTINCT FROM 'number' OR p_data->>'pinned' NOT IN ('0','1') THEN
   RAISE EXCEPTION 'invalid client' USING ERRCODE='22023';
  END IF;
  FOREACH field IN ARRAY ARRAY['phone','telegram','email','goal','notes','avatar_color'] LOOP
   IF p_data ? field AND (pg_catalog.jsonb_typeof(p_data->field) NOT IN ('string','null') OR pg_catalog.length(p_data->>field)>CASE WHEN field IN ('goal','notes') THEN 4000 ELSE 320 END) THEN
    RAISE EXCEPTION 'invalid client field' USING ERRCODE='22023';
   END IF;
  END LOOP;
 END IF;
 request_hash:=pg_catalog.encode(pg_catalog.sha256(pg_catalog.convert_to(pg_catalog.jsonb_build_array(p_client,p_expected,p_action,p_data)::text,'UTF8')),'hex');
 SELECT * INTO prior FROM trainote_internal.client_mutation_receipts WHERE owner_id=owner AND operation_id=p_operation;
 IF FOUND THEN
  IF prior.request_digest<>request_hash THEN RAISE EXCEPTION 'operation id reused' USING ERRCODE='22023'; END IF;
  RETURN prior.response;
 END IF;
 -- Owner predicate deliberately hides a different tenant's existence and data.
 SELECT * INTO current_row FROM public.trainote_clients WHERE id=p_client AND owner_id=owner FOR UPDATE;
 IF NOT FOUND THEN
  IF p_action='upsert' AND p_expected=0 THEN
   INSERT INTO public.trainote_clients(id,owner_id,name,phone,telegram,email,goal,notes,avatar_color,archived,pinned,training_format)
   VALUES(p_client,owner,pg_catalog.btrim(p_data->>'name'),p_data->>'phone',p_data->>'telegram',p_data->>'email',p_data->>'goal',p_data->>'notes',p_data->>'avatar_color',(p_data->>'archived')::integer,(p_data->>'pinned')::integer,p_data->>'training_format')
   ON CONFLICT(id) DO NOTHING;
   IF FOUND THEN result:=pg_catalog.jsonb_build_object('status','applied','revision',1);
   ELSE result:='{"status":"conflict"}'::jsonb; END IF;
  ELSE result:='{"status":"conflict"}'::jsonb; END IF;
 ELSIF current_row.deleted_at IS NOT NULL OR current_row.revision<>p_expected OR current_row.revision=2147483647 THEN
  result:='{"status":"conflict"}'::jsonb;
 ELSIF p_action='delete' THEN
  UPDATE public.trainote_clients SET deleted_at=now(),updated_at=now(),revision=revision+1,name='[deleted]',phone=NULL,telegram=NULL,email=NULL,goal=NULL,notes=NULL,avatar_color=NULL,archived=1,pinned=0,training_format='unspecified' WHERE id=p_client AND owner_id=owner;
  result:=pg_catalog.jsonb_build_object('status','applied','revision',current_row.revision+1);
 ELSE
  UPDATE public.trainote_clients SET name=pg_catalog.btrim(p_data->>'name'),phone=p_data->>'phone',telegram=p_data->>'telegram',email=p_data->>'email',goal=p_data->>'goal',notes=p_data->>'notes',avatar_color=p_data->>'avatar_color',archived=(p_data->>'archived')::integer,pinned=(p_data->>'pinned')::integer,training_format=p_data->>'training_format',updated_at=now(),revision=revision+1 WHERE id=p_client AND owner_id=owner;
  result:=pg_catalog.jsonb_build_object('status','applied','revision',current_row.revision+1);
 END IF;
 INSERT INTO trainote_internal.client_mutation_receipts(owner_id,operation_id,request_digest,response) VALUES(owner,p_operation,request_hash,result);
 RETURN result;
END $$;
REVOKE ALL ON FUNCTION public.trainote_mutate_client(uuid,uuid,integer,text,jsonb) FROM PUBLIC,anon,authenticated,service_role;
GRANT EXECUTE ON FUNCTION public.trainote_mutate_client(uuid,uuid,integer,text,jsonb) TO authenticated;
COMMIT;
