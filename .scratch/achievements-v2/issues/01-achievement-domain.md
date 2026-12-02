# Ticket 01: Domínio de conquistas (catálogo, estatísticas e regras)

## Dependências

Nenhuma.

## Critérios de aceitação

- [x] Schemas Zod da issue #18 (`AchievementSchema`, categorias) com `metric`, `track_id`, `tier`.
- [x] Catálogo com 50+ conquistas geradas a partir das trilhas da spec.
- [x] `computeAchievementStats`: função pura sobre sessões, logs, fichas e provocações; só séries de trabalho.
- [x] Specification Pattern: `evaluateAchievements` devolve progresso e desbloqueio de cada conquista.

## Testes Red

- `achievementCatalog.test.ts`, `achievementStats.test.ts`, `achievementRules.test.ts`
