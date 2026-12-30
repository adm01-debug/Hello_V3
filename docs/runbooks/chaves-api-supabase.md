# Runbook — Migração para o novo formato de chaves do Supabase

**Data:** 2026-12-24 · **Projeto:** `cfmlmcdyjuotqobjapng` · **Status:** preparado, aguardando o dono desligar as chaves legadas

As chaves legadas (`anon` e `service_role`, em JWT) dão lugar a `sb_publishable_*` (front) e `sb_secret_*` (servidor).
As legadas só deixam de valer quando são **desligadas no painel**. O desligamento vale para as duas juntas, é
reversível em um clique e não derruba quem está logado (o `JWT_SECRET` das sessões não muda).

## O que já está pronto

| Verificação (2026-12-24) | Resultado |
|---|---|
| Rotinas agendadas com JWT no comando (`cron.job`, `command LIKE '%eyJ%'`) | **0 de 33** |
| Funções do banco com JWT no corpo (`pg_proc.prosrc`) | **0** |
| Funções do banco que chamam edge | 2, nenhuma cita `anon`/`service_role` |
| Edges que leem o `role` de dentro do JWT de serviço | **0**: `voip-trunks-healthcheck` e `voip-failover-notifier` comparam a chave por igualdade com a própria env |

Nenhuma mudança de código é necessária.

## Antes de desligar

1. **Vercel (produção) e secrets do GitHub:** `VITE_SUPABASE_PUBLISHABLE_KEY` tem de começar com `sb_publishable_`.
   Se não começar, trocar e publicar o front primeiro. A variável de produção na Vercel é de 2026-11-22 e o valor
   **não foi lido** nesta preparação.
2. **Consumidores externos:** conferir N8N, workers MCP e o PABX por uso de `anon`/`service_role` legada.

## Desligar e provar

3. Supabase → Settings → API Keys → Legacy → **Disable**.
4. Em até 5 minutos: login; softphone registra; `health-check` com 200; um ciclo de `voip-trunks-healthcheck` com 200;
   nenhuma onda de 401 nos logs das edges.
5. Se algo falhar: mesmo painel → **Re-enable**. Volta em segundos, sem deploy.
6. Registrar a data aqui no topo (Status).
