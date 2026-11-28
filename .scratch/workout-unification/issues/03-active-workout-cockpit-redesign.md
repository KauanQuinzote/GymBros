# Ticket 03: Redesign do Cockpit ActiveWorkoutScreen

- **Spec Relacionada**: [workout-unification-spec.md](file:///home/kauan/Documentos/MyBroth/documentation/workout-unification-spec.md)
- **Status**: Done
- **Bloqueado por**: Ticket 01

## Descrição
Redesenhar `ActiveWorkoutScreen`, `ActiveWorkoutTop`, `RestTimerBar` (extraindo `RestTimerRing`), `ExerciseTabList`, `ActiveExerciseTable`, `SetRegisterForm` e `WorkoutFinishModal` com timer de sessão em `tabular-nums`, botão Minimizar, confirmação de Descartar, steppers táteis `+/-` e feedback háptico via `expo-haptics`.

## Critérios de Aceitação
- [x] Remoção do `paddingTop: 50` fixo em `ActiveWorkoutTop`.
- [x] Steppers `+/-` e `expo-haptics` funcionando no `SetRegisterForm`.
- [x] Todos os arquivos JSX/TSX com `< 100 LOC`.
- [x] Testes de UI Red-Green + `[Cyclomatic Coverage]` passando.

