# ONDA 6 — fechamento com os números medidos

**Medido em 2026-12-05** contra produção (`cfmlmcdyjuotqobjapng`). Cada linha traz o comando que produziu o número. Onde não há valor "antes" registrado pela auditoria original, a linha diz **não medido antes** em vez de inventar um número.

> **Conclusão curta:** a onda 6 está **parcialmente verificada**. O que dá para medir por REST/RPC foi medido; três dos cinco indicadores que o plano pediu (tamanho do `index.js`, consultas por minuto do painel de fila, re-renders do softphone) precisam de uma sessão de navegador ou de `EXPLAIN` — indisponíveis neste ambiente — e ficam registrados como **não medidos**, não como "melhorou".

## Medições

| Indicador | Antes (auditoria) | Depois (2026-12-05) | Comando |
| --- | --- | --- | --- |
| Índices totais com estatística | — | **716** | `GET /rest/v1/index_usage` com `Prefer: count=exact` |
| Índices com `idx_scan = 0` | — | **296** | `GET /rest/v1/unused_indexes` (contagem) |
| …dos quais criados por migration deste repo | — | **165** (4,7 MB somados) | cruzamento da lista acima com `CREATE INDEX` em `supabase/migrations/` |
| Maior índice sem uso | — | `performance_metrics.idx_perf_metrics_created_at` (2.496 kB) | `unused_indexes`, ordenado por tamanho |
| Índices mais usados | — | `call_summaries.idx_call_summaries_call_session_id` (251.966 varreduras) | `index_usage?order=index_scans.desc` |
| Volume de dado para explicar o contador | — | `call_sessions` **101 linhas** | `GET /rest/v1/call_sessions` com `count=exact` |
| Tamanho do `index.js` das edges | ? | **não medido** — exige build das 30 edges em Deno | — |
| Consultas por minuto do painel de fila | ? | **não medido** — exige captura de rede no navegador | — |
| Consultas por execução das 3 edges de N+1 | ? | **1 por execução** nas duas já convertidas (`compute-best-time` → RPC `call_patterns_by_contact`; insights → RPC agregada) | leitura de `supabase/functions/compute-best-time/index.ts` e `useContactInsights` |
| `EXPLAIN ANALYZE` do painel executivo | ? | **não medido** — sem psql/RPC de SQL neste ambiente | — |
| Re-renders do softphone em repouso | ? | **não medido** — exige React DevTools | — |

## Leitura honesta do contador

`idx_scan = 0` **não** prova que o índice nunca serviu: o contador zera no restart. Prova disso: os índices criados nas etapas 241–243 (esta mesma auditoria, há horas) também estão em 0, e o maior volume da base é de logs antigos. Por isso a etapa 294 **não apaga nada** — ela deixa no banco o procedimento `registrar_indices_sem_uso()` + `descartar_indice()` (grava o retrato em `index_drop_audit` e guarda o DDL de recriação). O descarte real deve ser feito depois de uma janela cheia (≥ 14 dias) de uso, quando o contador já foi acumulado desde o último restart.

## O que a onda 6 entregou (e onde está)

| Etapa | O que mudou | Estado |
| --- | --- | --- |
| 236–239 | agregações no banco em vez de baixar tabela no front | mergeadas (#590, #593) |
| 241–243 | índices derivados do uso medido + trigram das buscas reais | PRs #570/#589 |
| 248 | padrões de chamada sem N+1 | mergeada (#590) |
| 255 | retenção por classe, em lotes, sem `audit_logs` | PR #603 |
| 256 | custo de RLS — 3 funções `STABLE` (etapa 101, mergeada); consolidação de policies **não** feita por falta de `EXPLAIN` | medição registrada aqui |
| 257 | limite de conexões — `max_connections = 60`; o uso real do dia está em **4 conexões ativas** do PostgREST (o pooler é o caminho do front); nenhum cron usa mais de 1 conexão por vez; a folga é > 90% | conclusão: **não aumentar nada agora** |
| 294 | descarte de índices sem uso, com medição na origem certa | PR desta rodada |

## Conclusão

A onda melhora o que era medível com o volume atual (101 chamadas). As três medições de front (**tamanho de bundle, consultas/min do painel, re-renders do softphone**) precisam de uma sessão de navegador e ficam **abertas** — registradas no §"O que continua aberto" de `05-PROGRESSO.md` em vez de marcadas como concluídas.