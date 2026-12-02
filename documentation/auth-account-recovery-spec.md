# Cadastro e recuperação de senha (#63)

- Conta confirmada existente: tratar o erro explícito de conta existente ou o retorno de sucesso com lista de identidades vazia observado em PRD. Mostrar o aviso no login e preservar apenas o e-mail preenchido.
- Cadastro novo: manter confirmação por e-mail e testar com endereço novo.
- Login: mostrar recuperação também no acesso direto, com campo vazio ou preenchido. Solicitar link pelo Supabase Auth e usar mensagem genérica de envio.
- Callback: abrir o formulário de nova senha na web e no app nativo, validar o link no Supabase e manter a sessão de recuperação isolada da sessão principal. Links inválidos permitem retornar ao formulário de solicitação.
- Entrega: autorizar os destinos exatos da web (incluindo o caminho do GitHub Pages e a query `?auth=recovery`) e do app (`gymbros://reset-password`) no projeto Supabase. Validar links em dispositivos reais, incluindo link vencido.
