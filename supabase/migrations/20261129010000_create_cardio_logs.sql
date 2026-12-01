-- Migration: Modalidades e metricas de cardio (Issue #10)
-- Idempotente: pode ser reaplicada sem efeitos colaterais.

CREATE TABLE IF NOT EXISTS public.cardio_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  workout_id UUID NOT NULL REFERENCES public.workout_sessions(id) ON DELETE CASCADE,
  modality TEXT NOT NULL
    CHECK (modality IN ('treadmill', 'bike', 'stairmaster', 'outdoor_run', 'elliptical')),
  duration_minutes NUMERIC(6,2) NOT NULL CHECK (duration_minutes > 0),
  distance_km NUMERIC(6,2) CHECK (distance_km IS NULL OR distance_km >= 0),
  calories_burned NUMERIC(7,1) CHECK (calories_burned IS NULL OR calories_burned >= 0),
  avg_speed_kmh NUMERIC(5,1) CHECK (avg_speed_kmh IS NULL OR avg_speed_kmh > 0),
  incline_percentage NUMERIC(4,1) CHECK (incline_percentage IS NULL OR incline_percentage BETWEEN 0 AND 40),
  pace_min_km TEXT CHECK (pace_min_km IS NULL OR pace_min_km ~ '^[0-9]+:[0-5][0-9]$'),
  created_at TIMESTAMPTZ DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS cardio_logs_workout_id_idx ON public.cardio_logs (workout_id);

ALTER TABLE public.cardio_logs ENABLE ROW LEVEL SECURITY;
DROP POLICY IF EXISTS "Allow public access on cardio_logs" ON public.cardio_logs;
CREATE POLICY "Allow public access on cardio_logs"
  ON public.cardio_logs FOR ALL
  TO anon, authenticated
  USING (true)
  WITH CHECK (true);
