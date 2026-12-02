# Spec: Evolução comparada com o grupo e com o app

## Problema

A tela de Evolução responde "estou ficando mais forte?" olhando só para o próprio histórico. Falta a referência que dá sentido ao número: **eu treino muito ou pouco perto do meu grupo e de quem usa o app?** O GymBros vende pressão social, então a comparação é natural, mas nunca pode expor o treino individual de quem não está no seu grupo.

## Decisões

- Alternador no topo da Evolução: **Meu progresso** (tela atual, sem mudanças) e **Comparar** (nova).
- Janela fixa: **últimas 4 semanas (28 dias)**, exceto as sequências: a atual termina hoje ou ontem e a maior olha o histórico todo. O filtro de período da Evolução não vale para a comparação.
- Duas referências, lado a lado em cada métrica:
  - **Seu grupo**: membros da comunidade ativa.
  - **Todos os usuários**: todos os perfis do app.
- Só entra na referência quem está **ativo**: pelo menos 1 treino concluído nos últimos 28 dias.
- Cada métrica mostra o seu valor, a mediana do grupo, a mediana do app, a faixa típica do app (10% a 90%) e o seu percentil ("mais que 72% do app").

### Métricas

| Métrica | Definição | Quem entra |
|---|---|---|
| Treinos por semana | treinos concluídos nos 28 dias ÷ 4 | ativos |
| Duração média | média de `ended_at - started_at`, só treinos de 5 a 240 min | ativos com duração válida |
| Séries por treino | média de séries de trabalho (sem aquecimento e feeder) por treino com pelo menos 1 série | ativos com séries |
| Evolução em pernas | mediana, entre os exercícios de perna feitos nas duas janelas, da variação % do melhor 1RM estimado (Epley) dos últimos 28 dias contra os 28 anteriores | ativos com perna nas duas janelas |
| Sequência atual | dias seguidos com treino concluído terminando hoje ou ontem; 0 se a sequência quebrou (mesma regra do perfil) | ativos |
| Maior sequência | maior número de dias seguidos com treino concluído, no histórico todo | ativos |
| Tempo de cardio | soma de `duration_minutes` do cardio nos 28 dias | ativos com cardio > 0 |

- Exercício de perna: grupo muscular da ficha (`targetMuscle` do exercício ou `target_muscle` da ficha) que casa com `perna|quadr|posterior|glút|panturr|coxa`, o mesmo critério das conquistas.
- Carga acima de 500 kg é descartada como erro de digitação, como nas conquistas.

### Privacidade

- A comparação vem de uma RPC `get_comparison_stats` (`SECURITY DEFINER`) que devolve **só agregados**: número de pessoas e os decis (10% a 90%) de cada métrica. Nenhuma linha individual sai do banco.
- **Todos os usuários**: a métrica só aparece com pelo menos **5** pessoas na referência.
- **Seu grupo**: pelo menos **3** pessoas ativas, e só para quem é membro (`is_current_member_of_community`). Membros já se veem pelas regras de RLS de `workout_sessions`.
- Abaixo do mínimo, a referência mostra "Poucos bros ativos para comparar" em vez de um número.

### Onde vem cada número

- **O seu valor** é calculado no aparelho, com os mesmos dados da Evolução (local-first, funciona offline).
- **As referências** vêm do Supabase. Sem conexão, sem Supabase configurado ou com erro, a aba mostra o seu valor e um aviso com a opção "Tentar de novo".
- O percentil é interpolado entre os decis no aparelho. Abaixo do 10% ou acima do 90%, o texto vira "entre os 10% que menos..." ou "entre os 10% que mais...".
- Os dias da sequência usam o fuso local no aparelho e `America/Sao_Paulo` no banco.

## Arquitetura

- Domínio puro: `src/features/workout/domain/comparison.ts`, com as métricas do usuário, o percentil por decis e o texto de cada linha.
- Repository: `src/features/workout/services/comparisonStatsRepository.ts`, que chama a RPC e valida a resposta com Zod.
- Banco: `supabase/migrations/20261202150000_create_comparison_stats_rpc.sql`, idempotente.
- Hook: `src/features/dashboard/hooks/useComparison.ts`.
- UI: `EvolutionModeToggle`, `ComparisonView` e `components/comparison/` (`ComparisonHeader`, `ComparisonMetricRow`, `DistributionBar`). A tela de Evolução atual vira `EvolutionProgressView`.

## Fora de escopo

- Ranking com nomes (já existe no placar).
- Comparar por idade, peso ou sexo (o app não tem esses dados).
- Histórico da comparação ao longo do tempo.
