# 01 - Envio individual e aviso no app

## Objetivo
Entregar envio individual e aviso no app para a issue #14, conforme a [especificação](../../../documentation/one-view-photos-spec.md).

## Dependências
Nenhuma. É a primeira entrega da feature.

## Critérios de aceitação
- [ ] A câmera abre por padrão. A galeria funciona como alternativa quando a câmera falha ou a permissão é negada. O web oferece seleção de arquivo.
- [ ] O remetente pode revisar e cancelar antes de enviar. A confirmação só aparece após persistir o objeto privado e a entrega com one_view: true.
- [ ] Apenas o destinatário autorizado recebe o aviso no app. O aviso persiste após reiniciar o app e a tela valida a sessão antes de carregar os dados.
- [ ] Repetir uma confirmação após falha de rede preserva uma única entrega. Upload incompleto não gera aviso e fica elegível para limpeza.

## Testes
Começar com testes do adaptador de câmera/galeria e do serviço de envio. Cobrir permissão negada, cancelamento, duplicação, falha do upload e tentativa de acesso por outra conta.

Executar o ciclo Red → Green → Refactor e revisar os critérios antes de fechar o ticket.
