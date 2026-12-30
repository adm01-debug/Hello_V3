# INVENTARIO DO GARIMPO — Hello_V3

Metodo: `~/projetos/_docs/ECOSSISTEMA-COORDENACAO/PLANO-MESTRE/GARIMPO.md`. Ondas: Hello_V3 = onda 2.
Vereditos: A = ja na main (ou versao melhor), B = nao se aplica, C = falta e vou fazer, D = falta e depende de outro, E = obsoleto/proibido, nao ressuscitar.
Nada aqui foi apagado. Proibido `git prune`, `gc --prune`, `worktree prune`, `reflog expire`, `stash drop`.

## F1 — entregas fechadas sem juntar
| id | item | veredito | prova |
|---|---|---|---|
| G1 | #1 fix: exhaustive bug sweep — toolchain, security, hooks, runtime safety | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G2 | #9 fix(voice): usa safeParseFloat no parse de HSL do tema | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G3 | #12 fix(tests): [SUBSTITUÍDA por #13] remove caracteres de controle invisí | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G4 | #15 fix(tests): corrige no-control-regex e safe-number herdados de main | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G5 | #18 fix(ci): forca IPv4 no apt do playwright install (E2E) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G6 | #19 fix(ci): injeta secrets Supabase no job E2E (raiz: SPA nao montava) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G7 | #20 fix(deno): suite green 204/204 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G8 | #47 chore: workflow minimo para diagnosticar startup_failure | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G9 | #49 chore(diag): dump error-context no log do E2E (temporário) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G10 | #94 fix: fuzz-test-runner exige admin e valida o alvo | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G11 | #104 fix: conflitos de optimistic lock passam a ser registrados e purgados | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G12 | #106 fix: acesso de admin quebrado - reconcilia as duas fontes de papel e c | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G13 | #169 feat: persistir transcrições no banco e corrigir allTranscriptsRef (E0 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G14 | #309 test: congela a validação de IP literal que a geo usa (resgate de outr | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G15 | #388 fix: tempo de espera da chamada passa a ser calculado a partir dos hol | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G16 | #389 fix: tempo de espera da chamada passa a ser calculado pelos hold_event | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G17 | #406 chore(deps): bump supabase/setup-cli from 1 to 3 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G18 | #408 chore: verify_jwt declarado para as 99 edge functions (etapa 054) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G19 | #415 chore(deps): bump the minor-and-patch group with 55 updates | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G20 | #418 chore(deps): bump the minor-and-patch group across 1 directory with 54 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G21 | #419 chore: supabase/setup-cli de v1 para v3.2.0 pinado por SHA | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G22 | #420 chore(deps): bump the minor-and-patch group across 1 directory with 53 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G23 | #421 feat: assinatura HMAC no email-inbound (etapa 014) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G24 | #422 feat: assinatura HMAC no whatsapp-inbound (etapa 013) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G25 | #427 infra: Content-Security-Policy em modo Report-Only (etapa 026) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G26 | #449 fix: decide o pais pela borda e tira o HTTP em claro da geolocalizacao | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G27 | #459 fix: lock otimista recusa update sem version e sonda que prova (etapa  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G28 | #462 ci: guard contra timestamp duplicado de migration (etapa 289) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G29 | #463 docs: documentar as variaveis de ambiente e cobrar no CI (etapa 290) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G30 | #467 fix: locale explicito em data e numero, com guard (etapa 277) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G31 | #471 chore: auditoria de dependencias reprova de verdade, sem baseline (eta | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G32 | #474 ci: guard de timestamp duplicado de migration e actions fixadas por SH | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G33 | #480 chore: catálogo de edge functions regenerado e cobrado no CI | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G34 | #485 chore(deps): bump de 53 pacotes com consumidores ajustados e lock rege | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G35 | #490 fix: bun.lock alinhado ao package.json na main | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G36 | #498 feat: guard da fila de migrations no CI (etapa 289) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G37 | #500 infra: CSP em modo somente-relatorio no vercel.json (etapa 026) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G38 | #501 chore: bump de 53 pacotes reaplicado sobre a main atual | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G39 | #502 chore: eslint 9 com react-hooks 7 (regras do React Compiler desligadas | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G40 | #505 fix(deps): auditoria de dependencias reprova sem baseline (etapa 282) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G41 | #507 feat(geo): consulta de geolocalizacao unificada no servidor (etapa 228 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G42 | #509 perf(banco): indice em call_sessions.created_at (etapa 241) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G43 | #510 fix: gravar historico da reordenacao de favoritos so apos persistir (e | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G44 | #513 feat: agregar ranking de qualidade e origens de alerta no banco (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G45 | #514 feat(status): agrega as duas consultas da pagina publica no banco (eta | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G46 | #515 feat(insights): agrega as metricas de insights de contato no banco (et | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G47 | #516 perf(banco): índice de call_quality_metrics derivado do uso medido (et | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G48 | #517 perf(banco): índices trigram para as buscas por substring reais (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G49 | #518 feat(edge): melhor horario no fuso da operacao e sem N+1 (etapas 116 e | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G50 | #520 infra(ci): Deno e setup-bun fixados por SHA, sem curl / sh (etapa 289, | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G51 | #522 infra(ci): guard do catálogo de edge functions (etapa 287, A-112) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G52 | #524 infra(deps): um lockfile so, npm publico, package-lock removido (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G53 | #525 feat(admin): agrega no banco as listagens administrativas e os insight | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G54 | #526 fix(status): bucket de dia na pagina publica passa a usar UTC | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G55 | #530 feat(edge): melhor horario no fuso da operacao e sem N+1 (etapas 116 e | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G56 | #536 perf(banco): indice em call_sessions.created_at (etapa 241) — substitu | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G57 | #537 perf(banco): indice de call_quality_metrics derivado do uso medido (et | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G58 | #538 perf(banco): indices trigram para as buscas por substring reais (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G59 | #540 feat(edge): melhor horario no fuso da operacao e sem N+1 (etapas 116 e | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G60 | #541 feat(admin): agrega no banco as listagens administrativas (etapas 238  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G61 | #542 fix(scorecard): rubrica unica nas duas edges e avaliacao por IA nasce  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G62 | #543 fix(best-time): calcular a melhor hora no fuso da operacao, nao em UTC | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G63 | #545 fix(db): remove os dois indices exatamente redundantes (etapa 138) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G64 | #550 fix(banco): CHECK no status de call_sessions (etapa 147) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G65 | #552 feat(ci): conferir se a migration esta aplicada pelo objeto (etapa 135 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G66 | #554 fix(banco): CHECK nas colunas governadas por regra (etapa 139) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G67 | #555 fix(banco): CHECK nas 13 colunas de tipo restantes (etapa 140) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G68 | #556 feat(retencao): apaga logs antigos em lotes com prazo por classe (etap | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G69 | #558 feat(scorecard): uma rubrica só para as duas rotas de avaliação (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G70 | #562 fix(fila): um limiar e uma janela para o nivel de servico (etapa 103) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G71 | #564 fix(sla): adiar ou fechar a conversa nao pode subir a conformidade (et | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G72 | #565 test(banco): suite de RLS 52/52 em Postgres descartavel (etapa 053) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G73 | #567 feat(voip): senha de tronco SIP so no Vault e remocao do XOR (etapas 0 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G74 | #569 feat(infra): CSP bloqueante com a lista levantada do bundle (etapa 026 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G75 | #570 feat: etapas de banco e indices (incorpora #536-#564) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G76 | #571 fix(banco): etapa 241 — índice de call_sessions.created_at decidido co | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G77 | #572 fix(infra): fila de migrations não pode marcar como aplicado por slug  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G78 | #573 fix(banco): restringe a authenticated as 6 policies que anon ainda ava | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G79 | #574 fix(banco): etapas 242 e 243 registradas no repositorio + progresso de | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G80 | #575 feat(etapa022): senha SIP so no Vault e remocao da coluna XOR | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G81 | #577 feat(banco): derruba a coluna XOR da senha de tronco SIP (regra 8) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G82 | #578 feat(banco): derruba a coluna XOR da senha de tronco SIP (etapas 018/0 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G83 | #579 fix(banco): recupera migrations das etapas 139/140/147/255 que ficaram | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G84 | #582 feat(ci): conferir se a migration esta aplicada pelo objeto (etapa 135 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G85 | #583 feat(admin): agregar no banco as metricas das telas de auditoria (etap | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G86 | #584 fix(db): agregacoes das listagens administrativas (etapa 238, regra 8  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G87 | #586 fix(db): limiar do nivel de servico numa configuracao so (etapa 103, r | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G88 | #589 fix(db): recupera as migrations de indices que ficaram fora da main (e | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G89 | #591 fix(db): fuso dos padroes e RPC agregada por contato (etapas 116/248,  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G90 | #592 fix(db): metricas agregadas de contact insights (etapa 239, regra 8 -- | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G91 | #594 fix(db): abandono unico e ritmo dentro do limite no freio do discador  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G92 | #595 feat(sla): agendar a varredura de violacoes e aceitar o token do cron  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G93 | #597 feat(fonia): agendar o health check do tronco e fechar o furo da servi | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G94 | #600 fix(banco): vocabulario fechado nas colunas de status e tipo (etapas 1 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G95 | #601 docs(banco): tabelas sem consumidor medidas e decididas (etapa 149 --  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G96 | #602 fix(banco): CHECK nas colunas de tipo restantes (etapa 140 -- regra 8) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G97 | #603 feat(banco): retenção por classe de dado em lotes (etapa 255 -- regra  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G98 | #604 docs(qa): fecha as ondas 1/4/6, aposenta os documentos que mentiam e m | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G99 | #605 fix(banco): policies restantes deixam de ser avaliadas por anon (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G100 | #606 chore(edge): remove check-dnc e check-calling-hours; a regra continua  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G101 | #607 fix(hold-events): fecha orfaos preservando a linha e agenda consumo da | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G102 | #608 fix(db): freio do discador usa a mesma taxa de abandono do painel (eta | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G103 | #609 feat(infra): CSP bloqueante e cabecalhos de seguranca completos no dep | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G104 | #610 test(banco): suite de RLS 55/55 em Postgres descartavel (etapa 053 --  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G105 | #620 feat(infra): CSP bloqueante e cabecalhos completos no deploy (etapa 02 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G106 | #621 fix(banco): recupera em lote as migrations de 12 PRs antigas (regra 8) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G107 | #622 fix(banco): recria o limiar unico do nivel de servico (etapa 103) | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G108 | #623 fix(banco): transição de scorecard no banco + DDL de constraint (recup | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G109 | #624 fix(banco): agenda SLA e health check do tronco, retenção por classe e | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G110 | #625 test(banco): suíte de RLS roda completa em Postgres descartável (etapa | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G111 | #626 ci: guard da CSP bloqueante e conferência de migration pelo objeto (et | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G112 | #627 ci(migrations): fila não pode considerar aplicado o que só tem slug ig | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G113 | #628 fix(banco): lote final de recuperação — cron de SLA e tronco, retenção | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G114 | #629 ci(migrations): fila nao pode considerar aplicado o que so tem slug ig | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G115 | #630 fix(banco): agendamentos de SLA e tronco, retenção por classe, CHECKs  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G116 | #636 feat: espelho de colaboradores do DP e vinculo ramal -> colaborador | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G117 | #637 fix: resgata regressoes de regra de negocio e robustez de branches orf | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G118 | #640 feat(softphone): atalhos de teclado da chamada e Central de Ajuda | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G119 | #650 fix(edges): nao perder sugestao nem handoff quando a IA omite campo | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G120 | #656 feat: espelho de colaboradores do DP e vínculo ramal → colaborador (re | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G121 | #659 fix(storage): qualquer autenticado apagava gravacao de ligacao, export | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G122 | #690 fix: aderencia a escala passa a medir historico real de status | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G123 | #693 fix(storage): so admin/supervisor apaga gravacao, export e documento d | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G124 | #756 feat(ramais): liga o seletor de colaborador do DP na tabela de ramais | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G125 | #798 fix(seguranca): auditoria de RLS passa a cobrir a base de conhecimento | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G126 | #806 chore(infra): diagnosticar a fila de runners do CI | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G127 | #819 chore(deps-dev): bump typescript-eslint from 8.74.0 to 8.75.0 in the m | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G128 | #820 chore(deps): bump react-day-picker from 9.14.0 to 10.0.2 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G129 | #821 chore(deps): bump tailwindcss from 3.4.19 to 4.3.5 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G130 | #822 chore(deps): bump react from 18.3.1 to 19.3.1 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G131 | #823 chore(deps-dev): bump @types/node from 22.20.8 to 26.6.11 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G132 | #833 docs: remove marcadores de conflito deixados em auditoria-pendencias-2 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G133 | #837 docs(qa): registra A-365 (fila de runners travada) com a medicao de 0  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G134 | #855 perf(banco): apagar os 2 pares de policies realmente identicas (etapa  | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G135 | #873 feat(banco): devolve 33 tabelas para a publicacao realtime (sem meetin | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G136 | #874 fix(realtime): fecha a varredura - coaching, alertas, toque, sentiment | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G137 | #875 feat(ui): estado vazio explicativo nas telas de configuracao - ramais, | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G138 | #876 feat(ramais): devolve o vinculo com o colaborador do DP para a lista d | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G139 | #900 chore(deps-dev): bump typescript-eslint from 8.75.0 to 8.76.0 in the m | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G140 | #901 chore(deps): bump vite from 7.3.8 to 8.4.4 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G141 | #902 chore(deps): bump @hookform/resolvers from 5.9.2 to 7.0.21 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G142 | #903 chore(deps-dev): bump @types/react from 18.3.33 to 19.3.4 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G143 | #904 chore(deps-dev): bump eslint from 9.39.5 to 10.17.0 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G144 | #907 fix: despachante de eventos confere o segredo do cron no Vault | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G145 | #933 docs(auditoria): relatorio de auditoria front-end de src/ em 2026-12-2 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G146 | #937 chore(deps-dev): bump typescript-eslint from 8.76.0 to 8.77.0 in the m | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G147 | #938 chore(deps-dev): bump @eslint/js from 8.57.1 to 10.0.1 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G148 | #940 chore(deps): bump framer-motion from 12.43.0 to 15.0.3 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G149 | #941 chore(deps): bump lucide-react from 0.577.0 to 1.96.0 | B | dependabot: bump de versao; mesma classe da #938, o ESLint 10 quebra o Lint por no-useless-assignment |
| G150 | #949 fix(edge): quatro funções leem com a sessão de quem pede | A | as quatro edges ja leem com a sessao de quem pede na main; score-call diff=0; a main tem `semRegra` que a #949 nao tem |
| G151 | #986 feat(indicadores): porta indicadores-360 para o Promo 360 | A | os 5 arquivos sao os mesmos da #993, que esta aberta e marcada — o conteudo segue vivo nela |
| G152 | #994 fix: lista de nao-perturbe reconhece o numero com e sem 55 | A | fase anterior da mesma linha da #996 (12 arquivos + mais), absorvida |
| G153 | #995 fix: volta da discagem devolve o banco ao original | A | fase anterior da mesma linha da #996 (12 arquivos + mais), absorvida |
| G154 | #998 feat(lead): ligacao de entrada sem contato vira lead.captado para o Si | A | a main tem versao estritamente melhor (direction is distinct from, gatilho com WHEN, campo campanha, bloco de conferencia do barramento, revoke sem grant) |

