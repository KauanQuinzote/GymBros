# Spec: Modalidades e Métricas Específicas de Cardio (Issue #10)

## Problema

O cardio era tratado de forma genérica, apenas por minutos. Faltavam modalidades com métricas próprias (distância, velocidade, pace, calorias e inclinação).

## Decisões

- Modalidades: Esteira (`treadmill`), Bicicleta Ergométrica (`bike`), Simulador de Escada (`stairmaster`), Corrida Externa (`outdoor_run`) e Elíptico (`elliptical`).
- Campos por modalidade (Factory), `*` = obrigatório:
  - Esteira: tempo*, velocidade*, inclinação*, distância, calorias. Distância é derivada de velocidade × tempo quando omitida.
  - Bicicleta: tempo*, distância, velocidade, calorias.
  - Escada: tempo*, calorias.
  - Corrida Externa: tempo*, distância*, calorias. Pace (m:ss/km) e velocidade média são calculados.
  - Elíptico: tempo*, distância, calorias.
- Inclinação 0% é válida. Os campos aceitam vírgula decimal.
- O cardio é registrado durante o treino ativo (bloco "Cardio" abaixo dos exercícios) e vale +10 Bro Points, igual a uma série.
- Ao finalizar, a sessão recebe `cardio_summary` (minutos, km, kcal, modalidades), exibido no modal de conclusão e no Histórico.
- `cardio_summary` é local: não é enviado para `workout_sessions`. As entradas ficam na tabela `cardio_logs`.
- IDs validados como string não vazia (sessões locais legadas podem não ser UUID).

## Contrato TypeScript

```typescript
export const CARDIO_MODALITIES = ['treadmill', 'bike', 'stairmaster', 'outdoor_run', 'elliptical'] as const;

export interface CardioLogEntry {
  id: string;
  workout_id: string;
  modality: CardioModality;
  duration_minutes: number;
  distance_km?: number;
  calories_burned?: number;
  avg_speed_kmh?: number;
  incline_percentage?: number;
  pace_min_km?: string;
}

logCardio(modality: CardioModality, values: CardioMetricValues): Promise<boolean>;
finishWorkout(): Promise<{ broPointsEarned: number; cardioSummary?: CardioSessionSummary }>;
```

## Arquitetura

- Domínio + Factory: `src/features/workout/domain/cardio.ts` (`CardioMetricFactory`, schemas Zod)
- Serviço: `src/features/workout/services/cardioService.ts` (pace, validação, montagem, resumo, descrições)
- Componentes: `CardioTypeSelector` (chips Lucide), `CardioMetricsInputGrid`, `CardioLogModal`, `CardioSessionSection`
- Integração: `WorkoutContext` (`cardioLogs`, `logCardio`), `WorkoutFinishModal`, `history/SessionsHistoryList`
- Persistência: AsyncStorage `@gymbros_cardio_<sessionId>` e tabela `cardio_logs` (migration `20261129010000_create_cardio_logs.sql`)

## Testes TDD

- `should format outdoor run pace correctly given distance and time`
- `should validate required metrics for treadmill modality`
- Interface dinâmica por modalidade, registro pela tela, resumo no histórico
