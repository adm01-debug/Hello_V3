# INVENTARIO DO GARIMPO — Hello_V3

Metodo: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`. Onda: Hello_V3 = onda 2.
Vereditos: A = ja na main (ou versao melhor), B = nao se aplica, C = falta e vou fazer, D = falta e depende de outro, E = obsoleto/proibido, nao ressuscitar.
Nada foi apagado. Proibido `git prune`, `gc --prune`, `worktree prune`, `reflog expire`, `stash drop`.

Base de medicao: historico COMPLETO do clone principal (4414 commits na main). Antes desta rodada o clone estava raso (112 commits), o que escondia quase tudo.

## F1 — entregas fechadas sem juntar (154)

| id | item | veredito | prova |
|---|---|---|---|
| G1 | #1 fix: exhaustive bug sweep — toolchain, security, hooks, runtime safety | C | 14 de 50 linhas amostradas NAO estao na main; ex.: `type GlowColor = 'primary' / 'success' / 'warning' / 'info' / 'destruc` |
| G2 | #9 fix(voice): usa safeParseFloat no parse de HSL do tema | A | conferido linha a linha: 2 de 2 linhas amostradas ja estao na main (2 acrescentadas) |
| G3 | #12 fix(tests): [SUBSTITUÍDA por #13] remove caracteres de controle invisí | C | 8 de 10 linhas amostradas NAO estao na main; ex.: `const parts = raw.split(/\s+/).map((s) => safeParseFloat(s.replace('%'` |
| G4 | #15 fix(tests): corrige no-control-regex e safe-number herdados de main | C | 5 de 5 linhas amostradas NAO estao na main; ex.: `const parts = raw.split(/\s+/).map((s) => safeParseFloat(s.replace('%'` |
| G5 | #18 fix(ci): forca IPv4 no apt do playwright install (E2E) | C | 1 de 1 linhas amostradas NAO estao na main; ex.: `echo 'Acquire::ForceIPv4 "true";' / sudo tee /etc/apt/apt.conf.d/99for` |
| G6 | #19 fix(ci): injeta secrets Supabase no job E2E (raiz: SPA nao montava) | C | 18 de 23 linhas amostradas NAO estao na main; ex.: `echo 'Acquire::ForceIPv4 "true";' / sudo tee /etc/apt/apt.conf.d/99for` |
| G7 | #20 fix(deno): suite green 204/204 | C | 3 de 50 linhas amostradas NAO estao na main; ex.: `headers: { Origin: "http://localhost:8086" },` |
| G8 | #47 chore: workflow minimo para diagnosticar startup_failure | C | 6 de 12 linhas amostradas NAO estao na main; ex.: `name: Diagnostico CI startup_failure` |
| G9 | #49 chore(diag): dump error-context no log do E2E (temporário) | A | o PR nao acrescenta nenhuma linha de codigo |
| G10 | #94 fix: fuzz-test-runner exige admin e valida o alvo | C | 19 de 50 linhas amostradas NAO estao na main; ex.: `import fc from "https://esm.sh/fast-check";` |
| G11 | #104 fix: conflitos de optimistic lock passam a ser registrados e purgados | C | 16 de 50 linhas amostradas NAO estao na main; ex.: `import { assert, assertEquals } from 'https://deno.land/std@0.224.0/as` |
| G12 | #106 fix: acesso de admin quebrado - reconcilia as duas fontes de papel e c | C | 6 de 50 linhas amostradas NAO estao na main; ex.: `useSipCall: () => ({ startCall: vi.fn(() => Promise.resolve(true)), en` |
| G13 | #169 feat: persistir transcrições no banco e corrigir allTranscriptsRef (E0 |  A  |  medido: 38 de 40 linhas significativas ja estao na main. O comentario E063 (empilhar antes do insert), a limpeza E071, a janela de 24h do hold-alert com `window_hours` e o `CallContext.tsx` estao todos la. E067 e comentario
| G14 | #309 test: congela a validação de IP literal que a geo usa (resgate de outr | A | conferido linha a linha: 24 de 24 linhas amostradas ja estao na main (24 acrescentadas) |
| G15 | #388 fix: tempo de espera da chamada passa a ser calculado a partir dos hol | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (78 acrescentadas) |
| G16 | #389 fix: tempo de espera da chamada passa a ser calculado pelos hold_event | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (105 acrescentadas) |
| G17 | #408 chore: verify_jwt declarado para as 99 edge functions (etapa 054) | C | 3 de 50 linhas amostradas NAO estao na main; ex.: `- name: Guard • verify_jwt declarado em toda edge function (etapa 054)` |
| G18 | #419 chore: supabase/setup-cli de v1 para v3.2.0 pinado por SHA | C | 1 de 1 linhas amostradas NAO estao na main; ex.: `- uses: supabase/setup-cli@689adcfb80d947100a1eab127289b97d1fb07b13 # ` |
| G19 | #421 feat: assinatura HMAC no email-inbound (etapa 014) | A | email-inbound removida na main pela #908 `221b397c0` por nao ter chamador; HMAC dela e irrelevante |
| G20 | #422 feat: assinatura HMAC no whatsapp-inbound (etapa 013) | A | `verifyHmac` em `whatsapp-inbound/index.ts:36` + `_shared/webhook-signature.ts` e os 2 testes na main |
| G21 | #427 infra: Content-Security-Policy em modo Report-Only (etapa 026) | A | `Content-Security-Policy` no `vercel.json` + guard `scripts/ci/check-csp.mjs` em `ci.yml:65` + `deno cache` em lote em `ci.yml:160-174` |
| G22 | #449 fix: decide o pais pela borda e tira o HTTP em claro da geolocalizacao | C | 9 de 50 linhas amostradas NAO estao na main; ex.: `agentPerformance: { clarity: 7, empathy: 8, resolution: 5 },` |
| G23 | #459 fix: lock otimista recusa update sem version e sonda que prova (etapa  | C | 3 de 50 linhas amostradas NAO estao na main; ex.: `# Um unico `deno cache` com todos os arquivos: um por arquivo` |
| G24 | #462 ci: guard contra timestamp duplicado de migration (etapa 289) | C | 22 de 50 linhas amostradas NAO estao na main; ex.: `- name: Guard • Fila de migrations (timestamp duplicado, padrao e data` |
| G25 | #463 docs: documentar as variaveis de ambiente e cobrar no CI (etapa 290) | C | 12 de 50 linhas amostradas NAO estao na main; ex.: `- name: Guard • Fila de migrations (timestamp duplicado, padrao e data` |
| G26 | #467 fix: locale explicito em data e numero, com guard (etapa 277) | C | 11 de 50 linhas amostradas NAO estao na main; ex.: `- name: Guard • Formatação sem locale explícito` |
| G27 | #471 chore: auditoria de dependencias reprova de verdade, sem baseline (eta | C | 32 de 38 linhas amostradas NAO estao na main; ex.: `# Um unico `deno cache` com todos os arquivos: um por arquivo` |
| G28 | #474 ci: guard de timestamp duplicado de migration e actions fixadas por SH | A | `ci.yml` da main tem as mesmas 8 actions fixadas por SHA da PR e o guard de timestamp duplicado em `scripts/ci/check-migrations.mjs`
| G29 | #480 chore: catálogo de edge functions regenerado e cobrado no CI | A | `ci.yml:92` roda `gerar-catalogo-edges.mjs --check` e cobra `docs/edge-functions/README.md`
| G30 | #485 chore(deps): bump de 53 pacotes com consumidores ajustados e lock rege | C | 19 de 50 linhas amostradas NAO estao na main; ex.: `# Um unico `deno cache` com todos os arquivos: um por arquivo` |
| G31 | #490 fix: bun.lock alinhado ao package.json na main | A | o PR nao acrescenta nenhuma linha de codigo |
| G32 | #498 feat: guard da fila de migrations no CI (etapa 289) | A | guard da fila de migrations presente em `scripts/ci/check-migrations.mjs` (5 ocorrencias de fila/ordem/sequencia)
| G33 | #500 infra: CSP em modo somente-relatorio no vercel.json (etapa 026) | A | o PR nao acrescenta nenhuma linha de codigo |
| G34 | #501 chore: bump de 53 pacotes reaplicado sobre a main atual | C | 3 de 45 linhas amostradas NAO estao na main; ex.: `"gzip_kb": 334.9,` |
| G35 | #502 chore: eslint 9 com react-hooks 7 (regras do React Compiler desligadas | A | o PR nao acrescenta nenhuma linha de codigo |
| G36 | #505 fix(deps): auditoria de dependencias reprova sem baseline (etapa 282) | C | 4 de 17 linhas amostradas NAO estao na main; ex.: `# Etapa 282: o baseline da etapa 041 saiu (o que fica cresce). O job` |
| G37 | #507 feat(geo): consulta de geolocalizacao unificada no servidor (etapa 228 | C | 4 de 50 linhas amostradas NAO estao na main; ex.: `# Etapa 282: o baseline da etapa 041 saiu (o que fica cresce). O job` |
| G38 | #509 perf(banco): indice em call_sessions.created_at (etapa 241) | A | conferido linha a linha: 1 de 1 linhas amostradas ja estao na main (1 acrescentadas) |
| G39 | #510 fix: gravar historico da reordenacao de favoritos so apos persistir (e | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (115 acrescentadas) |
| G40 | #513 feat: agregar ranking de qualidade e origens de alerta no banco (etapa |  A  |  a migration e os 15 arquivos ja estao na main, nenhum ausente 
| G41 | #514 feat(status): agrega as duas consultas da pagina publica no banco (eta | C |  a migration ja esta na main; faltava SO o teste de gate. Recuperado sem alteracao para `supabase/tests/etapa_240_status_diario_publico_test.sql`, PR #1012, provado: 5 de 5 checks, exit 0 
| G42 | #515 feat(insights): agrega as metricas de insights de contato no banco (et | C |  a migration ja esta na main; faltava SO o teste de gate. Recuperado sem alteracao para `supabase/tests/etapa_239_contact_insights_test.sql`, PR #1012, provado: 5 de 5 checks, exit 0 
| G43 | #516 perf(banco): índice de call_quality_metrics derivado do uso medido (et | A | md5 da migration `20261204050000_indices_uso_real.sql` identico ao da main: `a26f293a58f21713c28eb1d6415e0fe4` |
| G44 | #517 perf(banco): índices trigram para as buscas por substring reais (etapa | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (114 acrescentadas) |
| G45 | #518 feat(edge): melhor horario no fuso da operacao e sem N+1 (etapas 116 e | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (479 acrescentadas) |
| G46 | #520 infra(ci): Deno e setup-bun fixados por SHA, sem curl / sh (etapa 289, | C | 9 de 11 linhas amostradas NAO estao na main; ex.: `uses: oven-sh/setup-bun@0c5077e51419868618aeaa5fe8019c62421857d6 # v2.` |
| G47 | #522 infra(ci): guard do catálogo de edge functions (etapa 287, A-112) | C | 5 de 5 linhas amostradas NAO estao na main; ex.: `# O catalogo de docs/edge-functions/README.md e a fonte que o dono e o` |
| G48 | #524 infra(deps): um lockfile so, npm publico, package-lock removido (etapa | C | 14 de 31 linhas amostradas NAO estao na main; ex.: `const regex = new RegExp(pattern);` |
| G49 | #525 feat(admin): agrega no banco as listagens administrativas e os insight |  A  |  a migration e os 17 arquivos ja estao na main, nenhum ausente 
| G50 | #526 fix(status): bucket de dia na pagina publica passa a usar UTC | C | 6 de 16 linhas amostradas NAO estao na main; ex.: `describe('Status — bucket de dia em UTC (etapa 240)', () => {` |
| G51 | #530 feat(edge): melhor horario no fuso da operacao e sem N+1 (etapas 116 e | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (479 acrescentadas) |
| G52 | #536 perf(banco): indice em call_sessions.created_at (etapa 241) — substitu | A | conferido linha a linha: 1 de 1 linhas amostradas ja estao na main (1 acrescentadas) |
| G53 | #537 perf(banco): indice de call_quality_metrics derivado do uso medido (et | A | mesma entrega da #516, ja na main; e `20261205170000_indices_uso_real_etapa242.sql` repete o efeito |
| G54 | #538 perf(banco): indices trigram para as buscas por substring reais (etapa | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (114 acrescentadas) |
| G55 | #540 feat(edge): melhor horario no fuso da operacao e sem N+1 (etapas 116 e | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (479 acrescentadas) |
| G56 | #541 feat(admin): agrega no banco as listagens administrativas (etapas 238  |  A  |  a migration e os 17 arquivos ja estao na main, nenhum ausente 
| G57 | #542 fix(scorecard): rubrica unica nas duas edges e avaliacao por IA nasce  | C | 5 de 50 linhas amostradas NAO estao na main; ex.: `if (error) { toast.error("Erro ao atualizar a avaliação", { descriptio` |
| G58 | #543 fix(best-time): calcular a melhor hora no fuso da operacao, nao em UTC | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (94 acrescentadas) |
| G59 | #545 fix(db): remove os dois indices exatamente redundantes (etapa 138) | A | conferido linha a linha: 4 de 4 linhas amostradas ja estao na main (4 acrescentadas) |
| G60 | #550 fix(banco): CHECK no status de call_sessions (etapa 147) | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (84 acrescentadas) |
| G61 | #552 feat(ci): conferir se a migration esta aplicada pelo objeto (etapa 135 | A | `verificar-schema.mjs` na main tem 201 linhas contra 188 da PR, sem nada exclusivo da PR (so a main acrescenta tipos indice/policy)
| G62 | #554 fix(banco): CHECK nas colunas governadas por regra (etapa 139) | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (165 acrescentadas) |
| G63 | #555 fix(banco): CHECK nas 13 colunas de tipo restantes (etapa 140) | A | md5 de `20261204230000_check_colunas_tipo_restantes.sql` identico ao da main: `93d7f33bd967ca2e6ad9afcefb0cd103`, 10 CHECK presentes |
| G64 | #556 feat(retencao): apaga logs antigos em lotes com prazo por classe (etap |  A  |  todas as migrations e todos os arquivos ja existem na main, no caminho exato (diff de arquivos ausentes = 0) 
| G65 | #558 feat(scorecard): uma rubrica só para as duas rotas de avaliação (etapa | A | `_shared/scorecard.ts` na main aplica a mesma etapa 107 (denominador = criterios pontuados) e as duas edges o usam (11 e 24 referencias)
| G66 | #562 fix(fila): um limiar e uma janela para o nivel de servico (etapa 103) |  A  |  a migration foi renumerada para `20261205005600_queue_metrics_service_level_threshold.sql` e o conteudo e o mesmo (coluna, CHECK 1..600, singleton); o teste `queue_metrics_service_level_threshold_rls_test.sql` e o `useQueueMetrics.ts` tambem estao na main 
| G67 | #564 fix(sla): adiar ou fechar a conversa nao pode subir a conformidade (et |  A  |  todos os 6 arquivos do PR ja existem na main, nenhum ausente; nao tem migration 
| G68 | #565 test(banco): suite de RLS 52/52 em Postgres descartavel (etapa 053) | A | nenhum dos 12 arquivos da PR falta na main
| G69 | #567 feat(voip): senha de tronco SIP so no Vault e remocao do XOR (etapas 0 | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (137 acrescentadas) |
| G70 | #569 feat(infra): CSP bloqueante com a lista levantada do bundle (etapa 026 | A | o PR nao acrescenta nenhuma linha de codigo |
| G71 | #570 feat: etapas de banco e indices (incorpora #536-#564) | A | as 5 migrations "ausentes" foram renumeradas na main (ex.: `20261204320000_call_scorecards_transicao_status`, `20261205005600_queue_metrics_service_level_threshold`); 23 de 70 arquivos identicos e zero ausentes
| G72 | #571 fix(banco): etapa 241 — índice de call_sessions.created_at decidido co | C | 5 de 37 linhas amostradas NAO estao na main; ex.: `select count(*), count(*) filter (where created_at is not null and sta` |
| G73 | #572 fix(infra): fila de migrations não pode marcar como aplicado por slug  | C | 23 de 50 linhas amostradas NAO estao na main; ex.: `# `// true`: `grep -v` sai 1 quando a tabela esta vazia e, sob `-e pip` |
| G74 | #573 fix(banco): restringe a authenticated as 6 policies que anon ainda ava |  A  |  a main faz o mesmo em `20261205161000`, lendo os nomes do catalogo (pega policy renomeada). Medido em producao: 6/6 policies de `entity_versions` e `saved_filters` estao `to authenticated`, zero para `anon` 
| G75 | #574 fix(banco): etapas 242 e 243 registradas no repositorio + progresso de | A | conferido linha a linha: 10 de 10 linhas amostradas ja estao na main (10 acrescentadas) |
| G76 | #575 feat(etapa022): senha SIP so no Vault e remocao da coluna XOR |  A  |  medido em producao: a coluna `sip_password_encrypted` nao existe; 2/2 troncos com segredo no Vault; nenhum codigo le a coluna. A main removeu em `20261204340000` linha 199 com guard de orfao 
| G77 | #577 feat(banco): derruba a coluna XOR da senha de tronco SIP (regra 8) | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (137 acrescentadas) |
| G78 | #578 feat(banco): derruba a coluna XOR da senha de tronco SIP (etapas 018/0 | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (123 acrescentadas) |
| G79 | #579 fix(banco): recupera migrations das etapas 139/140/147/255 que ficaram | C | 3 de 50 linhas amostradas NAO estao na main; ex.: `SELECT id, 'inventado' FROM public.call_sessions LIMIT 1;` |
| G80 | #582 feat(ci): conferir se a migration esta aplicada pelo objeto (etapa 135 | C | 6 de 50 linhas amostradas NAO estao na main; ex.: `# Etapa 135: o ledger do Supabase so registra o que passou pelo CLI; D` |
| G81 | #583 feat(admin): agregar no banco as metricas das telas de auditoria (etap |  A  |  a migration e os 17 arquivos ja estao na main, nenhum ausente 
| G82 | #584 fix(db): agregacoes das listagens administrativas (etapa 238, regra 8  | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (466 acrescentadas) |
| G83 | #586 fix(db): limiar do nivel de servico numa configuracao so (etapa 103, r | C | 6 de 50 linhas amostradas NAO estao na main; ex.: `RAISE NOTICE '1/3 pulado: a coluna do limiar ainda nao existe neste ba` |
| G84 | #589 fix(db): recupera as migrations de indices que ficaram fora da main (e | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (297 acrescentadas) |
| G85 | #591 fix(db): fuso dos padroes e RPC agregada por contato (etapas 116/248,  | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (151 acrescentadas) |
| G86 | #592 fix(db): metricas agregadas de contact insights (etapa 239, regra 8 -- | A | conferido linha a linha: 39 de 39 linhas amostradas ja estao na main (39 acrescentadas) |
| G87 | #594 fix(db): abandono unico e ritmo dentro do limite no freio do discador  | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (119 acrescentadas) |
| G88 | #595 feat(sla): agendar a varredura de violacoes e aceitar o token do cron  | C | 6 de 50 linhas amostradas NAO estao na main; ex.: `const bearer = req.headers.get("Authorization")?.replace(/^Bearer\s+/i` |
| G89 | #597 feat(fonia): agendar o health check do tronco e fechar o furo da servi | C | 5 de 50 linhas amostradas NAO estao na main; ex.: `const isCron = isServiceRole // (bearer.length >= 32 && await (async (` |
| G90 | #600 fix(banco): vocabulario fechado nas colunas de status e tipo (etapas 1 | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (141 acrescentadas) |
| G91 | #601 docs(banco): tabelas sem consumidor medidas e decididas (etapa 149 --  | A | o PR nao acrescenta nenhuma linha de codigo |
| G92 | #602 fix(banco): CHECK nas colunas de tipo restantes (etapa 140 -- regra 8) | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (144 acrescentadas) |
| G93 | #603 feat(banco): retenção por classe de dado em lotes (etapa 255 -- regra  | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (122 acrescentadas) |
| G94 | #604 docs(qa): fecha as ondas 1/4/6, aposenta os documentos que mentiam e m | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (64 acrescentadas) |
| G95 | #605 fix(banco): policies restantes deixam de ser avaliadas por anon (etapa | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (57 acrescentadas) |
| G96 | #606 chore(edge): remove check-dnc e check-calling-hours; a regra continua  | A | o PR nao acrescenta nenhuma linha de codigo |
| G97 | #607 fix(hold-events): fecha orfaos preservando a linha e agenda consumo da | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (85 acrescentadas) |
| G98 | #608 fix(db): freio do discador usa a mesma taxa de abandono do painel (eta |  A  |  e a mesma entrega da #628: `20261205000000_abandono_formula_unica.sql` esta na main e o teste e identico ao recuperado na PR #1011, ja provado em Postgres descartavel 
| G99 | #609 feat(infra): CSP bloqueante e cabecalhos de seguranca completos no dep | C | 14 de 50 linhas amostradas NAO estao na main; ex.: `# A cadeia de suprimentos do front tem uma origem so. O guard recusa` |
| G100 | #610 test(banco): suite de RLS 55/55 em Postgres descartavel (etapa 053 --  | C | 10 de 50 linhas amostradas NAO estao na main; ex.: `# Etapa 053: prova que o repositorio cria o banco do zero. Sem isso, m` |
| G101 | #620 feat(infra): CSP bloqueante e cabecalhos completos no deploy (etapa 02 |  A  |  os 3 arquivos ja estao na main, nenhum ausente 
| G102 | #621 fix(banco): recupera em lote as migrations de 12 PRs antigas (regra 8) |  A  |  os 17 arquivos existem, exceto `supabase/tests/etapa_104_abandono_unico_test.sql`, que e exatamente o teste recuperado na PR #1011 
| G103 | #622 fix(banco): recria o limiar unico do nivel de servico (etapa 103) | C | 6 de 50 linhas amostradas NAO estao na main; ex.: `RAISE NOTICE '1/3 pulado: a coluna do limiar ainda nao existe neste ba` |
| G104 | #623 fix(banco): transição de scorecard no banco + DDL de constraint (recup | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (117 acrescentadas) |
| G105 | #624 fix(banco): agenda SLA e health check do tronco, retenção por classe e | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (445 acrescentadas) |
| G106 | #625 test(banco): suíte de RLS roda completa em Postgres descartável (etapa |  A  |  os 12 arquivos ja estao na main (suite de RLS em Postgres descartavel), nenhum ausente; nao tem migration 
| G107 | #626 ci: guard da CSP bloqueante e conferência de migration pelo objeto (et |  A  |  os 3 arquivos ja estao na main, nenhum ausente 
| G108 | #627 ci(migrations): fila não pode considerar aplicado o que só tem slug ig |  A  |  os 3 arquivos ja estao na main, nenhum ausente 
| G109 | #628 fix(banco): lote final de recuperação — cron de SLA e tronco, retenção | C | 3 de 50 linhas amostradas NAO estao na main; ex.: `# A cadeia de suprimentos do front tem uma origem so. O guard recusa` |
| G110 | #629 ci(migrations): fila nao pode considerar aplicado o que so tem slug ig |  A  |  os 5 arquivos ja estao na main, nenhum ausente 
| G111 | #630 fix(banco): agendamentos de SLA e tronco, retenção por classe, CHECKs  | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (1161 acrescentadas) |
| G112 | #636 feat: espelho de colaboradores do DP e vinculo ramal -> colaborador | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (802 acrescentadas) |
| G113 | #637 fix: resgata regressoes de regra de negocio e robustez de branches orf |  A  |  os 5 arquivos do PR ja existem na main no caminho exato, nenhum ausente 
| G114 | #640 feat(softphone): atalhos de teclado da chamada e Central de Ajuda | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (205 acrescentadas) |
| G115 | #650 fix(edges): nao perder sugestao nem handoff quando a IA omite campo |  A  |  os 4 arquivos do PR ja existem na main no caminho exato, nenhum ausente 
| G116 | #656 feat: espelho de colaboradores do DP e vínculo ramal → colaborador (re | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (802 acrescentadas) |
| G117 | #659 fix(storage): qualquer autenticado apagava gravacao de ligacao, export | A | conferido linha a linha: 26 de 26 linhas amostradas ja estao na main (26 acrescentadas) |
| G118 | #690 fix: aderencia a escala passa a medir historico real de status | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (365 acrescentadas) |
| G119 | #693 fix(storage): so admin/supervisor apaga gravacao, export e documento d | A | conferido linha a linha: 26 de 26 linhas amostradas ja estao na main (26 acrescentadas) |
| G120 | #756 feat(ramais): liga o seletor de colaborador do DP na tabela de ramais |  A  |  o arquivo ja esta na main, nenhum ausente 
| G121 | #798 fix(seguranca): auditoria de RLS passa a cobrir a base de conhecimento | A | conferido linha a linha: 1 de 1 linhas amostradas ja estao na main (1 acrescentadas) |
| G122 | #806 chore(infra): diagnosticar a fila de runners do CI | C | 7 de 17 linhas amostradas NAO estao na main; ex.: `name: diag-runner-261213` |
| G123 | #833 docs: remove marcadores de conflito deixados em auditoria-pendencias-2 | A | o PR nao acrescenta nenhuma linha de codigo |
| G124 | #837 docs(qa): registra A-365 (fila de runners travada) com a medicao de 0  | A | o ramo do PR nao tem commit proprio: tudo que ele tinha ja esta na main |
| G125 | #855 perf(banco): apagar os 2 pares de policies realmente identicas (etapa  | E | MEDIDO EM PRODUCAO: os pares de policy NAO sao duplicatas, sao regras complementares (admin + supervisor + agente + o proprio). Ex.: `conversations/SELECT` tem "Admin/Supervisor view all", "Agents view assigned" e "Users can view their own". Apagar N-1 delas tira acesso de um perfil. Os 73 pares e os 35 com `ALL` sobreposto ficam como estao. Ref.: `drop policy if exists "CSM can update their accounts" on public.accoun` |
| G126 | #873 feat(banco): devolve 33 tabelas para a publicacao realtime (sem meetin | A | conferido linha a linha: 30 de 30 linhas amostradas ja estao na main (30 acrescentadas) |
| G127 | #874 fix(realtime): fecha a varredura - coaching, alertas, toque, sentiment | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (187 acrescentadas) |
| G128 | #875 feat(ui): estado vazio explicativo nas telas de configuracao - ramais, | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (58 acrescentadas) |
| G129 | #876 feat(ramais): devolve o vinculo com o colaborador do DP para a lista d | A | conferido linha a linha: 50 de 50 linhas amostradas ja estao na main (91 acrescentadas) |
| G130 | #907 fix: despachante de eventos confere o segredo do cron no Vault | C | 10 de 13 linhas amostradas NAO estao na main; ex.: `import { tokenCronValido } from '../_shared/cron-db-token.ts';` |
| G131 | #933 docs(auditoria): relatorio de auditoria front-end de src/ em 2026-12-2 | A | o PR nao acrescenta nenhuma linha de codigo |
| G132 | #949 fix(edge): quatro funções leem com a sessão de quem pede |  A  | a main usa `Deno.serve(handler)` com o corpo em `handler.ts` (#946), por isso `index.ts` caiu de 111 para 6 linhas — nenhum conteudo se perdeu, so foi extraido para poder ser testado
| G133 | #986 feat(indicadores): porta indicadores-360 para o Promo 360 | C | 34 de 50 linhas amostradas NAO estao na main; ex.: `CREATE TABLE IF NOT EXISTS public.indicadores_360_chaves (` |
| G134 | #994 fix: lista de nao-perturbe reconhece o numero com e sem 55 |  A  | medido linha a linha: `telefone_normalizado` na main tem `when length(n) in (12,13) and left(n,2)='55' then substr(n,3)` — a mesma regra da PR; `pode_discar` compara sempre normalizado (linha 219/256)
| G135 | #995 fix: volta da discagem devolve o banco ao original |  A  | a volta da main tem 211 linhas contra 125 da PR: e a versao UNIFICADA (cobre etapa 424 e a normalizacao do 55 no mesmo arquivo) e ainda faz `drop function` das assinaturas novas para `pode_discar(text)` nao ficar ambiguo. Estritamente superior
| G136 | #998 feat(lead): ligacao de entrada sem contato vira lead.captado para o Si |  A  | a #998 entrou na main pela #1014: `20261230120000_lead_captado_do_hello.sql` 109 linhas contra 79 da PR (a main evoluiu, inclui o begin/exception que impede o gatilho de derrubar a ligacao), teste 152 contra 135, volta identica
| G137 | as 18 PRs de dependabot fechadas sem juntar | B | as PRs de dependabot fechadas sem juntar sao: #406, #415, #418, #420, #819, #820, #821, #822, #823, #900, #901, #902, #903, #904, #937, #938, #940, #941. Bump de versao. Mesma classe da #938 — o ESLint 10 quebra o Lint por `no-useless-assignment`; o bump nao deve entrar sem consertar essa regra. Os bumps de Vite 8, @types/node 26 e @hookform/resolvers 7 estao no `bun.lock` como residuo de `bun install` |

