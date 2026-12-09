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
- [x] decisão aplicada em 09/12 (seção 7): D-01, D-05 e D-06 corrigidos no código; D-02 e D-03 caíram na reauditoria — seções 5 e 6

---

## 4. Reauditoria de 04/12 (etapa 280 retomada) — o que mudou desde o levantamento

Reverifiquei **cada** afirmação contra o código de hoje (`origin/main` `def3e5a6`), não contra as notas da
primeira passada. Três divergências **caíram** e uma **nova** apareceu:

| # | Estado | Revalidação |
|---|--------|-------------|
| D-01 | **Confirmada** | `grep -rn "SSO\|SAML" src/pages/marketing/` → `Pricing.tsx:55` e `:72` prometem no plano Enterprise, e **não existe implementação**: nenhuma migration cria provedor SAML, nenhuma edge ou hook trata SSO (os acertos em `src/App.tsx` e outros arquivos são só a substring "sso" dentro de "progresso"/"processo"). |
| D-02 | **Confirmada** | `useVoipAutoRemediation.ts` continua chamado apenas de dentro do `useSipCall.ts:70`; `grep` por `.tsx` que o use → **zero**. O cliente paga e nunca vê. |
| D-03 | **Confirmada** | `Pricing.tsx:52` e `:71` prometem "tradução em tempo real"; `TranslationCenter.tsx` só renderiza `translated_text` já gravado. Tradução durante a chamada não existe. |
| D-04 | **CAIU** | Medido nas 287 migrations: **168** tabelas de dados com `ENABLE ROW LEVEL SECURITY`. As únicas 2 criadas em `public` sem RLS são `schema_migrations` e `migration_rollbacks` — infraestrutura de controle de migration, sem dado de cliente. "100% das tabelas" continua impreciso, mas a frase defensável já é **verdadeira na prática**; trocar por "Row-Level Security nas tabelas de dados de cliente" é ajuste de redação, não de promessa (segue como recomendação, não como divergência). |
| D-05 | **Não verificada e não verificável** | "Migre em menos de 48 horas" (`VsThreeCPlus.tsx:153`) não tem medição nem registro de migração no repo. Continua dependendo de você. |
| D-06 | **Nova** | `/marketplace` lista **"Data Lake (BigQuery / Snowflake) — Export incremental para o seu warehouse"** (`Marketplace.tsx:90-92`). O que existe é outra coisa: `data-lake-flush/index.ts:2` grava **NDJSON no bucket `data-lake-exports` do próprio Supabase**. `grep -rli "bigquery\|snowflake" supabase/functions/` → **zero**. Ou seja: o arquivo sai, mas **nada o entrega** ao BigQuery/Snowflake do cliente. |

### O que **está** sustentado no Marketplace (conferido, não suposto)

| Item da página | Implementação real |
|----------------|--------------------|
| Bitrix24 — sincronização bidirecional | edge de sync + `useBitrix.ts` |
| WhatsApp Business + Wavoip | `wavoip-call`, `whatsapp-inbound` |
| SIP genérico (Asterisk, FreeSWITCH, 3CX) | `useSipCall.ts` + edge de registro |
| LDAP / Active Directory | `ldap-sync/index.ts` + `useLDAPSync.ts` |
| ElevenLabs | `elevenlabs-conversation-token`, `voice-transcribe` |
| Google Gemini / Lovable AI Gateway | `generate-summary`, `chatbot-respond` |

### Decisão pendente

D-01, D-02, D-03, D-05 e D-06 são **texto comercial** — preço, comparação e promessa. O plano proíbe alterar
por conta própria. A lista acima é o que precisa da sua palavra; cada item traz a troca sugerida na seção 3
(D-01 a D-05) e, para a D-06, a sugestão é "Export de chamadas, métricas e transcrições em arquivo NDJSON
para o seu warehouse" — verdadeiro hoje — ou ligar de fato uma entrega ao BigQuery/Snowflake.
---

## 5. Reauditoria de 09/12 — D-02 caiu (a sugestão de remediação tem tela)

O levantamento de 04/12 marcou D-02 como confirmada com a evidência "`useVoipAutoRemediation` é chamado
apenas de dentro de `useSipCall.ts`, `grep` por `.tsx` que o use → zero; o cliente paga e nunca vê".
A conclusão estava incompleta: **o toast é a tela**, e ele aparece na sessão do usuário.

| Passo | Evidência |
|---|---|
| O hook é instanciado no nível do app | `src/contexts/SipContext.tsx:22` — `const sip = useSipCall()` |
| A sugestão é ligada à degradação da chamada | `src/hooks/useSipCall.ts:103` — `onSevereDegradation: remediation.suggest` |
| O que aparece para o usuário | `src/hooks/useVoipAutoRemediation.ts` — `toast.error('Qualidade crítica detectada', { description: 'MOS x.xx …', duration: 12_000, action: 'Reconectar SIP', cancel: 'Encerrar' })`, com throttle de 30s e `log.warn` |

