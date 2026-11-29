# Ticket 02: Registro e persistência das séries avançadas

## Dependências

Ticket 01.

## Critérios de aceitação

- [x] `logSet` aceita opções avançadas validadas por Zod.
- [x] Drop-set grava `dropset_subsets`; Bi-set grava `biset_linked_exercise`.
- [x] Aquecimento nunca vira PR.
- [x] Migration idempotente em `workout_logs`.
- [x] Pré-preenchimento ignora séries de aquecimento.

## Testes Red

- `WorkoutContext.advancedSets.test.tsx`, `storage.lastExerciseLog.test.ts`
