# Especificação técnica — Fotos de visualização única

Issue #14 · Branch `feature/one-view-photos` · Proposta para revisão

## Fluxo e critérios de aceite

1. A pessoa remetente escolhe um bro ou uma comunidade da qual faz parte. O app abre a câmera como fluxo principal e oferece a galeria como alternativa, inclusive se a permissão de câmera for negada. A pessoa pode revisar, cancelar ou confirmar o envio. O web oferece a opção de selecionar arquivo quando a captura nativa estiver indisponível.
2. O app mostra o envio como concluído após confirmar o arquivo e as entregas no servidor. Cada destinatário recebe um aviso persistente dentro do app e, se habilitado, um push. O push abre o aviso correspondente, onde a pessoa toca explicitamente em “Abrir foto”. O corpo e os dados do push não incluem imagem nem URL da mídia.
3. A tela exibe a foto uma vez, por até 10 segundos, com contagem regressiva circular e botão “Fechar”. Fechar pelo botão ou pela navegação consome a visualização. Ao atingir o prazo, a tela esconde a foto e registra o consumo. Se o app for para segundo plano, a foto é ocultada e a abertura é encerrada. Acessos simultâneos em dois aparelhos resultam em uma única abertura.
4. No envio à comunidade, a proposta é registrar uma entrega para cada membro elegível no momento do envio, excluindo quem enviou. Novos membros não recebem a foto retroativamente. Um membro removido perde acesso. O consumo de um membro preserva as entregas dos demais.
5. No envio individual, remover o objeto do Storage assim que o consumo for registrado. No envio à comunidade, remover o objeto depois que houver consumo e não restarem entregas disponíveis ou visualizações ativas. Fotos enviadas e ainda não abertas permanecem disponíveis, sem prazo de 24 horas.

## Arquitetura e persistência

- Manter a feature em `src/features/one-view-photos/`, com API pública em `index.ts`. Usar um adaptador para `expo-camera` e `expo-image-picker`, com contratos Zod na fronteira. Integrar navegação e avisos pela API pública. Manter `OneViewCameraModal.tsx` e `OneViewViewerScreen.tsx` abaixo de 100 linhas cada, com componentes compartilhados de UI e ícones Lucide, conforme `docs/DESIGN.md`.
- Guardar um registro de mídia com `id`, `sender_id`, `community_id` opcional, `storage_path` e `expires_at`. Guardar uma entrega única por par mídia/destinatário, com `recipient_id`, instante de abertura, prazo da abertura e `viewed_at` anulável. Expor `one_view: true` nos metadados de entrega. Validar a pessoa autenticada, o destinatário e a associação à comunidade no servidor.
- Usar o bucket privado `one-view-media`. Autorizar upload somente para o caminho reservado ao remetente, validar formato e tamanho no servidor e disponibilizar o aviso apenas após a confirmação do objeto. Uma chave de envio idempotente evita entregas duplicadas em novas tentativas. Objetos de envios incompletos entram na limpeza programada.
- Ao abrir, reservar atomicamente a entrega se ela estiver disponível, pertencer ao usuário e estiver dentro do prazo. O servidor concede acesso temporário somente à abertura que venceu a reserva, limitado a 10 segundos após a abertura. A interface usa esse prazo para encerrar a tela e desabilita persistência em cache. A confirmação do consumo é idempotente. Se o app falhar ou perder conexão, o prazo do servidor encerra a abertura e impede reabertura.
- Aplicar RLS aos metadados e manter o acesso à mídia sob controle do servidor. O cliente não compartilha credenciais administrativas. Uma tarefa agendada chama a Edge Function de limpeza para finalizar aberturas vencidas, descartar uploads incompletos e repetir exclusões que falharam. O estado da entrega bloqueia novos acessos mesmo enquanto a exclusão física está pendente.
- Reaproveitar permissões e tratamento de navegação do `NotificationService`. O código inspecionado usa notificações locais. O push remoto da feature requer registro de tokens Expo por dispositivo e envio no servidor após persistir as entregas, com deduplicação por evento e descarte de tokens inválidos. A leitura do aviso dentro do app funciona mesmo com push desativado ou indisponível.

## Testes e sequência

1. **Envio individual de ponta a ponta** — Jest para o adaptador e o serviço, React Native Testing Library para captura, alternativa pela galeria, cancelamento e confirmação. Verificar visibilidade do aviso, permissões de mídia, isolamento por usuário e reenvio sem duplicação.
2. **Visualização e limpeza** — Testar abertura simultânea, URL temporária, bloqueio de reabertura, fechamento antecipado, limite de 10 segundos, segundo plano, falha do cliente, permanência da foto não aberta após 24 horas e exclusão com nova tentativa.
3. **Comunidade** — Testar exclusão do remetente, entrada e saída de membros, consumo independente e exclusão física quando a última entrega elegível terminar.
4. **Push remoto** — Testar envio apenas após persistência, destinatários corretos, abertura do aviso sem consumir a foto, permissões negadas e tokens inválidos. Validar Android e iOS em builds com suporte a push.

Para cada etapa, escrever primeiro o teste que falha, implementar o mínimo para passar e refatorar. Após aprovação desta especificação, detalhar os tickets em `.scratch/one-view-photos/issues/` com dependências e critérios de aceite. Revisar a implementação contra as regras do projeto e os cenários acima.

## Ativação da limpeza no ambiente de teste

A migration de limpeza registra uma chamada ao Supabase Cron a cada minuto. Para ativá-la depois de publicar a função `one-view-photo-cleanup` no ambiente de teste, cadastrar a URL do projeto no Vault com o nome `one_view_project_url`. Cadastrar um segredo aleatório dedicado no Vault com o nome `one_view_cleanup_secret` e o mesmo valor nas Edge Functions com o nome `ONE_VIEW_CLEANUP_SECRET`. Enquanto essas entradas do Vault estiverem ausentes, a tarefa agendada não faz chamadas. Manter os valores fora do repositório e das variáveis públicas do Expo.

Verificar no ambiente de teste que um objeto ativo permanece disponível, uma abertura abandonada é encerrada no servidor, fotos não abertas permanecem disponíveis após 24 horas e uploads incompletos são removidos e uma falha de exclusão é recuperada na rodada seguinte.
