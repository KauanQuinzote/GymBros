# Ticket 02: Progresso, recompensa e integração

## Dependências

Ticket 01.

## Critérios de aceitação

- [ ] Estado por perfil no AsyncStorage (ids desbloqueados com data, cálculo inicial feito).
- [ ] Cálculo inicial sem pontos e sem celebração.
- [ ] Pontos creditados uma única vez por conquista, em fila por perfil.
- [ ] `finishWorkout` devolve as novas conquistas; `sendNudge` avalia as sociais.

## Testes Red

- `AchievementService.test.ts`, `WorkoutContext.achievements.test.tsx`
