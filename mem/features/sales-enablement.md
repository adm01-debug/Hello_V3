---
name: Sales Enablement
description: Cadências, trackers, playlists de ligação, scorecards e cards de batalha do funil de vendas.
type: feature
---

Recursos de apoio à execução comercial, todos apoiados por tabelas próprias com RLS:

| Recurso | Página | Hook | Tabelas |
|---|---|---|---|
| Cadências (matrícula e passos) | `src/pages/Cadences.tsx` | `useCadences` | `cadences`, `cadence_steps`, `cadence_enrollments` |
| Trackers (palavras-chave detectadas na fala) | — | `useTrackers` | `trackers`, `tracker_matches` |
| Playlists de ligação | — | `useCallPlaylists` | `call_playlists`, `playlist_items` |
| Scorecards | `src/pages/Scorecards.tsx` | `useScorecards` | `scorecard_templates`, `scorecard_criteria`, `scorecard_responses`, `call_scorecards` |
| Cards de batalha | `src/pages/CallLibrary.tsx` | `useBattleCardDetection`, `useObjectionLibrary` | `battle_cards`, `battle_card_triggers`, `objection_library` |
| Forecast de negócio | `src/pages/Deals.tsx` | `useDealForecast`, `useDealPipelineTrend` | métricas sobre `deals` |

Health do negócio e evolução do funil usam `useDeals` e `useAccounts` (não há tabela de health dedicada: o score é
derivado no cliente a partir dos campos do deal).

Cada hook tem teste de CRUD/cobertura em `src/hooks/__tests__/`.
