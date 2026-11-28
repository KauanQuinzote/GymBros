# Ticket 01: Persistir preferencias do timer

## Dependencias

Nenhuma.

## Objetivo

Adicionar o contrato e a persistencia local das preferencias de som, vibracao e duracao padrao do timer.

## Criterios de aceitacao

- [x] Existe `RestTimerSettings` em TypeScript.
- [x] Existem defaults com som e vibracao habilitados e duracao de 60 segundos.
- [x] `LocalStorageService` le `@gymbros_rest_timer_settings`.
- [x] Campos ausentes recebem os defaults.
- [x] Falha de leitura retorna os defaults.
- [x] Falha de escrita propaga o erro.

## Testes Red

- Preferencias completas sao carregadas.
- Campos ausentes recebem defaults.
- Falha de leitura retorna defaults.
- Preferencias sao persistidas na chave correta.
