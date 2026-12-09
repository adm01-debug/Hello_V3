---
name: VoIP Painel Unificado de Ramais
description: Rota /admin/extensions consolida agentes, trunks, dispositivos e QR em visão 360° (Onda 34), com health score, ações em massa e filtros de saúde (Onda 35).
type: feature
---

## Onda 34 — visão 360 (ADR-048)

`/admin/extensions` (`src/pages/admin/ExtensionsAdmin.tsx`) deixa de ser uma tabela por assunto e passa a consolidar
agentes + trunks + dispositivos + QR num só lugar.

- Hook `useExtensionsOverview` (`src/hooks/useExtensionsOverview.ts`): 4 queries em paralelo e assinatura realtime em
  `agents.status` — mudança de status aparece sem recarregar.
- Drawer por ramal com 4 abas (agente, trunk, dispositivo, QR) e deep-link entre elas.
- Testes: `useExtensionsOverview.scenarios.test.ts`.

## Onda 35 — health score e ações em massa (ADR-049)

- **Health score 0-100, calculado no cliente**: trunk +30, healthy +20, dispositivos +20, online +15, perfil +15.
- `HealthScoreBadge` (`src/components/admin/extensions/HealthScoreBadge.tsx`): verde ≥ 80, amarelo e vermelho abaixo,
  com tooltip listando o que está faltando. Teste em `HealthScoreBadge.test.tsx`.
- **Bulk ops** na tabela (`ExtensionsTable.tsx`): checkboxes e barra flutuante com 3 ações —
  atribuir trunk (`BulkAssignTrunkDialog`, DELETE + INSERT em lote), forçar offline (UPDATE em lote de `agents.status`)
  e exportar CSV (UTF-8 com BOM, separador `;`, 10 colunas).
- Filtro de saúde (Saudáveis / Atenção / Críticos) e card "Score Médio" no lugar de "Sem Dispositivos".

## Evidência

`docs/adr/048-onda-34-painel-unificado-ramais.md`, `docs/adr/049-onda-35-bulk-ops-health-score.md`.