## F2 — o que o Git tem e a main nao (ramos, stashes)
| id | item | veredito | prova |
|---|---|---|---|
| G155 | 60 heads remotos fora da main: 1 ANCESTRAL, 59 DIFERE (1 so merge, 58 com conteudo) | A | agrupados por tema abaixo; o conteudo unico relevante e o teto de IA, ja superior na main |
| G156 | 5 ramos `feat-ia-com-reserva-*` (27/12) | A | o teto diario JA esta na main: `20261227050000_teto_diario_ia.sql` (`public.ia_reservar`) + `_shared/ai-chat.ts` central, arquitetura superior ao dos ramos |
| G157 | 4 edges chamam IA sem passar pelo teto: embed-kb-article, generate-coaching, generate-meeting-summary, ocr-virtual-fax | C | 2 delas tem codigo pronto em ramo (generate-coaching, generate-meeting-summary); as outras 2 sao trabalho novo. Retomar com `_shared/ai-chat.ts` da main |
| G158 | PR #943 (`copilot/fila-192`) | E | regressao: apaga `carregarGravacao()` |
| G159 | stash: 1 linha em `supabase/voltas/20261229_discagem_decidida_no_banco.sql` | C | conteudo unico nao esta na main; levar a linha |
| G160 | stash: `verify-voice/__tests__/papel.test.ts` (75 linhas) + `handler.ts`, 4 arquivos | C | teste novo de papel nao esta na main |
| G161 | stash: 12 linhas em `20261129220000_queue_health_watchdog.sql` | C | ajuste nao esta na main |
| G162 | stash: 24 arquivos, -620 linhas (resgate de 06/12) | B | e um revert do que virou a main; conteudo ja esta la |
| G163 | stash: `src/hooks/useScorecards.ts` (22/-18) | C | refatoracao nao esta na main |

