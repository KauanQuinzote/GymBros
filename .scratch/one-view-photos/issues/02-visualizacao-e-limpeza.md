# 02 - Visualização única e limpeza

## Objetivo
Entregar visualização única e limpeza para a issue #14, conforme a [especificação](../../../documentation/one-view-photos-spec.md).

## Dependências
Ticket 01. Requer envio confirmado e aviso persistente.

## Critérios de aceitação
- [ ] A reserva atômica permite somente uma abertura válida, inclusive em dois aparelhos. A URL temporária é concedida apenas à sessão vencedora.
- [ ] O prazo usa o relógio do servidor e nunca ultrapassa 10 segundos após a abertura. A interface esconde a foto ao fechar, navegar para trás, ir para segundo plano ou atingir o prazo.
- [ ] A confirmação do consumo é idempotente. Se o app cair ou perder conexão, o servidor encerra a abertura vencida e bloqueia nova visualização.
- [ ] O objeto individual é removido ao consumir. A limpeza programada preserva fotos enviadas e ainda não abertas, recolhe uploads incompletos após 24 horas e repete exclusões que falharem.

## Testes
Começar com um teste de abertura concorrente. Usar relógio controlado para o limite de exibição de 10 segundos e a permanência de fotos enviadas e não abertas após 24 horas, além de testar fechamento antecipado, perda de conexão e falha de exclusão.

Executar o ciclo Red → Green → Refactor e revisar os critérios antes de fechar o ticket.
