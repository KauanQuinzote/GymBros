# Ticket 01: Domínio da comparação

## Dependências

Nenhuma.

## Critérios de aceitação

- [x] `computeComparisonMetrics(sessions, routines, now)` calcula as 7 métricas da spec a partir das sessões concluídas, e devolve `null` na métrica em que o usuário não entra na referência.
- [x] Aquecimento e feeder ficam fora de séries e 1RM; carga acima de 500 kg é ignorada.
- [x] `percentileFromDeciles(value, deciles)` interpola entre os decis e satura em 5 e 95 fora da faixa.
- [x] `buildComparisonRows(me, population, community)` monta o texto de cada linha, respeitando referência ausente.

## Testes Red

- `comparison.test.ts`
