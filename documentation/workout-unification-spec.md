# Specification: Unificação e Redesign da Feature Treinos (Workout)

- **Feature**: Unificação de "Treinar" e "Fichas de Treino" em `workout` + Redesign Apple Fitness+ / Minimalismo Técnico Dark
- **Branch**: `feature/workout-unification-redesign`
- **Status**: Em Implementação

---

## 1. Visão Geral & Valor de Negócio

Anteriormente, as abas **Treinar** (`workout`) e **Fichas** (`routines`) em `App.tsx` renderizavam a mesma tela (`RoutinesScreen`) quando não havia treino ativo, gerando duplicação de navegação e confusão de UX. Além disso, o visual dos cards de ficha e do fluxo de execução de treino estava genérico, com `paddingTop` fixo hardcoded, ausência de edição/exclusão de fichas e exercícios, e registro de séries dependente apenas de digitação manual.

Esta especificação unifica tudo sob o domínio **`src/features/workout/`** ("Treinos"), reduz a barra inferior para **4 abas**, introduz **gestão completa de fichas e exercícios**, adiciona **minimização de sessão ativa** e eleva o design para **Apple Fitness+ / Minimalismo Técnico Dark** (mobile-first, grid 8px, `tabular-nums`, regra 60-30-10 na paleta Tailwind padrão do `CONTEXT.md` e Zero Emojis).

---

## 2. Arquitetura & Domínio

- **Glossário (`CONTEXT.md`)**:
  - **Routine (Ficha de Treino)**: Template reutilizável com título, grupo muscular alvo e lista de exercícios planejados.
  - **Workout (Treino)**: Sessão física (em andamento ou concluída) iniciada a partir de uma Ficha ou de um Treino Livre.
- **Módulos**:
  - `src/features/routines/` é absorvida por `src/features/workout/` e removida do repositório.
  - Toda a API pública é exportada via `src/features/workout/index.ts`.
  - Todos os componentes JSX/TSX respeitam estritamente o limite **< 100 LOC** (`docs/RULES.md`).

```
[ App.tsx (4 abas: Home | Treinos | Chilling | Conquistas) ]
        │
        ├─► activeSession && !isSessionMinimized ──► [ ActiveWorkoutScreen (Cockpit) ]
        │                                                    ├─ Minimizar ──► WorkoutsScreen (c/ Banner)
        │                                                    └─ Finalizar/Descartar ──► Home / Hub
        │
        └─► Sem sessão ou minimizada ──► [ WorkoutsScreen (Hub Unificado) ]
                                                ├─ ActiveSessionResumeBanner (se minimizada)
                                                ├─ WorkoutsHero (+ Nova Ficha / Treino Livre)
                                                ├─ RoutineCard[] (Iniciar / Gerenciar)
                                                └─ RoutineDetailModal / CreateRoutineModal / CreateExerciseModal
```

---

## 3. Especificações Técnicas

### SPEC-WORKOUT-01: Utilitários de Domínio & CRUD Completo em `WorkoutContext`
- **Helpers puros** em `src/features/workout/utils/workoutFormatters.ts`:
  - `getRoutineSummary(routine)`: retorna `{ exerciseCount, totalSets }`.
  - `formatDuration(startedAtIso, nowMs?)`: formata tempo decorrido (`MM:SS` ou `HH:MM:SS`).
  - `stepWeightKg(current, delta)`: ajusta carga em incrementos (ex: `±2.5kg`), mínimo `0`.
  - `stepReps(current, delta)`: ajusta repetições inteiras (`±1`), mínimo `1`.
  - `computeExerciseProgress(logs, exerciseName, targetSets)`: retorna `{ completed, target, ratio, isDone }`.
  - `createFreeWorkoutRoutine(profileId?)`: cria uma ficha efêmera `"Treino Livre"` (`target_muscle: "Geral"`).
