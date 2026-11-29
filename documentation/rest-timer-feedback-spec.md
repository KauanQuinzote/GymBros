# Spec: Feedback ao Finalizar Timer de Descanso

## Problema

Ao atingir zero, o timer de descanso não informa o usuário por som ou vibração. Isso pode fazer o usuário perder o início da próxima série.

## Decisões confirmadas

- Reutilizar `assets/sounds/taco-bell.wav` como feedback sonoro.
- Persistir preferências locais de som e vibração.
- Não criar tela de configurações nesta entrega.
- Os valores padrão serão som habilitado e vibração habilitada.
- Manter os controles atuais do timer: adicionar 30 segundos e reiniciar.
- Não alterar o comportamento visual existente do `RestTimerBar`.

## Comportamento

Quando o timer estiver em execução e chegar a zero:

1. O estado do timer passa para `COMPLETED`.
2. O haptic dispara uma vez com `NotificationFeedbackType.Success`, caso esteja habilitado.
3. O efeito sonoro existente toca uma vez, caso esteja habilitado.
4. O feedback não dispara novamente em re-renders ou atualizações da preferência.
5. Reiniciar o timer habilita novamente o disparo futuro.

## Contrato TypeScript

```typescript
export interface RestTimerSettings {
  soundEnabled: boolean;
  hapticsEnabled: boolean;
  defaultRestDuration: number;
}

export const DEFAULT_REST_TIMER_SETTINGS: RestTimerSettings = {
  soundEnabled: true,
  hapticsEnabled: true,
  defaultRestDuration: 60,
};
```

## Persistência

- A chave local será `@gymbros_rest_timer_settings`.
- Leituras devem aplicar defaults para campos ausentes.
- Falhas de leitura devem usar os defaults sem bloquear o timer.
- Falhas de escrita devem ser propagadas ao chamador.

## Arquitetura

- Feature: `src/features/workout`
- Persistência compartilhada: `src/shared/services/storage.ts`
- Serviço de áudio e haptic: `src/features/workout/services/restTimerFeedback.ts`
- Integração: `WorkoutContext`
- Componente visual: `RestTimerBar` permanece responsável apenas pela apresentação

## Testes TDD

- Deve reproduzir som e haptic ao concluir o timer.
- Não deve reproduzir som quando `soundEnabled` é falso.
- Não deve reproduzir haptic quando `hapticsEnabled` é falso.
- Não deve reproduzir feedback duas vezes no mesmo ciclo.
- Deve permitir novo disparo após reiniciar o timer.
- Deve carregar preferências persistidas e aplicar defaults.

## Fora de escopo

- Criar tela ou seção de configurações.
- Adicionar pausa, retomada ou botão de pular.
- Criar ou adicionar novo arquivo de áudio.
- Persistir estado do timer entre sessões.
