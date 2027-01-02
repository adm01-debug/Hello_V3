## Causa
A medição da E527 na `main` achou exclusões que ainda apagavam com um toque e não estavam na lista anterior, o atalho de busca do topo com contraste 3,59:1 e a passkey sem teste de recusa por IP/país.

## O que muda
- Passam a pedir confirmação (cancelar não chama nada): participante de grupo de toque, encerrar uma/todas as sessões, papel de usuário, contato na fila do discador, bloco e conexão do desenho de fluxo, atribuição de ramal, perfil de som, preset de filtro, foto de perfil, fila e histórico do webhook, histórico de sincronizações e de comandos de voz.
- Componente único `ui/confirmar-exclusao.tsx`. No assistente de voz a confirmação é dentro da própria janela (ela prende o foco).
- Botão de encerrar sessão ganha nome acessível; atalho "⌘K" usa a cor secundária cheia.
- Sem banco e sem código de função do servidor (só teste).

## Verificado
- `confirmar-exclusao.telas.test.tsx`: 15/15; revertendo o código, 15/15 falham.
- Um teste para cada achado crítico/importante da auditoria que não tinha o próprio (`src/__tests__/e527-achados.test.tsx`, `e527-eslint-a11y.test.ts`, caso do achado 5 no softphone).
- `vitest run` completo no último commit: 460 arquivos, 3462 testes, todos passando.
- `deno test` login-attempt, webauthn-authenticate e acesso-login: 83 passaram.
- `type-check`, `eslint` dos arquivos tocados, guardas do CI e orçamento de pacote: OK.
- Build local com banco fictício, 23 telas em 1280 e 390 px: axe 0 violações; contraste inconclusivo recalculado com fundo composto, nenhum abaixo do mínimo; sem rolagem lateral nem botão cortado. O E2E Playwright não foi rodado localmente.

🤖 Generated with [Claude Code](https://claude.com/claude-code)