- **Persistência & Contexto**:
  - `LocalStorageService.deleteRoutine(routineId)` em `src/shared/services/storage.ts`.
  - `WorkoutContext` expõe:
    - `isSessionMinimized`, `minimizeWorkout()`, `resumeWorkout()`
    - `updateRoutine(routineId, { title, target_muscle })`
    - `deleteRoutine(routineId)`
    - `updateExerciseInRoutine(routineId, exerciseId, updates)`
    - `removeExerciseFromRoutine(routineId, exerciseId)`

### SPEC-WORKOUT-02: Hub Unificado `WorkoutsScreen` & Gestão de Fichas
- **Regra 60-30-10 & Paleta**: `slate-950` (60%), `slate-900` com borda `slate-800` (30%), `blue-600`/`blue-500` e `emerald-500`/`emerald-400` (10% exclusivo para CTAs e status ativo). Touch targets `>= 44px`.
- **`ActiveSessionResumeBanner`**: exibido no topo do hub quando `activeSession` está ativa e minimizada, com ponto pulsante verde, nome da rotina, pontos e botão `Retomar`.
- **`WorkoutsHero`**: título "Treinos", contagem de fichas/séries, botão primário `Nova Ficha` e botão secundário `Treino Livre`.
- **`RoutineCard`**: exibe badge de grupo muscular, título, resumo numérico (`X ex · Y séries` em `tabular-nums`), preview de até 3 exercícios com `séries × reps`, botão `Gerenciar` e CTA `Iniciar Treino`.
- **`RoutineDetailModal` + `RoutineExerciseRow`**: permite editar título/músculo da ficha, adicionar/editar/remover exercícios e excluir a ficha com confirmação.

### SPEC-WORKOUT-03: Cockpit `ActiveWorkoutScreen` (Mobile-First)
- **`ActiveWorkoutTop`**: remove `paddingTop: 50` fixo; usa `ChevronDown` para **Minimizar**, exibe nome da rotina, cronômetro da sessão (`tabular-nums`), BroPoints, ação secundária `Descartar` (com `Alert` de confirmação) e botão `Finalizar`.
- **`RestTimerBar` + `RestTimerRing`**: anel SVG em `tabular-nums`, mantido `< 100 LOC` por arquivo.
- **`ActiveExerciseTable`**: barra de progresso de séries do exercício, badge do último treino e tabela limpa com `tabular-nums`.
- **`SetRegisterForm`**: steppers táteis `-2.5 / +2.5` (carga) e `-1 / +1` (reps) ao lado do input numérico, disparo de `expo-haptics` ao registrar série, e estado de exercício concluído com opção de registrar série extra ou ir para o próximo exercício.

### SPEC-WORKOUT-04: Unificação de Navegação & Limpeza
- **`App.tsx`**: `TabType = 'home' | 'workout' | 'chilling' | 'history'`, barra inferior com 4 abas (`Home`, `Treinos` / `Em Treino`, `Chilling`, `Conquistas`).
- **`HomeScreen` & `QuickRoutinesList`**: remove `onNavigateToRoutines` redundante (direciona para `Treinos`) e alinha o visual dos cards ao mesmo padrão minimalista.
- **Remoção**: diretório `src/features/routines/` completamente removido após migração.

---

## 4. Plano de Testes (TDD Dual-Subagent)

Seguindo `~/.gemini/config/skills/tdd/SKILL.md`:
1. **Subagent 1 (Red-Green Vertical Tracer)** testa comportamento público por costura:
   - `workoutFormatters.test.ts` (formatadores, steppers, progresso, treino livre)
   - `WorkoutContext.crud.test.tsx` (CRUD de fichas/exercícios + minimizar/retomar sessão)
   - `WorkoutsHub.test.tsx` (`WorkoutsScreen`, `RoutineCard`, `RoutineDetailModal`, `ActiveSessionResumeBanner`)
   - `ActiveWorkoutCockpit.test.tsx` (`ActiveWorkoutScreen`, `ActiveWorkoutTop`, `SetRegisterForm` steppers + haptics, `ActiveExerciseTable`)
2. **Subagent 2 (Cyclomatic & Branch Auditor)** audita todos os ramos de decisão e valores limítrofes sob `describe("[Cyclomatic Coverage] ...", ...)`.

