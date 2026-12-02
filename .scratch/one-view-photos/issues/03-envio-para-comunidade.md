# 03 - Envio para comunidade

## Objetivo
Entregar envio para comunidade para a issue #14, conforme a [especificação](../../../documentation/one-view-photos-spec.md).

## Dependências
Tickets 01 e 02. Requer entregas individuais e consumo por entrega.

## Critérios de aceitação
- [ ] Somente membros atuais podem enviar à comunidade. O servidor registra uma entrega por membro elegível e exclui o remetente.
- [ ] Membros que entrarem depois não recebem a foto. Membros removidos perdem a possibilidade de abrir; o acesso temporário deve respeitar a regra de associação definida no servidor.
- [ ] Cada membro tem sua própria abertura. O primeiro consumo preserva a foto para quem ainda pode abrir.
- [ ] O objeto compartilhado é removido depois que houver consumo e não restar nenhuma entrega disponível ou abertura ativa.

## Testes
Começar com dois destinatários para a mesma mídia. Cobrir duplicação, entrada e remoção de membros, concorrência entre aberturas e corrida entre consumo e limpeza.

Executar o ciclo Red → Green → Refactor e revisar os critérios antes de fechar o ticket.
