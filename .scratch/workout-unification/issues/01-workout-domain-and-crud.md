# Ticket 01: Utilitários de Domínio & CRUD Completo no WorkoutContext

- **Spec Relacionada**: [workout-unification-spec.md](file:///home/kauan/Documentos/MyBroth/documentation/workout-unification-spec.md)
- **Status**: Done
- **Bloqueado por**: Nenhum

## Descrição
Criar os utilitários puros em `src/features/workout/utils/workoutFormatters.ts`, adicionar `deleteRoutine` em `LocalStorageService` e estender `WorkoutContext` com CRUD completo de fichas/exercícios e estado de minimização (`isSessionMinimized`, `minimizeWorkout`, `resumeWorkout`).

## Critérios de Aceitação
- [x] `workoutFormatters.ts` implementado e coberto por testes Red-Green + `[Cyclomatic Coverage]`.
- [x] `LocalStorageService.deleteRoutine` implementado.
- [x] `WorkoutContext` expõe `updateRoutine`, `deleteRoutine`, `updateExerciseInRoutine`, `removeExerciseFromRoutine`, `isSessionMinimized`, `minimizeWorkout` e `resumeWorkout`.
- [x] Todos os testes existentes de `workout` continuam passando.
