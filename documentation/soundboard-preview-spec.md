# Especificacao: Ciclo de vida do preview do Soundboard

- **Tipo**: Bug
- **Feature**: Chilling / Soundboard
- **Branch**: `feature/soundboard-preview-lifecycle`
- **Status**: Concluida

## 1. Contexto e problema

O Soundboard permite ouvir localmente uma provocacao antes de envia-la. Atualmente, tocar novamente no botao de preview chama `AudioService.playUrl` outra vez; o servico encerra o player anterior e inicia o audio do inicio, em vez de parar o preview. Alem disso, os fluxos de envio de um meme ou de uma URL customizada nao encerram a reproducao local em andamento.

O envio da provocacao e uma acao manual e independente do preview local. O audio enviado deve continuar sendo entregue ao destinatario pelo fluxo existente, sem ser iniciado ou interrompido localmente como efeito colateral do envio.

## 2. Comportamento esperado

1. Tocar no preview de um audio que nao esta tocando inicia esse audio.
2. Tocar novamente no preview do mesmo audio interrompe a reproducao.
3. Tocar no preview de outro audio interrompe o anterior e inicia o novo.
4. Enviar um meme ou uma URL customizada encerra qualquer preview local antes de chamar `sendNudge`.
5. Quando um preview termina naturalmente, o estado do controle volta a permitir iniciar esse mesmo audio com um unico toque.
6. Uma solicitacao de reproducao ainda em preparacao e cancelada se o usuario parar o preview ou enviar uma provocacao antes de o player iniciar.
7. O ciclo de vida do preview nao altera a reproducao do audio no dispositivo que recebe a provocacao.

## 3. Escopo

- Ajustar o estado de preview no `SoundboardPicker`.
- Usar `AudioService.stop()` para alternar o preview e interrompe-lo antes dos envios de audio.
- Manter o estado visual/funcional do preview sincronizado com o termino natural da reproducao.
- Cobrir os casos com testes de componente e servico.

### Fora de escopo

- Mudancas no formato, persistencia ou entrega de `sendNudge`.
- Mudancas no audio de provocacoes recebidas, no Taco Bell ou no conteudo/voz do TTS.
- Mudancas em provocacoes que nao envolvem o Soundboard.

## 4. Abordagem tecnica proposta

- O `SoundboardPicker` identifica o item cujo preview esta ativo. Repetir a acao para esse item chama `AudioService.stop()`; iniciar outro item usa o fluxo existente de `AudioService.playUrl`, que ja encerra o player anterior.
- O servico notifica o chamador quando o player ou o fallback TTS terminar, permitindo limpar o item ativo sem timers ou estimativas da duracao.
- Cada tentativa de reproducao usa uma geracao; uma parada ou nova tentativa invalida preparacoes pendentes para que elas nao iniciem depois.
- Os handlers de envio de meme e de URL customizada aguardam `AudioService.stop()` antes de chamar `sendNudge`.
- Manter o escopo na feature `chilling`; nao modificar o contexto nem o fluxo remoto de envio.

## 5. Criterios de aceite

- [x] Um primeiro toque em um preview inicia o audio.
- [x] Um segundo toque no mesmo preview encerra o player ativo, sem reiniciar o arquivo.
- [x] Tocar em outro preview encerra o primeiro e inicia somente o segundo.
- [x] O termino natural do player ou do fallback TTS limpa o estado ativo; um novo toque inicia o preview normalmente.
- [x] O envio de meme e o envio de URL customizada param o preview local antes de despachar `sendNudge`.
- [x] Parar durante a preparacao do modo de audio impede que um player pendente comece depois.
- [x] Um erro no fluxo de envio continua sendo propagado conforme o comportamento existente; nao deve haver fallback que indique envio bem-sucedido sem confirmacao.
- [x] Os testes existentes da feature Chilling continuam passando.

## 6. Plano TDD

### RED

Adicionar testes focados para:

- Alternancia de iniciar/parar ao tocar duas vezes no mesmo preview.
- Substituicao do preview ativo ao tocar em outro item.
- Limpeza do estado apos termino natural do player e do fallback TTS.
- Ordem `stop` antes de `sendNudge` para meme e URL customizada.

### GREEN

Implementar o estado de preview no picker e a notificacao de termino natural pelo `AudioService` e `SpeechService`, preservando o player unico existente. Parar o preview antes dos dois caminhos de envio.

### REFACTOR

Revisar a limpeza do player/listener e a sincronizacao do estado, evitando timers e mudancas fora do Soundboard.

## 7. Ticket tracer-bullet

1. [Ticket 01: Alternancia e encerramento do preview do Soundboard](../.scratch/soundboard-preview/issues/01-preview-playback-lifecycle.md)
