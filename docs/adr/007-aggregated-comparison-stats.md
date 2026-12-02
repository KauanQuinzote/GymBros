# ADR 007: Comparação com o grupo e o app só por agregados

## Status
Aceito (Accepted)

## Contexto
A Evolução vai comparar o usuário com o seu grupo e com todos os usuários. Desde a migration `20261202000000_secure_community_rpcs`, o RLS de `workout_sessions` e `workout_logs` só deixa ver o próprio treino e o de quem divide comunidade. Calcular a referência "todos os usuários" no aparelho exigiria abrir esses dados, o que desfaz o isolamento por comunidade.

## Decisão

### 1. O banco agrega, o aparelho compara
- Uma RPC `get_comparison_stats` (`SECURITY DEFINER`, `search_path` vazio) calcula as métricas de cada perfil ativo e devolve **só** o número de pessoas e os decis (10% a 90%) de cada métrica, para o app e para a comunidade ativa.
- O valor do próprio usuário é calculado no aparelho, pelo domínio puro (`domain/comparison.ts`), com os mesmos dados locais da Evolução. O percentil é interpolado no aparelho a partir dos decis.

### 2. Mínimos de anonimato
- Referência "todos os usuários": cada métrica só sai com pelo menos 5 pessoas.
- Referência "seu grupo": pelo menos 3 pessoas ativas, e só para membro da comunidade.
- Os decis 0% e 100% (mínimo e máximo) não são enviados, porque cada um é o valor exato de uma pessoa.

### 3. Mesma definição nos dois lados
- As métricas estão definidas uma vez na spec (`documentation/evolution-comparison-spec.md`) e implementadas duas vezes: SQL na RPC e TypeScript no domínio. Os testes do domínio usam os mesmos casos de borda da spec.

## Consequências
- Positivas: nenhuma linha de treino de quem está fora do grupo sai do banco; a comparação funciona com o valor local mesmo offline.
- Negativas: a definição das métricas existe em dois lugares (SQL e TS) e precisa mudar junto. Há pequenas diferenças de fuso nos dias da sequência (local no aparelho, `America/Sao_Paulo` no banco).
