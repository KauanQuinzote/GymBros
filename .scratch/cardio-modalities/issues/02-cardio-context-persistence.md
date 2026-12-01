# Ticket 02: Registro de cardio na sessão e persistência

## Dependências

Ticket 01.

## Critérios de aceitação

- [x] `logCardio` valida, persiste localmente e no Supabase (`cardio_logs`) e soma +10 pts.
- [x] `finishWorkout` anexa `cardio_summary` e o retorna.
- [x] `cardio_summary` fora do payload de `workout_sessions`.

## Testes Red

- `WorkoutContext.cardio.test.tsx`
