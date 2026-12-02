# 04 - Push remoto e navegação

## Objetivo
Entregar push remoto e navegação para a issue #14, conforme a [especificação](../../../documentation/one-view-photos-spec.md).

## Dependências
Tickets 01 e 02 para o fluxo individual. Ticket 03 para validar o disparo em comunidade.

## Critérios de aceitação
- [ ] Dispositivos autorizados registram o token e perdem a associação ao sair da conta. O servidor descarta tokens inválidos.
- [ ] O push é disparado apenas após persistir a entrega. Novas tentativas deduplicam por entrega e dispositivo. O conteúdo não inclui a imagem nem a URL.
- [ ] Tocar no push abre o aviso autenticado, sem consumir a foto. Push antigo ou de outra conta não abre a mídia.
- [ ] O aviso no app funciona com push negado ou indisponível. Validar o fluxo em Android e iOS com builds que suportam push remoto.

## Testes
Começar com teste de disparo após persistência e deduplicação. Cobrir falha de entrega, token inválido, troca de conta, permissão negada e navegação com o app fechado.

Executar o ciclo Red → Green → Refactor e revisar os critérios antes de fechar o ticket.
