# Ticket 03: Integrar feedback ao ciclo de vida do timer

## Dependencias

- Ticket 01: Persistir preferencias do timer.
- Ticket 02: Implementar feedback de conclusao.

## Objetivo

Integrar o servico ao `WorkoutContext` para disparar exatamente uma vez ao chegar a zero.

## Criterios de aceitacao

- [x] O feedback dispara ao mudar de um valor positivo para zero.
- [x] O feedback nao dispara novamente em re-renders.
- [x] Reiniciar o timer habilita o proximo disparo.
- [x] O timer continua oferecendo +30 segundos e reiniciar.
- [x] O valor padrao usado pelo timer vem das preferencias persistidas.

## Testes Red

- Dispara uma vez ao atingir zero.
- Nao dispara duas vezes no mesmo ciclo.
- Novo ciclo reinicia a protecao contra disparo duplicado.
- Timer iniciado sem duracao usa a duracao persistida.
