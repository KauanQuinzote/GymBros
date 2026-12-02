# Templates de e-mail do GymBros

No painel do projeto Supabase, abra **Authentication → Email Templates** (ou **Authentication → Emails → Templates**, conforme a navegação exibida). Abra cada modelo, preencha **Subject** com o assunto da tabela e cole todo o conteúdo do arquivo em **Body**. Salve cada modelo.

| Modelo no Supabase | Assunto | HTML |
| --- | --- | --- |
| Confirm signup | Confirme seu e-mail \| GymBros | [confirm-signup.html](./confirm-signup.html) |
| Reset password | Redefinição de senha \| GymBros | [reset-password.html](./reset-password.html) |

Mantenha `{{ .ConfirmationURL }}` intacta no botão e no link de texto. O Supabase gera o destino de acordo com o fluxo que enviou a mensagem. O título no HTML não substitui o campo **Subject**.

Em um projeto de teste, solicite uma confirmação de cadastro e uma redefinição de senha. Confira os assuntos, a leitura e o botão no Gmail, no Outlook e em um cliente móvel. Teste o botão e o link de texto com mensagens recém-geradas para cada tentativa, pois o link pode ser usado uma única vez.

[Documentação oficial de templates do Supabase Auth](https://supabase.com/docs/guides/auth/auth-email-templates)