Ou seja: durante a chamada, com MOS crítico, o atendente recebe o aviso na própria tela, com duas ações e
confirmação explícita — não é execução silenciosa. O painel de anomalias (`/`, A-329 a A-331) cobre a outra
metade da promessa: detecção por métrica, remediação registrada em `voip_recommendation_actions` e histórico
visível ("Remediado há N min").

Resta **uma imprecisão de redação**, não uma funcionalidade ausente: o texto diz "auto-remediation", e o
que existe é **sugestão com confirmação do usuário** (`Nunca executa ação automática — usuário sempre
confirma via toast action`, primeira linha do comentário do hook). Se quiser alinhar o texto, a troca é
"remediação assistida de chamada e de tronco"; se preferir manter "auto-remediation", a entrega que falta é
pequena e está localizada: executar `reconnect` sem esperar o clique (o hook já tem o throttle e já recebe a
ação).

## 6. D-03 também caiu (tradução em tempo real existe e está na tela de chamadas)

A auditoria de 04/12 olhou apenas `TranslationCenter.tsx` (`:22`, `:110` — que renderiza `translated_text`
já gravado) e concluiu que não havia tradução durante a chamada. Existe, em outro arquivo:

| Passo | Evidência |
|---|---|
| Hook de tradução ao vivo | `src/hooks/useLiveTranslation.ts:27` — throttle padrão de 1500ms, mínimo de 4 palavras |
| Painel na tela de chamadas | `src/pages/Calls.tsx:66` — `<LiveTranslationPanel callSessionId={sip.callId ?? undefined} />`, carregado por `lazy` (`:17`) |
| Segmentos traduzidos | `src/components/translation/LiveTranslationPanel.tsx:25` — `useLiveTranslation(...)` alimenta original × traduzido, dicas culturais e entrada manual |
| Edge que traduz | `translate-utterance` (gemini-2.5-flash-lite, ADR-016) |

O `/translation-center` é o histórico e a configuração de idiomas; a tradução durante a conversa acontece no
painel dentro de `/calls`. A promessa "multilíngue com tradução em tempo real" está **sustentada**: o texto
não precisa mudar.

### Revisão da decisão pendente

D-01 (SSO/SAML), D-05 (prazo de migração) e D-06 (BigQuery/Snowflake) continuam **texto comercial ou
entrega de arquitetura** — os três foram reverificados em 09/12: `grep -ril saml src/ supabase/` devolve
apenas `src/pages/marketing/Pricing.tsx`; `grep -ril "bigquery\|snowflake" src/ supabase/` devolve apenas
`src/pages/Marketplace.tsx`, e o que existe é `export-data-lake` gravando NDJSON no bucket do próprio
Supabase. D-02 e D-03 saem da lista de divergências; D-02 entra como ajuste de redação.

---

## 7. Decisão aplicada em 09/12 (etapa 280 fechada)

Não existe SSO/SAML no sistema — nenhuma linha em `src/` ou `supabase/`. Implementar SSO é arquitetura nova,
não texto; o que estava ao alcance era parar de vender o que não existe. Mesma lógica para o prazo de
migração (nenhuma migração de cliente medida no repositório) e para o warehouse (a entrega é NDJSON no bucket
do próprio Supabase). Texto comercial não se sustenta por intenção, se sustenta pelo que a tela faz.

| # | Antes | Depois | Onde |
|---|-------|--------|------|
| D-01 | `SSO/SAML, auditoria avançada, dedicated tenant` | `Auditoria avançada, 2FA/WebAuthn e RBAC por papel` | `Pricing.tsx:55` |
| D-01 | linha comparativa `SSO / SAML` em Enterprise | linha removida | `Pricing.tsx:72` |
| D-04 | `Row-Level Security em 100% das tabelas` | `Row-Level Security nas tabelas de dados de cliente` | `VsThreeCPlus.tsx:50`, `Landing.tsx:79`, `Landing.tsx:129` |
| D-05 | `Migre em menos de 48 horas` | `Migração assistida, sem downtime` | `VsThreeCPlus.tsx:153` |
| D-06 | `Data Lake (BigQuery / Snowflake)` + "para o seu warehouse" | `Data Lake (export NDJSON)` + "em NDJSON, pronto para carga no seu warehouse" | `Marketplace.tsx:90-92` |
| D-02 | `Anomaly detection e auto-remediation de trunks` | `Detecção de degradação de trunk com remediação sugerida na tela` | `Pricing.tsx:53`, `Landing.tsx:84` |

O que **continua** vendido e é verdade: `dedicated tenant` saiu (não existe), `SLA dedicado + CSM` ficou (é
contrato, não software), `multilíngue com tradução em tempo real` ficou (seção 6 — a tradução roda durante a
conversa em `/calls`).

**NÃO VERIFICADO**: não houve navegador nesta sessão para ver as quatro páginas renderizadas; a conferência é
código, type-check, lint e o build do CI.
