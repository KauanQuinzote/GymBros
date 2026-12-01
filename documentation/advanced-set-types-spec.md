# Spec: Séries Avançadas de Treino (Issue #9)

## Problema

Os treinos só suportavam séries lineares. Faltavam Aquecimento (Warm-up), Feeder, Drop-set e Bi-set, essenciais para hipertrofia avançada.

## Decisões

- `set_type` é opcional em `WorkoutSetLog`; logs antigos sem o campo são tratados como `normal`.
- O app identifica exercícios por nome. Por isso o contrato da issue foi adaptado: `exercise_id`/`biset_linked_exercise_id` (UUID) viram `exercise_name`/`biset_linked_exercise` (texto).
- Aquecimento e Feeder **não** contam no volume efetivo, no 1RM estimado, em PRs nem na meta de séries do exercício.
- Drop-set: o top set usa `weight_kg`/`reps`; cada drop seguinte tem carga e repetições próprias em `dropset_subsets`. O volume soma top set + drops; o 1RM considera apenas o top set.
- Bi-set: o usuário escolhe o parceiro (padrão: próximo exercício, ou o anterior se for o último). Ao registrar, a tela alterna para o parceiro. A primeira metade da rodada não dispara o timer de descanso; a segunda metade dispara.
- O tipo selecionado é mantido por exercício durante a sessão; os drops são limpos após cada registro.
- Pontuação inalterada: +10 por série registrada, PR apenas em séries de trabalho.

## Contrato TypeScript

```typescript
export const SET_TYPES = ['normal', 'warmup', 'feeder', 'dropset', 'biset'] as const;
export type SetType = (typeof SET_TYPES)[number];

export interface WorkoutSetLog {
  // ...campos existentes
  set_type?: SetType;
  dropset_subsets?: { weight_kg: number; reps: number }[];
  biset_linked_exercise?: string;
}

logSet(exerciseName, weightKg, reps, options?: {
  setType?: SetType;
  dropsetSubsets?: DropsetSubset[];
  bisetLinkedExercise?: string;
  skipRestTimer?: boolean;
});
```

Validação Zod em `domain/setTypes.ts` (`SetTypeSchema`, `WorkoutSetSchema`, `AdvancedSetOptionsSchema`).

## Arquitetura

- Domínio: `src/features/workout/domain/setTypes.ts`, `domain/bisetFlow.ts`
- Strategy de volume/1RM: `src/features/workout/services/workoutCalculator.ts` (`WorkoutCalculatorService`)
- Estado da UI: `hooks/useAdvancedSetLogging.ts`
- Componentes: `SetRowItem`, `SetTypeBadge`, `AddSetTypeSelectorModal` (haptic `selectionAsync`), `DropsetSubsetsEditor`, `AdvancedSetControls`
- Persistência: `workout_logs.set_type`, `dropset_subsets` (JSONB), `biset_linked_exercise` — migration `20261129000000_add_advanced_set_types.sql`

## Design

Pill badges sem emojis: `W`/`F` em cinza (`slate`), `D` em amarelo neon (`yellow-300`), `B` em ciano (`cyan-400`).

## Testes TDD

- `should exclude warmup sets from total effective workout volume calculation`
- `should record dropset drops correctly in workout log`
- Strategy de 1RM (Epley, top set do drop-set, aquecimento nulo)
- Fluxo de Bi-set (alternância e descanso só ao fechar a rodada)
- Badges e haptic ao alternar o tipo