## F3 — apagados na historia e ausentes hoje
| id | item | veredito | prova |
|---|---|---|---|
| G164 | `src/components/contacts/useBitrixSync.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G165 | `src/components/settings/BitrixIntegration.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G166 | `src/components/settings/BitrixSyncStatus.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G167 | `src/components/settings/__tests__/BitrixIntegration.preservaConfig.test.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G168 | `src/components/ui/animations.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G169 | `src/components/ui/aspect-ratio.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G170 | `src/components/ui/breadcrumb.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G171 | `src/components/ui/carousel.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G172 | `src/components/ui/chart.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G173 | `src/components/ui/context-menu.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G174 | `src/components/ui/drawer.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G175 | `src/components/ui/hover-card.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G176 | `src/components/ui/input-otp.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G177 | `src/components/ui/menubar.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G178 | `src/components/ui/navigation-menu.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G179 | `src/components/ui/pagination.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G180 | `src/components/ui/resizable.tsx` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G181 | `src/components/ui/use-toast.ts` | A | apagado em `60488ab2b` — chore(ui): remove 14 primitivos orfaos e as 9 deps exclusiva |
| G182 | `src/hooks/__tests__/useAlertsExport.test.ts` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desliga ex |
| G183 | `src/hooks/__tests__/useBitrix.coverage.test.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G184 | `src/hooks/__tests__/useBitrixAndWebAuthn.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G185 | `src/hooks/__tests__/useDataLakeExports.test.tsx` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desliga ex |
| G186 | `src/hooks/__tests__/useMultiChannelCall.bitrixBridge.test.tsx` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G187 | `src/hooks/useAlertsExport.ts` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desliga ex |
| G188 | `src/hooks/useBitrix.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G189 | `src/hooks/useDataLakeExports.ts` | E | apagado em `31aaa2c1d` — feat(exportacoes): retira os botoes de exportar e desliga ex |
| G190 | `src/lib/__tests__/bitrix-sync-status.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G191 | `src/lib/bitrix/__tests__/retry.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G192 | `src/lib/bitrix/circuit-breaker.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G193 | `src/lib/bitrix/retry.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G194 | `src/lib/bitrix/sync-log.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G195 | `src/pages/admin/DataExport.tsx` | E | apagado em `95e63d33a` — fix(exportacao): tira do Hello a exportacao integral do Data |
| G196 | `supabase/functions/bitrix-api/__tests__/index.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G197 | `supabase/functions/bitrix-api/__tests__/upstream-falha.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G198 | `supabase/functions/bitrix-api/index.test.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G199 | `supabase/functions/bitrix-api/index.ts` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |
| G200 | `supabase/functions/cleanup-lock-conflicts/__tests__/cron_auth_test.ts` | A | apagado em `5318ba91e` — [NAO APLICAR AINDA] fix(banco): registro de login, auditoria |
| G201 | `supabase/functions/cleanup-lock-conflicts/index.test.ts` | A | apagado em `5318ba91e` — [NAO APLICAR AINDA] fix(banco): registro de login, auditoria |
| G202 | `supabase/functions/cleanup-recordings/__tests__/retencao_test.ts` | A | apagado em `9e3c09045` — feat(gravacoes): escuta e transcrição por papel, tela e entr |
| G203 | `supabase/functions/email-inbound/__tests__/index.test.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflow par |
| G204 | `supabase/functions/email-inbound/index.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflow par |
| G205 | `supabase/functions/email-inbound/schema.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflow par |
| G206 | `supabase/functions/email-inbound/schema_test.ts` | E | apagado em `221b397c0` — infra: tira email-inbound (sem chamador) e cria workflow par |
| G207 | `supabase/tests/call_sessions_bitrix_call_id_rls_test.sql` | E | apagado em `db8226510` — feat(crm): remove o Bitrix24 e usa o CRM proprio do ecossist |

