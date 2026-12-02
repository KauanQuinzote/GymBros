# Ticket 02: Progresso, recompensa e integração

## Dependências

Ticket 01.

## Critérios de aceitação

- [x] Estado por perfil no AsyncStorage (ids desbloqueados com data, cálculo inicial feito).
- [x] Cálculo inicial sem pontos e sem celebração.
- [x] Pontos creditados uma única vez por conquista, em fila por perfil.
- [x] `finishWorkout` devolve as novas conquistas; `sendNudge` avalia as sociais.

## Testes Red

- `AchievementService.test.ts`, `WorkoutContext.achievements.test.tsx`