## F2 — o que o Git tem e a main nao

| id | item | veredito | prova |
|---|---|---|---|
| G138 | 60 heads remotos fora da main: 1 ANCESTRAL, 59 DIFERE (58 com conteudo unico) | A | grupos por tema abaixo |
| G139 | 5 ramos `feat-ia-com-reserva-*` (27/12) | C | CORRIGIDO em 31/12: so a base esta na main (`20261227050000_teto_diario_ia.sql`, `_shared/ai-chat.ts`). As 16 funcoes que os ramos ligavam nela NAO entraram (`git grep -l conversarComIa origin/main -- supabase/functions` em `b8d68ec2` acha 4 funcoes). Resgate na PR #1064 |
| G140 | 4 edges chamam IA sem passar pelo teto: embed-kb-article, generate-coaching, generate-meeting-summary, ocr-virtual-fax | C | 2 tem codigo pronto em ramo (generate-coaching, generate-meeting-summary); as outras 2 sao trabalho novo. Retomar com `_shared/ai-chat.ts` da main |
| G141 | PR #943 (`copilot/fila-192`) |  E  | regressao confirmada e MEDIDA no banco: a PR filtra escopo por `full_name` (`escuta.ts`), que repete entre pessoas. A main resolveu melhor e JA ESTA EM PRODUCAO — `gravacoes_lista_linhas` filtra por `atendente_ref` (`agente:<id>`/`bitrix:<id>`) com `(regra.todas or s.atendente_ref = any(regra.refs))`, 12 funcoes `gravacao_*`, `gravacao_escutas` com 0 linhas. Tambem apaga `carregarGravacao()` da #944
| G142 | stash: 1 linha em `supabase/voltas/20261229_discagem_decidida_no_banco.sql` | E | e uma linha de DEBUG (`raise notice 'VOLTA_DEBUG:%'`) que sobe em `voltas/`, script de volta manual, nao migration. Nao vai para a main |
| G143 | stash: `verify-voice/__tests__/papel.test.ts` (75 linhas) e `handler.ts`, 4 arquivos | A | medido: `supabase/functions/verify-voice/__tests__/papel.test.ts` na main tem 75 linhas, os MESMOS 4 testes do stash (diferenca = 0). Absorvida |
| G144 | stash: 12 linhas em `20261129220000_queue_health_watchdog.sql` | E | WIP quebrado: declara `v_inseridos` e nunca incrementa, entao `v_notificacoes` fica sempre 0. Contador nunca funciona |
| G145 | stash: 24 arquivos, -620 linhas (resgate de 06/12) | B | e um revert do que virou a main; conteudo ja esta la |
| G146 | stash: `src/hooks/useScorecards.ts` (22/-18) | E | REGRESSAO: remove a checagem de `atualizado.length === 0` (RLS sem policy devolve 0 linhas sem erro, e o botao diria "aprovada" sem ter aprovado nada) e o `canTransitionScorecard`. A main ja tem versao melhor |

