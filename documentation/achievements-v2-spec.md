# Conquistas v2 (issue #18)

## Objetivo
Trocar as 4 conquistas fixas da aba Conquistas por um catálogo tipado com mais de 50 conquistas,
desbloqueio automático, recompensa em Bro Points e uma celebração ao desbloquear.

## Decisões
- **Trilhas com níveis.** A maioria das conquistas pertence a uma trilha (ex.: "Peso Pesado") com
  níveis crescentes. A tela mostra um cartão por trilha com o nível atual; o catálogo conta cada
  nível como uma conquista (71 no total).
- **Categorias da issue:** `strength`, `consistency`, `cardio`, `challenges`, `social`.
  Técnicas (drop-set, bi-set) e conquistas especiais ficam em `challenges`.
- **Recompensa por nível:** 10, 25, 50, 100, 150, 200 pts (nível 1 a 6). Avulsas valem 50.
  Um treino completo rende cerca de 160 pts, então a conquista é bônus, não domina o placar.
- **Avaliação a partir do histórico, ao concluir o treino.** O motor recalcula as estatísticas a
  partir das sessões concluídas e seus logs. Nada é avaliado série a série, então apagar e refazer
  séries ou registrar uma carga e apagá-la não desbloqueia nada.
- **Só séries de trabalho contam.** Aquecimento e feeder ficam fora de carga, séries, volume e
  recordes (mesma regra do #45 e da Evolução). Cargas acima de 500 kg são ignoradas.
- **Cálculo inicial sem pontos.** Na primeira avaliação de um perfil, tudo que o histórico já
  merece é marcado como desbloqueado sem pontos e sem celebração; a tela avisa quantas eram.
- **Conquista desbloqueada não volta a bloquear.** Streak e semanas usam o melhor valor histórico.
- **Pontos uma única vez.** O desbloqueio é salvo antes de creditar os pontos; reprocessar não
  credita de novo.
- **Estado local por perfil** (AsyncStorage). Sincronizar com o Supabase fica para outra issue.
- **Sem Comeback:** premiaria quem para de treinar.

## Catálogo
| Categoria | Trilha | Métrica | Níveis |
|---|---|---|---|
| strength | Peso Pesado | maior carga numa série de trabalho (kg) | 40 · 60 · 80 · 100 · 140 |
| strength | Operário | séries de trabalho registradas | 50 · 250 · 1000 · 2500 |
| strength | Quebra-Recordes | recordes pessoais (1RM estimado) | 1 · 10 · 25 · 50 · 100 |
| strength | Tonelada | maior volume num único treino (kg) | 2500 · 5000 · 10000 · 15000 |
| consistency | Frequentador | treinos concluídos | 1 · 10 · 25 · 50 · 100 (Century Club) · 250 |
| consistency | Sequência | maior sequência de dias seguidos | 3 · 7 · 14 · 30 · 60 · 100 |
| consistency | Semana Perfeita | semanas com 4+ treinos | 1 · 4 · 12 · 26 |
| consistency | Leg Day | maior sequência de semanas com perna | 2 · 4 · 8 · 12 |
| cardio | Cardio em Dia | treinos com cardio | 1 · 10 · 25 · 50 |
| cardio | Maratonista | km de cardio acumulados | 10 · 42 · 100 · 250 |
| cardio | Fôlego | minutos de cardio acumulados | 60 · 300 · 1000 · 3000 |
| challenges | Drop-set Master | drop-sets registrados | 1 · 10 · 50 |
| challenges | Bi-set Master | bi-sets registrados | 1 · 10 · 50 |
| challenges | Fim de Semana | treinos no sábado ou domingo | 5 · 20 |
| challenges | Madrugador (secreta) | treinos começados antes das 6h | 1 · 10 |
| challenges | Coruja (secreta) | treinos começados a partir das 22h | 1 · 10 |
| challenges | Triplo PR (secreta, avulsa) | recordes em 3 exercícios no mesmo treino | 1 |
| challenges | Iron Bro (secreta, avulsa) | supino com 100 kg ou mais | 1 |
| social | Provocador | bros diferentes provocados | 1 · 3 · 5 · 10 |
| social | Presença Social | dias com provocação enviada | 3 · 15 · 50 |

Provocar várias vezes o mesmo bro no mesmo dia não acelera nada: contam bros distintos e dias
distintos. Broadcast (`ALL`) não conta como bro.

## Arquitetura (`src/features/gamification/`)
- `domain/achievements/types.ts`: schemas Zod (`AchievementSchema` da issue + `metric`, `track_id`, `tier`).
- `domain/achievements/catalog.ts`: catálogo gerado a partir das trilhas, validado no carregamento.
- `domain/achievements/stats.ts`: `computeAchievementStats(input)`, função pura sobre o histórico.
- `domain/achievements/rules.ts`: Specification Pattern; cada conquista é uma especificação
  `metric >= required_progress`; `evaluateAchievements(stats, unlocked)` devolve progresso e status.
- `repositories/AchievementStateRepository.ts`: estado por perfil no AsyncStorage.
- `services/AchievementService.ts`: carrega o histórico, avalia, salva desbloqueios em fila por
  perfil, credita pontos e avisa a UI (assinatura de eventos).
- Integração: `WorkoutContext.finishWorkout` e `ChillingContext.sendNudge`.

## UI
- Aba Conquistas: topo com nível do bro e anel de progresso, "Quase lá" (3 mais próximas),
  abas por categoria com cartões de trilha, folha de detalhe. Secretas bloqueadas aparecem como "???".
- Celebração em tela cheia (Animated + expo-haptics, sem módulo nativo novo), carrossel quando há
  mais de uma, segurada enquanto o modal de fim de treino está aberto.
- Modal de fim de treino: "N novas conquistas" e a próxima conquista mais perto.
- Componentes do design v2 (`Text` de `shared/components/ui`), ícones lucide, sem emojis, < 100 LOC.

## Testes
- Catálogo: 50+ itens, ids únicos, recompensa positiva, níveis crescentes por trilha.
- Estatísticas: aquecimento/feeder fora, recordes, volume, sequências, semanas, cardio, nudges.
- Regras: "Century Club" com 100 treinos; "Iron Bro" com supino de 100 kg ou mais.
- Serviço: cálculo inicial sem pontos, pontos uma vez só, isolamento por perfil, reprocessamento.
- Integração: concluir treino e enviar provocação desbloqueiam e creditam.
- UI: tela por categoria, secretas, celebração e carrossel.

## Fora do escopo
Sincronização no Supabase, feed social de conquistas, compartilhar imagem (exige módulo nativo).
