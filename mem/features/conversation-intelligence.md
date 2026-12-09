---
name: Conversation Intelligence
description: Análise da conversa gravada — talk ratio, momentos-chave, cards de batalha em tempo de chamada, timeline de coaching e biblioteca pesquisável.
type: feature
---

Componentes em `src/components/conversation-intelligence/`:

| Componente | Papel |
|---|---|
| `CallPlayerWithTranscript.tsx` | player da gravação sincronizado com a transcrição (trechos clicáveis) |
| `TalkRatioChart.tsx` | proporção de fala agente × cliente (edge `analyze-talk-ratio`, etapa 136) |
| `KeyMomentsTimeline.tsx` | momentos-chave da conversa |
| `LiveSentimentGraph.tsx` | sentimento ao longo da chamada (edge `analyze-sentiment`) |
| `BattleCardAlert.tsx` | alerta de card de batalha em tempo de chamada (`useBattleCardDetection`) |
| `CoachingTimeline.tsx` | linha do tempo de coaching do agente (`src/pages/Coaching.tsx`) |
| `HighlightedSnippet.tsx` | trecho destacado da transcrição |

Resumo executivo: `src/components/executive/ConversationIntelligenceCard.tsx`.
Biblioteca pesquisável de chamadas: `src/pages/CallLibrary.tsx`.
