BEGIN;
ALTER TABLE public.trainote_clients ADD COLUMN training_format text NOT NULL DEFAULT 'unspecified' CHECK(training_format IN ('unspecified','online','offline'));
COMMIT;
