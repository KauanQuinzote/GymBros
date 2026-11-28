# Ticket 01: Alternancia e encerramento do preview do Soundboard

- **Spec relacionada**: [soundboard-preview-spec.md](../../../documentation/soundboard-preview-spec.md)
- **Status**: Done
- **Bloqueado por**: Nenhum
- **Tipo**: `bug`
- **Prioridade**: `média`

## Contexto e problema

No `SoundboardPicker`, tocar no play repetidamente reinicia o audio em vez de interrompe-lo. Os handlers que enviam um meme ou uma URL customizada tambem nao param o preview local. Corrigir o ciclo de vida do preview sem alterar a entrega da provocacao ao destinatario.

## Criterios de aceite

- [x] O primeiro toque inicia o preview e o toque seguinte no mesmo item chama `AudioService.stop()` sem reinicia-lo.
- [x] Iniciar outro preview encerra o anterior e reproduz somente o novo item.
- [x] O termino natural do player ou do fallback TTS limpa o estado do item ativo.
- [x] Uma reproducao interrompida durante a preparacao nao inicia depois que o usuario parou ou enviou.
- [x] Enviar um meme para o destinatario aguarda a parada do preview local antes de chamar `sendNudge`.
- [x] Enviar uma URL customizada aguarda a parada do preview local antes de chamar `sendNudge`.
- [x] Os testes Jest + React Native Testing Library relevantes passam.

## Plano de testes e implementacao (TDD)

1. **RED**: adicionar testes de componente para alternancia, troca de preview, termino natural e ordem de parada antes dos dois envios.
2. **GREEN**: ajustar `SoundboardPicker`, `AudioService` e o callback de conclusao do TTS; parar o audio antes de despachar as provocacoes com audio.
3. **REFACTOR**: validar liberacao do player/listener e manter inalterados o envio remoto, o modal de recebimento e o conteudo do TTS.

## Arquivos previstos

- `src/features/chilling/components/SoundboardPicker.tsx`
- `src/features/chilling/services/audioService.ts`
- `src/features/chilling/services/speechService.ts`
- `src/features/chilling/__tests__/AudioService.test.ts`
- `src/features/chilling/__tests__/SpeechService.test.ts`
- Novo teste focado de `SoundboardPicker`, seguindo os mocks e convencoes da feature.
