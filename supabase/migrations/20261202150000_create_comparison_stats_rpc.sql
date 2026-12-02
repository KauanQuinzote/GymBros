-- Comparação da Evolução com o grupo e com o app (ADR 007).
-- Só agregados saem daqui: número de pessoas e decis 10%..90% por métrica.
-- As definições espelham src/features/workout/domain/comparison.ts
-- (documentation/evolution-comparison-spec.md). Mudou lá, muda aqui.
BEGIN;

-- Métricas de cada perfil ativo (1+ treino concluído nos últimos 28 dias).
-- Uso interno: não é exposta ao cliente. DROP antes porque o RETURNS TABLE pode mudar.
DROP FUNCTION IF EXISTS public.comparison_profile_metrics();
CREATE FUNCTION public.comparison_profile_metrics()
RETURNS TABLE (
  profile_id UUID,
  workouts_per_week DOUBLE PRECISION,
  avg_duration_min DOUBLE PRECISION,
  sets_per_workout DOUBLE PRECISION,
  leg_progress_pct DOUBLE PRECISION,
  current_streak_days DOUBLE PRECISION,
  best_streak_days DOUBLE PRECISION,
  cardio_minutes DOUBLE PRECISION
)
LANGUAGE sql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
  WITH bounds AS (
    SELECT now() AS t_end, now() - INTERVAL '28 days' AS t_start, now() - INTERVAL '56 days' AS t_prev
  ),
  done AS (
    SELECT s.id, s.user_id, s.started_at, s.ended_at
    FROM public.workout_sessions s
    WHERE s.status = 'completed'
  ),
  win AS (
    SELECT d.* FROM done d, bounds b
    WHERE d.started_at >= b.t_start AND d.started_at <= b.t_end
  ),
  active AS (SELECT DISTINCT w.user_id FROM win w),
  muscles AS (
    SELECT DISTINCT ON (r.created_by, e.value->>'name')
      r.created_by AS user_id,
      e.value->>'name' AS exercise_name,
      COALESCE(NULLIF(e.value->>'targetMuscle', ''), r.target_muscle) AS muscle
    FROM public.routines r
    CROSS JOIN LATERAL jsonb_array_elements(
      CASE WHEN jsonb_typeof(r.exercises) = 'array' THEN r.exercises ELSE '[]'::jsonb END
    ) AS e(value)
    WHERE r.created_by IS NOT NULL
    ORDER BY r.created_by, e.value->>'name', r.created_at DESC NULLS LAST
  ),
  -- Séries de trabalho: sem aquecimento e feeder; carga acima de 500 kg é erro de digitação.
  working AS (
    SELECT d.user_id, d.id AS session_id, d.started_at, l.exercise_name,
           l.weight_kg::DOUBLE PRECISION AS weight_kg, l.reps
    FROM done d
    JOIN public.workout_logs l ON l.session_id = d.id
    WHERE l.set_type NOT IN ('warmup', 'feeder') AND l.weight_kg <= 500
  ),
  freq AS (
    SELECT w.user_id, count(*) / 4.0 AS v FROM win w GROUP BY w.user_id
  ),
  dur AS (
    SELECT w.user_id, round(avg(extract(epoch FROM w.ended_at - w.started_at) / 60)) AS v
    FROM win w
    WHERE w.ended_at IS NOT NULL
      AND extract(epoch FROM w.ended_at - w.started_at) / 60 BETWEEN 5 AND 240
    GROUP BY w.user_id
  ),
  sets AS (
    SELECT c.user_id, round(avg(c.cnt)::NUMERIC, 1) AS v
    FROM (
      SELECT wk.user_id, wk.session_id, count(*) AS cnt
      FROM working wk, bounds b
      WHERE wk.started_at >= b.t_start AND wk.started_at <= b.t_end
      GROUP BY wk.user_id, wk.session_id
    ) c
    GROUP BY c.user_id
  ),
  -- Melhor 1RM estimado (Epley) por exercício de perna, nas duas janelas de 28 dias.
  leg_best AS (
    SELECT wk.user_id, wk.exercise_name, (wk.started_at >= b.t_start) AS is_current,
           max(CASE WHEN wk.reps <= 1 THEN wk.weight_kg
                    ELSE round((wk.weight_kg * (1 + wk.reps / 30.0))::NUMERIC, 1)::DOUBLE PRECISION END) AS best
    FROM working wk
    JOIN muscles mu ON mu.user_id = wk.user_id AND mu.exercise_name = wk.exercise_name
    CROSS JOIN bounds b
    WHERE wk.reps > 0
      AND mu.muscle ~* '(perna|quadr|posterior|gl[uú]t|panturr|coxa)'
      AND wk.started_at >= b.t_prev AND wk.started_at <= b.t_end
    GROUP BY wk.user_id, wk.exercise_name, (wk.started_at >= b.t_start)
  ),
  leg AS (
    SELECT cur.user_id,
           round((percentile_cont(0.5) WITHIN GROUP (ORDER BY (cur.best - pre.best) / pre.best * 100))::NUMERIC, 1) AS v
    FROM leg_best cur
    JOIN leg_best pre
      ON pre.user_id = cur.user_id AND pre.exercise_name = cur.exercise_name AND NOT pre.is_current
    WHERE cur.is_current AND pre.best > 0
    GROUP BY cur.user_id
  ),
  -- Sequências de dias seguidos, no histórico todo (gaps and islands).
  days AS (
    SELECT DISTINCT d.user_id, (d.started_at AT TIME ZONE 'America/Sao_Paulo')::DATE AS day FROM done d
  ),
  islands AS (
    SELECT x.user_id, count(*) AS len, max(x.day) AS last_day
    FROM (
      SELECT dd.user_id, dd.day, dd.day - (row_number() OVER (PARTITION BY dd.user_id ORDER BY dd.day))::INT AS grp
      FROM days dd
    ) x
    GROUP BY x.user_id, x.grp
  ),
  streak AS (
    SELECT i.user_id, max(i.len) AS v FROM islands i GROUP BY i.user_id
  ),
  -- Sequência atual: viva se o último dia treinado foi hoje ou ontem; senão 0.
  current_streak AS (
    SELECT i.user_id,
           CASE WHEN i.last_day >= (now() AT TIME ZONE 'America/Sao_Paulo')::DATE - 1 THEN i.len ELSE 0 END AS v
    FROM islands i
    WHERE i.last_day = (SELECT max(i2.last_day) FROM islands i2 WHERE i2.user_id = i.user_id)
  ),
  cardio AS (
    SELECT w.user_id, round(sum(c.duration_minutes)) AS v
    FROM win w
    JOIN public.cardio_logs c ON c.workout_id = w.id
    GROUP BY w.user_id
    HAVING sum(c.duration_minutes) > 0
  )
  SELECT a.user_id,
         f.v::DOUBLE PRECISION, du.v::DOUBLE PRECISION, se.v::DOUBLE PRECISION,
         le.v::DOUBLE PRECISION, cs.v::DOUBLE PRECISION, st.v::DOUBLE PRECISION, ca.v::DOUBLE PRECISION
  FROM active a
  LEFT JOIN freq f ON f.user_id = a.user_id
  LEFT JOIN dur du ON du.user_id = a.user_id
  LEFT JOIN sets se ON se.user_id = a.user_id
  LEFT JOIN leg le ON le.user_id = a.user_id
  LEFT JOIN current_streak cs ON cs.user_id = a.user_id
  LEFT JOIN streak st ON st.user_id = a.user_id
  LEFT JOIN cardio ca ON ca.user_id = a.user_id;
