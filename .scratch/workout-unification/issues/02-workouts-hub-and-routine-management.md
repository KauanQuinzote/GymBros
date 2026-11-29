# Ticket 02: Hub Unificado WorkoutsScreen & Gestão de Fichas

- **Spec Relacionada**: [workout-unification-spec.md](file:///home/kauan/Documentos/MyBroth/documentation/workout-unification-spec.md)
- **Status**: Done
- **Bloqueado por**: Ticket 01

## Descrição
Construir a nova tela `WorkoutsScreen` e seus subcomponentes (`WorkoutsHero`, `ActiveSessionResumeBanner`, `RoutineCard`, `RoutineDetailModal`, `RoutineExerciseRow`, `CreateRoutineModal`, `CreateExerciseModal`) dentro de `src/features/workout/`, seguindo Apple Fitness+ / Minimalismo Técnico Dark e limite estrito de `< 100 LOC` por arquivo.

## Critérios de Aceitação
- [x] Todos os componentes JSX/TSX possuem `< 100 LOC`.
- [x] Touch targets mínimos de `44px` nos botões e ações.
- [x] Zero emojis e uso exclusivo da paleta Tailwind padrão do `CONTEXT.md`.
- [x] Testes de UI Red-Green + `[Cyclomatic Coverage]` passando.

