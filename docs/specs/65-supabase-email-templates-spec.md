# Issue #65 — E-mails de autenticação do GymBros

Preparar dois modelos HTML em português para o Supabase Auth, com os assuntos e as ações descritos no guia de aplicação. A confirmação explica o motivo da verificação e a validade do link. A recuperação identifica a solicitação e orienta a ignorá-la caso seja desconhecida.

Cada mensagem usa a paleta do projeto, marca em texto, tabelas fluidas e estilos inline. O botão e o link de texto usam apenas `{{ .ConfirmationURL }}`. Os arquivos ficam em `docs/supabase/email-templates/`.

A aceitação inclui verificar HTML, assuntos, conteúdo, estrutura responsiva e destinos de ambos os links. O envio e a renderização em clientes de e-mail podem ser verificados quando os modelos forem aplicados em um projeto de teste. Os fluxos do aplicativo pertencem à issue #63.
