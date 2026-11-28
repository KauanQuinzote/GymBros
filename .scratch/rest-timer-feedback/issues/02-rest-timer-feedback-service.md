# Ticket 02: Implementar feedback de conclusao

## Dependencias

- Ticket 01: Persistir preferencias do timer.

## Objetivo

Criar um servico que reproduza o som existente e o haptic respeitando as preferencias.

## Criterios de aceitacao

- [x] O som usa `assets/sounds/taco-bell.wav`.
- [x] O haptic usa `Haptics.notificationAsync(Haptics.NotificationFeedbackType.Success)`.
- [x] Som desabilitado nao chama o player.
- [x] Haptic desabilitado nao chama a API de haptics.
- [x] Erros de audio ou haptic sao tratados sem interromper o app.

## Testes Red

- Som e haptic sao acionados com as duas preferencias habilitadas.
- Som desabilitado impede apenas o player.
- Haptic desabilitado impede apenas o haptic.
- Falha no audio nao impede o fluxo.
