# Ticket 04: Unificação da Navegação (4 Abas) & Remoção de src/features/routines

- **Spec Relacionada**: [workout-unification-spec.md](file:///home/kauan/Documentos/MyBroth/documentation/workout-unification-spec.md)
- **Status**: Done
- **Bloqueado por**: Ticket 02, Ticket 03

## Descrição
Atualizar `App.tsx` para 4 abas (`Home`, `Treinos`/`Em Treino`, `Chilling`, `Conquistas`), atualizar `HomeScreen.tsx` e `QuickRoutinesList.tsx`, registrar novos ícones em `iconInterop.ts`, remover `src/features/routines/` e rodar revisão de código + suíte completa de testes.

## Critérios de Aceitação
- [x] `App.tsx` renderiza 4 abas e respeita `isSessionMinimized`.
- [x] `src/features/routines/` removida sem imports quebrados.
- [x] `npx jest` e `npx tsc --noEmit` passam 100%.
- [x] Revisão de código (`/code-review` Standards + Spec) aprovada.

