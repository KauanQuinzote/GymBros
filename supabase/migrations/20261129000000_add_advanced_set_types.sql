-- Migration: Series avancadas de treino (Issue #9)
-- Idempotente: pode ser reaplicada sem efeitos colaterais.

ALTER TABLE public.workout_logs
  ADD COLUMN IF NOT EXISTS set_type TEXT NOT NULL DEFAULT 'normal';

ALTER TABLE public.workout_logs
  ADD COLUMN IF NOT EXISTS dropset_subsets JSONB;

ALTER TABLE public.workout_logs
  ADD COLUMN IF NOT EXISTS biset_linked_exercise TEXT;

DO $$
BEGIN
  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'workout_logs_set_type_check'
  ) THEN
    ALTER TABLE public.workout_logs
      ADD CONSTRAINT workout_logs_set_type_check
      CHECK (set_type IN ('normal', 'warmup', 'feeder', 'dropset', 'biset'));
  END IF;

  IF NOT EXISTS (
    SELECT 1 FROM pg_constraint WHERE conname = 'workout_logs_dropset_subsets_check'
  ) THEN
    ALTER TABLE public.workout_logs
      ADD CONSTRAINT workout_logs_dropset_subsets_check
      CHECK (dropset_subsets IS NULL OR jsonb_typeof(dropset_subsets) = 'array');
  END IF;
END $$;
