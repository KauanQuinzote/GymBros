# Ticket 01: Domínio de conquistas (catálogo, estatísticas e regras)

## Dependências

Nenhuma.

## Critérios de aceitação

- [ ] Schemas Zod da issue #18 (`AchievementSchema`, categorias) com `metric`, `track_id`, `tier`.
- [ ] Catálogo com 50+ conquistas geradas a partir das trilhas da spec.
- [ ] `computeAchievementStats`: função pura sobre sessões, logs, fichas e provocações; só séries de trabalho.
- [ ] Specification Pattern: `evaluateAchievements` devolve progresso e desbloqueio de cada conquista.

## Testes Red

- `achievementCatalog.test.ts`, `achievementStats.test.ts`, `achievementRules.test.ts`
