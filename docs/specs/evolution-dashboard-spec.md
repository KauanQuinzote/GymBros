# Spec: Dashboard de Evolução (Issue #13)

## Problema

O app registra séries, mas não devolve nada ao usuário sobre progresso. A tela precisa responder duas perguntas, sem números soltos:

1. **Estou ficando mais forte?** (1RM estimado por exercício, recordes)
2. **Estou treinando o suficiente?** (constância, séries por grupo muscular)

## Decisões

- Nova aba **Evolução** (`DashboardScreen`) entre Treinos e Chilling. Conquistas e histórico continuam na aba Conquistas.
- Filtro de período: 1M, 3M (padrão), 6M, 1A, Tudo. Treinos e volume comparam com o período anterior de mesma duração.
- Só séries de trabalho contam: aquecimento e feeder ficam fora de volume, 1RM e recordes (usa `WorkoutCalculatorService` da #9).
- 1RM estimado pela fórmula de Epley; drop-set usa só o top set.
- **Recorde** = série que supera o melhor 1RM estimado anterior do exercício. A primeira vez é linha de base, não recorde. Substitui a heurística `is_pr` (carga ≥ 100 kg) para fins de análise.
- **Status de progressão** do exercício selecionado, sempre com uma ação:
  - menos de 3 sessões → quantas faltam para mostrar tendência;
  - sem novo melhor há 3+ semanas e com 2+ sessões depois dele → platô, com sugestão de +2,5 kg ou +1 rep;
  - caso contrário → subindo, com a variação no período.
- **Constância**: barras por semana (1M/3M) ou por mês (6M/1A/Tudo), com a média tracejada.
- **Séries por músculo (7 dias)**: séries de trabalho por `targetMuscle` das fichas, com marca em 10 séries semanais (Schoenfeld, Ogborn & Krieger, 2017). Exercícios fora das fichas vão para "Outros".
- Fora de escopo, de propósito: calorias, gráficos de pizza, ranking dentro da tela e qualquer número sem decisão associada.
- Fonte de dados: AsyncStorage (sessões concluídas do usuário + logs + fichas), memoizado por `WorkoutAnalyticsRepository`. A RPC `get_user_workout_analytics` sugerida na issue fica para quando o histórico precisar vir do Supabase (multi-dispositivo); hoje os logs completos estão no aparelho.

## Arquitetura

- Domínio (puro, testado): `src/features/workout/domain/analytics.ts`
- Repository: `src/features/workout/services/workoutAnalyticsRepository.ts`
- Hook: `src/features/dashboard/hooks/useEvolutionDashboard.ts`
- UI: `src/features/dashboard/screens/DashboardScreen.tsx` e `components/evolution/` (`PeriodFilter`, `EvolutionKpis`, `ProgressionCard`, `LineChart`, `RecordsList`, `ConsistencyCard`, `BarChart`, `MuscleSetsCard`)
- Compartilhado: `src/shared/components/SectionHeader.tsx`
- Gráficos em `react-native-svg` (já no projeto); mock global em `__mocks__/react-native-svg.js`.

## Testes TDD

- `should calculate 1RM correctly using Epley formula (weight * (1 + reps/30))`
- `should aggregate monthly volume accurately from raw workout logs`
- Série de sobrecarga, status de progressão, recordes, frequência, séries por músculo, ranking de exercícios
- Repository (filtro por usuário, memoização), formatadores pt-BR, tela (vazio, platô, troca de exercício, recordes, período)
