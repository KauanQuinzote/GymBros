# Ticket 01: Domínio de set_type e WorkoutCalculatorService

## Dependências

Nenhuma.

## Critérios de aceitação

- [x] `SetTypeSchema`, `WorkoutSetSchema` e `AdvancedSetOptionsSchema` em Zod.
- [x] Strategy por `set_type` para volume, 1RM e série de trabalho.
- [x] Aquecimento/Feeder excluídos do volume efetivo e da meta de séries.

## Testes Red

- `workoutCalculator.test.ts`, `setTypes.test.ts`
