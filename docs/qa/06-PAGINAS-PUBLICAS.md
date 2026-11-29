# Páginas públicas de marketing — o que a página promete × o que o sistema faz

Etapa **280** do `04-PLANO.md`. Documento de **levantamento**: nenhum texto comercial foi alterado.
Preço, comparação com concorrente e promessa de funcionalidade são decisão do dono.

Método: para cada afirmação das páginas, procurei o código correspondente em `src/` e `supabase/`
(tela, rota registrada, hook, tabela). "Existe a palavra" não conta — só marquei **ok** quando há
tela alcançável ou fluxo ligado.

Páginas auditadas: `src/pages/marketing/{Pricing,VsThreeCPlus,Landing}.tsx` e `src/pages/Marketplace.tsx`
(a página `/status` já foi tratada na etapa 092).

---

## 1. Divergências que precisam de decisão

| # | Página | Afirmação | Estado real | Evidência |
|---|--------|-----------|-------------|-----------|
| D-01 | `/pricing` | "Enterprise: **SSO/SAML**, auditoria avançada, dedicated tenant" | **Não existe.** A palavra `SAML` aparece **apenas** neste arquivo em todo `src/` e `supabase/`; nenhuma tabela de provedor SAML nas migrations | `grep -rli saml src/ supabase/` → só `Pricing.tsx` |
| D-02 | `/pricing` | "Enterprise: anomaly detection **e auto-remediation de trunks**" | O mecanismo existe (`useVoipAutoRemediation.ts`), mas **não tem tela nem registro em log visível**: é chamado só de dentro do `useSipCall.ts:70`. O cliente paga por algo que acontece sem nunca poder ver | `grep useVoipAutoRemediation src/**/*.tsx` → nenhum |
| D-03 | `/pricing` | "Enterprise: multilíngue **com tradução em tempo real**" | Existe uma tela (`/translation-center`), mas ela **lê registros já traduzidos**; não há tradução durante a chamada | `TranslationCenter.tsx:22,110` — só renderiza `translated_text` |
| D-04 | `/vs/3cplus` | "Row-Level Security em **100% das tabelas**" | **Falso como está escrito.** A auditoria de RLS desta onda encontrou tabelas sem policy e um bug de policy já corrigido que voltou em 25/11 | ver PR #382/#383 e `docs/qa/onda-38-auditoria-producao.md` |
| D-05 | `/vs/3cplus` | "Migre em **menos de 48 horas**" | Sem medição. Nenhum registro de migração de cliente no repo | n/a |

## 2. Afirmações verificadas e sustentadas

| Afirmação | Onde está implementado |
|-----------|------------------------|
| Discador preditivo com IA | rota `/dialer` + edge function de discagem |
| Gravação e qualificação de chamadas | `/recordings`, `/qa` |
| Receptivo com filas priorizadas | `/queues` + `queue_members` |
| Inteligência de conversa (talk ratio, sentimento) | `/conversation-intelligence` |
| Sales Enablement (deals, cadências, forecast) | `/sales-enablement` |
| Workforce Management (escalas, adherence, forecast) | `/scheduling` + `AdherencePanel.tsx` (`roles: supervisor, admin`) |
| Voice Biometrics anti-fraude | `/voice-security` + `useVoiceBiometrics.ts` |
| Integração Bitrix24 | `Contacts.tsx`, `Marketplace.tsx` |
| Omnichannel WhatsApp | `/whatsapp` + edge de webhook |

## 3. Recomendação (não aplicada)

- **D-01** — ou entrega o SSO, ou sai da tabela comparativa. É a divergência mais séria: SSO/SAML é
  item de compra para conta Enterprise e hoje **não existe uma única linha de código**.
- **D-04** — trocar "100% das tabelas" por "Row-Level Security nas tabelas de dados de cliente".
  É verdade, é mais defensável e não promete algo que uma migration nova pode quebrar.
- **D-02 / D-03** — reescrever como o sistema realmente faz ("remediação automática de tronco" e
  "tradução de conversas"), sem "em tempo real".
- **D-05** — só manter o número se houver um caso real que o sustente.

## Checklist de conclusão

- [x] levantamento feito nas 4 páginas
- [x] cada afirmação ligada a código real ou marcada como divergente, com evidência
- [x] nenhum texto comercial alterado (decisão do dono)
- [ ] decisão do dono sobre D-01 a D-05
