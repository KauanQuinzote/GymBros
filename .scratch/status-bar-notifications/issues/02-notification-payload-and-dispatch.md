# 02 - Payload e Disparo

## Objetivo
Completar o payload de notificações de início de treino e manter o disparo filtrado.

## Dependências
- Ticket 01 concluído.

## Implementação
- Adicionar schema Zod para `SystemNotificationPayload`.
- Incluir `target_user_id` e `route` no payload.
- Criar payload para `WORKOUT_STARTED`.
- Manter filtro de comunidade e exclusão do próprio usuário.
- Evitar duplicação por `INSERT` processado mais de uma vez.
- Preservar fallback gracioso em Web e falhas nativas.

## Critérios de aceitação
- [x] Payload contém tipo, usuário alvo e rota.
- [x] Payload inválido é rejeitado.
- [x] Corpo mantém o formato `<Bro> acabou de iniciar o treino de <Rotina>.`
- [x] Não notifica o próprio usuário.
- [x] Não notifica membro fora da comunidade ativa.
- [x] Notificação não usa emojis.

## Testes
- Validação Zod.
- Texto e dados agendados.
- Repetição não cria duplicação de payload.
- Membro fora da comunidade não dispara.
