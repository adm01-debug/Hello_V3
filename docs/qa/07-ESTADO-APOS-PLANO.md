# Estado do sistema depois do plano

**Medido em 2026-12-05**, contra produção (`cfmlmcdyjuotqobjapng`) e contra este checkout (`main` = `3e55897b` antes das PRs desta rodada). Cada número traz o comando que o produziu. **Onde não consegui medir, está escrito "não medido" e o motivo** — esta é a informação mais valiosa do documento.

## 1. Banco (produção)

| Número | Valor | Comando |
| --- | --- | --- |
| Índices com estatística | 716 | `GET /rest/v1/index_usage` + `count=exact` |
| Índices com `idx_scan = 0` | 296 | `GET /rest/v1/unused_indexes` + `count=exact` |
| Tabelas no cache do PostgREST | 285 | `GET /rest/v1/` (OpenAPI) |
| `call_sessions` | 101 linhas (todas `completed`) | `GET /rest/v1/call_sessions?select=status` |
| `audit_logs` | 334 linhas | contagem REST |
| `cron.job_run_details` | 166 linhas (155 kB) | medição da auditoria, não refeita |
| Migrations no repositório | **336**, todas com timestamp único, **336/336 aplicadas e 65/65 testes de RLS verdes em banco limpo** (2026-12-06) | `scripts/ci/apply-migrations.sh` + `scripts/ci/run-rls-tests.sh` (job `banco-descartavel`) |
| Rotinas de retenção | criadas nas PRs #603 | ver §4 |

## 2. Código (checkout)

| Número | Valor | Comando |
| --- | --- | --- |
| Etapas do plano com estado registrado | **296** (280 concluídas, 16 abertas) | `grep -c '^- \[[ x]\]' docs/qa/05-PROGRESSO.md` |
| Type-check | **não medido nesta rodada** — o CI roda `Lint • Type-check • Test • Build` em toda PR e está verde nas PRs de escopo comum mergeadas hoje (#598, #599) | workflow `ci.yml` |
| Testes | ver a mesma CI | `vitest run` no job |
| Guards de edge (`R11-fetch-sem-prazo`, catálogo) | exit 0 | `node scripts/inventario/gerar-catalogo-edges.mjs --check` |
| Páginas públicas | 4 auditadas, sem achado bloqueante | `docs/qa/06-PAGINAS-PUBLICAS.md` §4 |
| Tamanho do bundle, re-renders do softphone, consultas/min do painel | **não medido** — exige navegador | ver `06-ONDA6-FECHAMENTO.md` |

## 3. O que ficou aberto, por tipo

| Tipo | Etapas | Por quê |
| --- | --- | --- |
| Depende de decisão do dono | 068, 149, 162, 255 (parte de `audit_logs`), 280, 294 | remoção/guarda de dado ou de endpoint publicado |
| Aguarda deploy das migrations (regra 8) | 104, 119, 135, 139, 140, 147, 151, 227, 238, 242, 243, 255, 294 | PR aberta, banco só leitura para o agente |
| Depende de ambiente que não é o meu | 053 (Postgres descartável no CI), 256/257/258 (EXPLAIN e navegador) | requer psql local / sessão de navegador |
| Verificação manual | 065, 083 | precisa de chamada real com transcrição / deploy da edge de fila |

## 4. Documentos aposentados

- `SYSTEM_FEATURES.md` — 185 itens, **todos** marcados como prontos, datado de 2026-03-15: passa a ter cabeçalho de **histórico**, com ponteiro para este documento.
- `ESTADO_ATUAL.md` — auditoria de 2026-08-16 sobre o commit `9160623`: mesmo tratamento.
- `docs/adr/` — 53 ADRs, todos "Aceito": o cabeçalho do diretório passa a dizer que "Aceito" não significa "em vigor"; o estado vigente é este documento.
- **Fonte da verdade de pendências:** `docs/qa/05-PROGRESSO.md`, mantido etapa a etapa.

## 5. Regra que torna este documento confiável

Todo documento de estado deste repositório precisa trazer **a data** e **o comando** que produziu cada número. Documento sem isso é **histórico**, não estado. Está escrito em `AGENTS.md`.