-- Phase 2: independent server data boundary for the client directory.
-- Run via a privileged migration runner, never from the mobile application.
-- Writes deliberately disabled for API users until the transactional upload contract is reviewed.
BEGIN;
CREATE TABLE public.trainote_clients (
 id uuid PRIMARY KEY,
 owner_id uuid NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
 name text NOT NULL CHECK (length(btrim(name)) > 0),
 phone text,
 telegram text,
 email text,
 goal text,
 notes text,
 avatar_color text,
 archived integer NOT NULL DEFAULT 0 CHECK (archived IN (0,1)),
 pinned integer NOT NULL DEFAULT 0 CHECK (pinned IN (0,1)),
 created_at timestamptz NOT NULL DEFAULT now(),
 updated_at timestamptz NOT NULL DEFAULT now()
);
CREATE INDEX trainote_clients_owner_idx ON public.trainote_clients(owner_id);
ALTER TABLE public.trainote_clients ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON public.trainote_clients FROM PUBLIC, anon, authenticated;
GRANT SELECT ON public.trainote_clients TO authenticated;
CREATE POLICY trainote_clients_read_own ON public.trainote_clients
 FOR SELECT TO authenticated USING ((SELECT auth.uid()) = owner_id);
COMMIT;
