# Notificações Nativas de Início de Treino

## Objetivo
Completar a issue #15, notificando o usuário no sistema operacional quando um Bro da comunidade ativa inicia um treino e levando-o ao status desse treino ao tocar na notificação.

## Estado atual
O projeto já possui uma implementação parcial:
- Canal Android `gymbros_workouts`.
- Serviço compartilhado `NotificationService`.
- Escuta de `workout_sessions` no `WorkoutContext`.
- Filtro para não notificar o próprio usuário ou membros fora da comunidade ativa.
- Testes unitários do texto e da inicialização.

Os gaps principais são o modal explicativo antes da solicitação de permissão, o contrato completo de payload e a resposta ao toque.

## Decisões alinhadas
- Mostrar explicação em modal antes de chamar o prompt nativo de permissão.
- Ao tocar na notificação, abrir o status do treino do Bro.
- Quando o treino já estiver concluído ou não puder ser encontrado, abrir a central de treinos.
- Manter o texto da notificação sem emojis.
- Reutilizar `workout_sessions` e Supabase Realtime; não criar tabela nova.

## Fluxo funcional
1. Na primeira inicialização elegível, o app mostra o modal de explicação das notificações.
2. O usuário aceita ou rejeita a explicação.
3. Se aceitar, o app configura o canal Android e solicita permissão.
4. O app persiste localmente que o modal já foi exibido.
5. Outro Bro da comunidade ativa insere uma sessão com `status = in_progress`.
6. Supabase Realtime entrega o evento ao usuário atual.
7. `NotificationService` agenda uma notificação local com título, corpo e dados de navegação.
8. Ao tocar na notificação, o app extrai `target_user_id`, `route` e `type`.
9. O app abre o status do treino ativo desse Bro ou usa o fallback configurado.

## Contrato de dados
```typescript
export type SystemNotificationType =
  | 'WORKOUT_STARTED'
  | 'BRO_NUDGE'
  | 'CHALLENGE_RECEIVED';

export interface SystemNotificationPayload {
  title: string;
  body: string;
  data: {
    type: SystemNotificationType;
    target_user_id: string;
    route: 'WORKOUT_STATUS' | 'WORKOUTS' | 'HOME';
  };
}
```

As notificações de início de treino devem informar:
- `type`: `WORKOUT_STARTED`
- `target_user_id`: usuário que iniciou o treino
- `route`: `WORKOUT_STATUS`

## Arquitetura
- Manter o adapter em `src/shared/services/notifications.ts`.
- Reutilizar `shouldNotifyWorkoutStart` em `src/features/workout/domain/`.
- Passar destino e dados de navegação pelo payload da notificação.
- Centralizar a resposta ao toque no nível da aplicação ou em um serviço compartilhado.
- A tela de status pode reutilizar o estado observado em `partnerActiveSession`.
- Não consultar diretamente arquivos internos de uma feature fora da API pública.

## Estado da permissão
- Web: operação no-op.
- Permissão já concedida: não solicitar novamente.
- Permissão negada: não solicitar automaticamente em todas as inicializações.
- Modal já decidido: não mostrar novamente até alteração de política futura.
- Falha nativa: registrar aviso e manter o app funcional.

## Navegação
- Ao abrir por notificação em primeiro plano: mudar para a aba relevante.
- Ao abrir por notificação quando o app estava encerrado: garantir que o provider carregue os dados antes da navegação.
- Se `target_user_id` não tiver sessão ativa, não abrir treino fictício.
- Fallback: central de treinos.

## Testes
- Não solicitar permissão antes da confirmação do modal.
- Persistir decisão exibida.
- Solicitar permissão uma vez após confirmação.
- Não solicitar novamente quando já concedida.
- Agendar payload completo para início de treino.
- Não agendar para o próprio usuário.
- Não agendar fora da comunidade ativa.
- Responder ao toque com `WORKOUT_STARTED`.
- Navegar para o status do Bro informado.
- Navegar para central de treinos como fallback.
- Não executar lógica em Web.

## Fora de escopo
- Push remoto/APNs/FCM.
- Token de dispositivo no Supabase.
- Edge Function de envio push.
- Notificações remotas com app completamente encerrado.