## F4 — desligado (teste pulado, botao sem acao, tela sem entrada)
| id | item | veredito | prova |
|---|---|---|---|
| G208 | testes `.skip`/`.todo`/`xit` | B | 0 no repositorio |
| G209 | "em breve", `onClick` vazio | B | 0 |
| G210 | TODO no codigo | B | os 7 achados sao a palavra portuguesa "TODOS" em comentario |
| G211 | ContactDetailSheet, CreateContactDialog | A | ESTAO ligados: `lazy()` em `src/pages/Contacts.tsx:22,25` e renderizados nas linhas 393 e 404 |
| G212 | LiveTranslationPanel | A | ESTA ligado: `lazy()` em `src/pages/Calls.tsx:19` e renderizado na linha 67 |

## F5 — banco (producao cfmlmcdyjuotqobjapng, so leitura)
| id | item | veredito | prova |
|---|---|---|---|
| G213 | 74 `.rpc()` do codigo x 359 funcoes de producao | A | 71 existem; as 3 que faltam sao abaixo |
| G214 | `promo-tarefas` chama `tarefas_api_atualizar`, `tarefas_api_listar`, `tarefas_processar_evento` | E | kit vendorizado em `_shared/promo-tarefas/` SEM nenhum chamador (0 imports fora do proprio kit) e sem tabela `tarefa*` em producao. Codigo inerte, nao e bug |
| G215 | migrations das PRs juntadas (#993, #996, #999, #1003) | D | NAO aplicadas em producao: 0 objetos. Correto: juntar na main nao aplica DDL. Depende do workflow `Aplicar migration (manual)` |
| G216 | ledger `supabase_migrations.schema_migrations` | B | tem so 3 colunas (version, statements, name) e 0 linhas dessas migrations; nao serve de fonte, conferir por objeto |

## F6 — planejado e nao feito
| id | item | veredito | prova |
|---|---|---|---|
| G217 | VoIP em producao (`voip_recommendation_actions`, `call_quality_metrics`) | B | 0 registros: nao ha trafego VoIP, nao e defeito |
| G218 | e-mail por Resend (`RESEND_API_KEY`, `FROM_EMAIL`, `ADMIN_EMAIL`) | D | os 3 secrets nao existem no projeto. Depende do dono abrir conta no Resend e verificar o dominio |
| G219 | alerta real por e-mail | D | mesma dependencia do G2 |

## Andamento
| onda | fonte | estado |
|---|---|---|
| 2 | F1 | fechada |
| 2 | F2 | fechada |
| 2 | F3 | fechada |
| 2 | F4 | fechada |
| 2 | F5 | fechada |
| 2 | F6 | fechada |
