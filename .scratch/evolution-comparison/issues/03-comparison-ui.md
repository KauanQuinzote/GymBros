# Ticket 03: Alternador e tela Comparar

## Dependências

- Tickets 01 e 02.

## Critérios de aceitação

- [x] Alternador "Meu progresso / Comparar" no topo da Evolução; "Meu progresso" continua igual.
- [x] Cada métrica mostra o seu valor, a mediana do grupo e do app, a faixa típica e o percentil.
- [x] Referência abaixo do mínimo mostra "Poucos bros ativos para comparar".
- [x] Sem conexão ou com erro: o seu valor continua visível, com aviso e "Tentar de novo".
- [x] Telas e componentes com menos de 100 linhas, sem emojis, ícones `lucide-react-native`.

## Testes Red

- `ComparisonView.test.tsx`, `DashboardScreen.test.tsx` (alternador)
