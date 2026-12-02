# Ticket 02: RPC agregada e repository

## Dependências

- Ticket 01 (as definições das métricas precisam bater com o domínio).

## Critérios de aceitação

- [x] Migration idempotente cria `get_comparison_stats(p_community_id UUID)` como `SECURITY DEFINER`, com `search_path` vazio, `EXECUTE` só para `authenticated`.
- [x] Devolve só `n` e decis por métrica; métrica com menos de 5 pessoas (app) ou 3 (grupo) volta `null`.
- [x] Grupo só para membro da comunidade; caso contrário, `community` volta `null`.
- [x] `ComparisonStatsRepository.load(communityId)` chama a RPC, valida com Zod e devolve um erro tipado sem lançar exceção.

## Testes Red

- `comparisonStatsRepository.test.ts`