$$;

-- n e decis 10%..90% de uma lista; NULL abaixo do mínimo de pessoas.
-- Mínimo e máximo nunca saem: cada um é o valor exato de alguém.
CREATE OR REPLACE FUNCTION public.comparison_distribution(p_values DOUBLE PRECISION[], p_min_n INT)
RETURNS JSONB
LANGUAGE sql
IMMUTABLE
SET search_path = ''
AS $$
  SELECT CASE WHEN x.n >= p_min_n THEN
    jsonb_build_object(
      'n', x.n,
      'deciles', (SELECT jsonb_agg(round(q::NUMERIC, 2) ORDER BY o) FROM unnest(x.qs) WITH ORDINALITY AS t(q, o))
    )
  END
  FROM (
    SELECT count(v) AS n,
           percentile_cont(ARRAY[0.1, 0.2, 0.3, 0.4, 0.5, 0.6, 0.7, 0.8, 0.9]) WITHIN GROUP (ORDER BY v) AS qs
    FROM unnest(p_values) AS v
    WHERE v IS NOT NULL
  ) x;
$$;

-- Referências do app (mínimo 5 pessoas por métrica) e da comunidade (mínimo 3, só para membro).
CREATE OR REPLACE FUNCTION public.get_comparison_stats(p_community_id UUID DEFAULT NULL)
RETURNS JSONB
LANGUAGE plpgsql
STABLE
SECURITY DEFINER
SET search_path = ''
AS $$
DECLARE
  v_member BOOLEAN;
  v_result JSONB;
