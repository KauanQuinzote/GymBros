# 03 - Navegação ao Tocar na Notificação

## Objetivo
Levar o usuário ao treino ativo do Bro ao tocar em uma notificação.

## Dependências
- Tickets 01 e 02 concluídos.

## Implementação
- Registrar listener de resposta no serviço de notificações.
- Extrair e validar `SystemNotificationPayload.data`.
- Criar callback de navegação no nível da app.
- Navegar para o status do treino do usuário informado.
- Usar central de treinos como fallback.
- Cobrir app aberto e app inicializado a partir da resposta.

## Critérios de aceitação
- [x] Resposta com `WORKOUT_STARTED` leva ao status correto.
- [x] Payload desconhecido não provoca navegação inválida.
- [x] Sessão inexistente usa fallback.
- [x] Resposta após encerramento aguarda providers necessários.
- [x] Remoção do listener ocorre no teardown.

## Testes
- Listener navega para status ativo.
- Listener usa fallback sem sessão.
- Payload inválido é ignorado.
- Resposta capturada na inicialização funciona após montagem dos providers.
