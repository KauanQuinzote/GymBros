# 01 - Permissão e Canal de Notificação

## Objetivo
Adicionar uma experiência explícita de permissão antes de solicitar notificações locais.

## Dependências
- Nenhuma.

## Implementação
- Criar modal `<100 LOC` seguindo Apple Minimalist.
- Explicar que notificações informam o início de treino dos Bros.
- Persistir em AsyncStorage se o usuário já viu ou decidiu o modal.
- Separar o modal da solicitação nativa.
- Configurar canal Android existente sem solicitar permissão automaticamente.
- Preservar no-op seguro em Web.

## Critérios de aceitação
- [x] O modal explica o valor da notificação antes do prompt.
- [x] Aceitar abre o prompt nativo.
- [x] Recusar não solicita novamente na próxima inicialização.
- [x] Permissão já concedida não abre outro prompt.
- [x] Falha do canal Android não quebra o app.

## Testes
- Modal não exibido antes da primeira elegibilidade.
- Modal exibido uma única vez.
- Inicialização concede permissão apenas após aceitar.
- Estado negado persistido.