BEGIN
  IF public.current_profile_id() IS NULL THEN
    RAISE EXCEPTION 'Perfil não encontrado para a sessão atual' USING ERRCODE = '42501';
  END IF;

  v_member := p_community_id IS NOT NULL AND public.is_current_member_of_community(p_community_id);

  WITH m AS (
    SELECT * FROM public.comparison_profile_metrics()
  ),
  scoped AS (
    SELECT 'population'::TEXT AS scope, 5 AS min_n, m.* FROM m
    UNION ALL
    SELECT 'community', 3, m.* FROM m
    WHERE v_member
      AND m.profile_id IN (
        SELECT cm.user_id FROM public.community_members cm WHERE cm.community_id = p_community_id
      )
  ),
  refs AS (
    SELECT s.scope,
           jsonb_build_object(
             'n', count(*),
             'metrics', jsonb_build_object(
               'workouts_per_week', public.comparison_distribution(array_agg(s.workouts_per_week), max(s.min_n)),
               'avg_duration_min', public.comparison_distribution(array_agg(s.avg_duration_min), max(s.min_n)),
               'sets_per_workout', public.comparison_distribution(array_agg(s.sets_per_workout), max(s.min_n)),
               'leg_progress_pct', public.comparison_distribution(array_agg(s.leg_progress_pct), max(s.min_n)),
               'current_streak_days', public.comparison_distribution(array_agg(s.current_streak_days), max(s.min_n)),
               'best_streak_days', public.comparison_distribution(array_agg(s.best_streak_days), max(s.min_n)),
               'cardio_minutes', public.comparison_distribution(array_agg(s.cardio_minutes), max(s.min_n))
             )
           ) AS ref
    FROM scoped s
    GROUP BY s.scope
  )
  SELECT jsonb_build_object(
    'population', COALESCE(
      (SELECT r.ref FROM refs r WHERE r.scope = 'population'),
      jsonb_build_object('n', 0, 'metrics', '{}'::JSONB)
    ),
    'community', CASE WHEN v_member THEN COALESCE(
      (SELECT r.ref FROM refs r WHERE r.scope = 'community'),
      jsonb_build_object('n', 0, 'metrics', '{}'::JSONB)
    ) END
  )
  INTO v_result;

  RETURN v_result;
END;
$$;

REVOKE ALL ON FUNCTION public.comparison_profile_metrics() FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.comparison_distribution(DOUBLE PRECISION[], INT) FROM PUBLIC, anon, authenticated;
REVOKE ALL ON FUNCTION public.get_comparison_stats(UUID) FROM PUBLIC, anon;
GRANT EXECUTE ON FUNCTION public.get_comparison_stats(UUID) TO authenticated;

COMMIT;