## F3 — arquivos apagados na historia inteira e ausentes hoje

| id | item | veredito | prova |
|---|---|---|---|
| G147 | `src/__tests__/rls/audit-logs.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G148 | `src/__tests__/rls/contacts.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G149 | `src/__tests__/rls/deals.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G150 | `src/__tests__/rls/learning-completions.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G151 | `src/__tests__/rls/rate-limit-logs.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G152 | `src/__tests__/rls/rls-policies.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G153 | `src/__tests__/rls/storage-recordings.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G154 | `src/components/SearchInput.tsx` | A | apagado em `5c05c5ac9` — chore(ui): unificar o campo de busca e ligar spinner/de |
| G155 | `src/components/alerts/AlertsDropdown.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G156 | `src/components/calls/CallQualityIndicator.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G157 | `src/components/calls/PostCallSummary.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G158 | `src/components/calls/WebRTCCall.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G159 | `src/components/calls/WebRTCMetricsPanel.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G160 | `src/components/calls/__tests__/PostCallSummary.test.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G161 | `src/components/calls/__tests__/WebRTCCall.test.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G162 | `src/components/contacts/useBitrixSync.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G163 | `src/components/dashboard/PerformanceNarrative.tsx` | A | apagado em `61a323baa` — fix: remove painel decorativo e corrige relatório de se |
| G164 | `src/components/executive/SecurityAuditCard.tsx` | A | apagado em `0942091cc` — fix: liga painel de integridade a dados reais e remove  |
| G165 | `src/components/lazy/LazyComponent.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G166 | `src/components/loading/GlobalLoading.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G167 | `src/components/notifications/NotificationBell.tsx` | A | apagado em `724596463` — chore: remover componentes orfaos (etapa 296) e reaprov |
| G168 | `src/components/settings/BitrixIntegration.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G169 | `src/components/settings/BitrixSyncStatus.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G170 | `src/components/settings/__tests__/BitrixIntegration.preservaConfig.test.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G171 | `src/components/ui/animations.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G172 | `src/components/ui/aspect-ratio.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G173 | `src/components/ui/breadcrumb.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G174 | `src/components/ui/carousel.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G175 | `src/components/ui/chart.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G176 | `src/components/ui/context-menu.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G177 | `src/components/ui/drawer.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G178 | `src/components/ui/hover-card.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G179 | `src/components/ui/input-otp.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G180 | `src/components/ui/menubar.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G181 | `src/components/ui/navigation-menu.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G182 | `src/components/ui/pagination.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G183 | `src/components/ui/resizable.tsx` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G184 | `src/components/ui/use-toast.ts` | E | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps excl |
| G185 | `src/hooks/__tests__/useAlertSoundAndNotifications.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G186 | `src/hooks/__tests__/useAlertsExport.test.ts` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desli |
| G187 | `src/hooks/__tests__/useAuthAndDataIntegrity.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G188 | `src/hooks/__tests__/useBitrix.coverage.test.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G189 | `src/hooks/__tests__/useBitrixAndWebAuthn.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G190 | `src/hooks/__tests__/useCallSession.test.ts` | A | apagado em `9660f91df` — fix: remove 5 testes-espelho e cobre crypto.getRandomVa |
| G191 | `src/hooks/__tests__/useCoachingAndRecording.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G192 | `src/hooks/__tests__/useComprehensive.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G193 | `src/hooks/__tests__/useContactsAndCompliance.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G194 | `src/hooks/__tests__/useDataLakeExports.test.tsx` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desli |
| G195 | `src/hooks/__tests__/useDeviceAndSecurity.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G196 | `src/hooks/__tests__/useEdgeFunctionIntegrity.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G197 | `src/hooks/__tests__/useEdgeFunctions.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G198 | `src/hooks/__tests__/useGamificationAndCallbacks.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G199 | `src/hooks/__tests__/useHoldReminder.test.ts` | A | apagado em `9660f91df` — fix: remove 5 testes-espelho e cobre crypto.getRandomVa |
| G200 | `src/hooks/__tests__/useMFA.test.ts` | A | apagado em `9660f91df` — fix: remove 5 testes-espelho e cobre crypto.getRandomVa |
| G201 | `src/hooks/__tests__/useMultiChannelCall.bitrixBridge.test.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G202 | `src/hooks/__tests__/useMultiChannelCall.test.ts` | A | apagado em `9660f91df` — fix: remove 5 testes-espelho e cobre crypto.getRandomVa |
| G203 | `src/hooks/__tests__/useMultiChannelCallConference.coverage.test.tsx` | A | apagado em `92474f77d` — chore: remove o hook de conferencia orfao e defeituoso  |
| G204 | `src/hooks/__tests__/usePredictiveDialer.test.ts` | A | apagado em `9660f91df` — fix: remove 5 testes-espelho e cobre crypto.getRandomVa |
| G205 | `src/hooks/__tests__/useSecurityHardening.test.ts` | A | apagado em `a09baeba0` — chore: remove os 8 testes-espelho restantes e mede cobe |
| G206 | `src/hooks/__tests__/useSessionAndAgent.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G207 | `src/hooks/__tests__/useUncoveredHooks.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G208 | `src/hooks/__tests__/useWavoipAndReauth.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G209 | `src/hooks/useAlertsExport.ts` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desli |
| G210 | `src/hooks/useBitrix.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G211 | `src/hooks/useDataLakeExports.ts` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desli |
| G212 | `src/hooks/useMultiChannelCallConference.ts` | A | apagado em `92474f77d` — chore: remove o hook de conferencia orfao e defeituoso  |
| G213 | `src/lib/__tests__/bitrix-sync-status.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G214 | `src/lib/__tests__/cache.stress.test.ts` | A | apagado em `8cf611ed0` — fix: remove 13 testes-espelho de hooks e de cache (etap |
| G215 | `src/lib/__tests__/encryption-webauthn.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G216 | `src/lib/__tests__/security-advanced.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G217 | `src/lib/__tests__/security-infrastructure.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G218 | `src/lib/__tests__/security-observability.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G219 | `src/lib/__tests__/security-sanitizers.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G220 | `src/lib/bitrix/__tests__/retry.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G221 | `src/lib/bitrix/circuit-breaker.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G222 | `src/lib/bitrix/retry.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G223 | `src/lib/bitrix/sync-log.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G224 | `src/lib/security/__tests__/encryption.coverage.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G225 | `src/lib/security/__tests__/helmet-config.coverage.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G226 | `src/lib/security/__tests__/hsts-headers.coverage.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G227 | `src/lib/security/__tests__/https-enforcer.coverage.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G228 | `src/lib/security/__tests__/security-headers-validator.coverage.test.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G229 | `src/lib/security/api-key-rotation.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G230 | `src/lib/security/content-security-policy.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G231 | `src/lib/security/cors-config.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G232 | `src/lib/security/csrf-token.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G233 | `src/lib/security/encryption.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G234 | `src/lib/security/helmet-config.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G235 | `src/lib/security/hsts-headers.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G236 | `src/lib/security/https-enforcer.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G237 | `src/lib/security/index.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G238 | `src/lib/security/input-sanitizer.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G239 | `src/lib/security/jwt-handler.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G240 | `src/lib/security/penetration-test-reporter.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G241 | `src/lib/security/rate-limiter.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G242 | `src/lib/security/secrets-scanner.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G243 | `src/lib/security/security-headers-validator.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G244 | `src/lib/security/sql-sanitizer.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G245 | `src/lib/security/xss-prevention.ts` | A | apagado em `0e58c6977` — chore: remover os 17 modulos de seguranca do cliente se |
| G246 | `src/pages/admin/DataExport.tsx` | E | apagado em `95e63d33a` — fix(exportacao): tira do Hello a exportacao integral do |
| G247 | `src/pages/admin/SecurityDashboard.tsx` | A | apagado em `ce4911ded` — docs: registra seed das tabelas dormentes e remoção do  |
| G248 | `supabase/.temp/gotrue-version` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G249 | `supabase/.temp/linked-project.json` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G250 | `supabase/.temp/pooler-url` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G251 | `supabase/.temp/postgres-version` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G252 | `supabase/.temp/project-ref` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G253 | `supabase/.temp/rest-version` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G254 | `supabase/.temp/storage-migration` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G255 | `supabase/.temp/storage-version` | A | apagado em `18f694879` — chore: remove .env e coverage do versionamento (#51) |
| G256 | `supabase/functions/__ping-deploy/index.ts` | A | apagado em `38ec1e81b` — chore: remover a sonda __ping-deploy (#387) |
| G257 | `supabase/functions/bitrix-api/__tests__/index.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G258 | `supabase/functions/bitrix-api/__tests__/upstream-falha.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G259 | `supabase/functions/bitrix-api/index.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G260 | `supabase/functions/bitrix-api/index.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G261 | `supabase/functions/cleanup-lock-conflicts/__tests__/cron_auth_test.ts` | A | apagado em `5318ba91e` — [NAO APLICAR AINDA] fix(banco): registro de login, audi |
| G262 | `supabase/functions/cleanup-lock-conflicts/index.test.ts` | A | apagado em `5318ba91e` — [NAO APLICAR AINDA] fix(banco): registro de login, audi |
| G263 | `supabase/functions/cleanup-recordings/__tests__/retencao_test.ts` | A | apagado em `9e3c09045` — feat(gravacoes): escuta e transcrição por papel, tela e |
| G264 | `supabase/functions/email-inbound/__tests__/index.test.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflo |
| G265 | `supabase/functions/email-inbound/index.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflo |
| G266 | `supabase/functions/email-inbound/schema.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflo |
| G267 | `supabase/functions/email-inbound/schema_test.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflo |
| G268 | `supabase/functions/migrate-helper/index.test.ts` | A | apagado em `6ffab7ad0` — chore: remove migrate-helper do código (funcao ja exclu |
| G269 | `supabase/functions/migrate-helper/index.ts` | A | apagado em `6ffab7ad0` — chore: remove migrate-helper do código (funcao ja exclu |
| G270 | `supabase/functions/migrate-helper/index_test.ts` | A | apagado em `916062306` — security: remove migrate-helper edge function (exposes  |
| G271 | `supabase/functions/validate-geo/ip_literal_test.ts` | A | apagado em `4aeee51fe` — fix: valida IP de header antes de usar em URL, log e au |
| G272 | `supabase/migrations/20250102000000_performance_indexes.sql` | A | apagado em `6be552254` — fix: renumera e enxuga a migration de indices morta (#3 |
| G273 | `supabase/migrations/20261123030000_hold_time_from_events.sql` | A | apagado em `7af904e24` — fix: tempo de espera dos eventos entra na main com os t |
| G274 | `supabase/tests/call_sessions_bitrix_call_id_rls_test.sql` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do eco |
| G275 | `supabase/tests/etapa_240_status_diario_publico_test.sql` | A | apagado em `040f922c4` — fix(teste): renomear 6 gates SQL que a CI nunca executa |

## F4 — desligado (teste pulado, botao sem acao, tela sem entrada)

| id | item | veredito | prova |
|---|---|---|---|
| G276 | testes `.skip`/`.todo`/`xit` | B | 0 no repositorio |
| G277 | "em breve" e `onClick` vazio | B | 0 |
| G278 | TODO no codigo | B | os 7 achados sao a palavra portuguesa "TODOS" em comentario |
| G279 | `ContactDetailSheet` e `CreateContactDialog` | A | ESTAO ligados: `lazy()` em `src/pages/Contacts.tsx:22,25`, renderizados nas linhas 393 e 404 |
| G280 | `LiveTranslationPanel` | A | ESTA ligado: `lazy()` em `src/pages/Calls.tsx:19`, renderizado na linha 67 |
| G281 | `_shared/promo-tarefas/` (kit vendorizado) | E | nenhum arquivo fora do proprio kit importa o kit; 0 tabela `tarefa*` em producao. Codigo inerte, nao e tela desligada |

## F5 — banco (producao cfmlmcdyjuotqobjapng, so leitura)

| id | item | veredito | prova |
|---|---|---|---|
| G282 | 74 `.rpc()` do codigo x 359 funcoes de producao | A | 71 existem; as 3 que faltam sao o item abaixo |
| G283 | `promo-tarefas` chama `tarefas_api_atualizar`, `tarefas_api_listar`, `tarefas_processar_evento` | E | kit sem chamador e sem tabela `tarefa*` em producao. Codigo inerte |
| G284 | migrations das PRs juntadas (#993, #996, #999, #1003, #1008, #1009) | D | NAO aplicadas em producao: 0 objetos. Correto — juntar na main nao aplica DDL. Depende do workflow `Aplicar migration (manual)` |
| G285 | ledger `supabase_migrations.schema_migrations` | B | tem so 3 colunas (version, statements, name) e 0 linhas dessas migrations; conferir por objeto, nao pelo ledger |

## F6 — planejado e nao feito

| id | item | veredito | prova |
|---|---|---|---|
| G286 | VoIP em producao (`voip_recommendation_actions`, `call_quality_metrics`) | B | 0 registros: nao ha trafego VoIP, nao e defeito |
| G287 | e-mail por Resend (`RESEND_API_KEY`, `FROM_EMAIL`, `ADMIN_EMAIL`) | D | os 3 secrets nao existem no projeto. Depende do dono abrir conta no Resend e verificar o dominio |
| G288 | alerta real por e-mail | D | mesma dependencia acima |

## Andamento

| onda | fonte | estado |
|---|---|---|
| 2 | F1 | fechada (1a varredura) |
| 2 | F2 | fechada (1a varredura) |
| 2 | F3 | fechada (1a varredura) |
| 2 | F4 | fechada (1a varredura) |
| 2 | F5 | fechada (1a varredura) |
| 2 | F6 | fechada (1a varredura) |

Segunda varredura: feita em 31/12/2026, resultado em `docs/auditoria-branches-261231.md` ("Segunda passada"). Os 81 itens com veredito C da F1 sao o trabalho de recuperacao.

## Vereditos medidos — onda 2 (31/12/2026)

Cada linha foi medida: os arquivos da branch foram conferidos um a um contra a
`main` de hoje (`git cat-file -e`), e o texto foi comparado, nao so o historico.

| branch / PR | veredito | prova |
|---|---|---|
| `claude/feat-vinculo-login-ramal-pessoa-261227-0125` (PR #951) | **RESGATADA** na PR #1023 | os 7 arquivos faltavam na main. Resgatado da main de hoje, apenas acrescentando; o resgate antigo nao compilava (faltava `colaborador_origem_id` e o rpc nos types, `lazy()` sem `default`). Provado: tsc/eslint limpos, 7/7 tela, 16/16 sem regressao, 33/33 no banco, `compara-funcoes` diz NOVA + Nada some. |
| `copilot/fila-192-261226-1652` (PR #943, escuta por papel) | **SUPERADA** | a regra ja esta no banco na main: policy `gravacoes_leitura_por_papel` em `20261227010000_gravacoes_acesso_por_papel.sql:436`, com `gravacao_ve_todas()` e `gravacao_atendentes_visiveis()`. O teste `Recordings.escutaPorPapel.test.tsx` ja esta na main. O `Recordings.tsx` da branch tem 78 commits de atraso e traria de volta a tela velha (derrubaria `TextoAntigo`, `MarcaDaTranscricao`, `AvisoDeEquipe`). |
| `copilot/feat-lead-singu-301230-1200` | **SUPERADA** | e a propria `20261230120000` na versao ANTIGA, sem a protecao `begin/exception`. A main ja tem a protegida e o teste da publicacao quebrada. Resgatar voltaria a derrubar a gravacao da ligacao. |
| `claude/fix-auditoria-recuperada-261227-1605` | **SUPERADA** | os 3 arquivos-chave (`auditoria_da_copia.py`, `registro_travado.sql`, `auditoria_recuperada.sql`) ja existem na main. |
| `claude/ensaio-pilha-*` | **SUPERADA** | verificado arquivo por arquivo contra a main. |
