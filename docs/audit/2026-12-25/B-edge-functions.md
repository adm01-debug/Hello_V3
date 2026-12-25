# Hello V3 — Bloco B: Edge Functions

> Anexo da [auditoria técnica de 25/12/2026](../scorecard-final.md), que traz as notas e o plano consolidado. Quando houver diferença, vale o documento principal.
> Só leitura. Os trechos de código e SQL são **propostas não executadas**: revisar e testar no banco descartável antes de aplicar. Sem valor de segredo e sem dado pessoal.

Auditoria somente leitura de `supabase/functions` (100 funções + `_shared`) e `supabase/config.toml`, 25/12/2026. Caminhos sem prefixo são relativos a `supabase/functions/`.

## Tabela das 100 funções

| Função | verify_jwt | Quem autentica no código | Cliente do banco | Entrada | Limite de taxa | CORS | Teste próprio | Observação |
|---|---|---|---|---|---|---|---|---|
| `analyze-call` | true | getUser; com `?webhook=true`, HMAC (webhook_secrets) | usuário (RLS) | Zod | sim, fecha na falha | lista | sim (5) |  |
| `analyze-contact-profile` | true | getUser | service_role + usuário | mini-validador | sim, fecha na falha | lista | não | IDOR leitura+escrita |
| `analyze-live-utterance` | true | getUser | service_role + usuário | mini-validador | sim, fecha na falha | lista | não | IDOR escrita |
| `analyze-sentiment` | true | getUser | service_role + usuário | mini-validador | sim, fecha na falha | lista | não | IDOR escrita (sobrescreve resumo) |
| `analyze-talk-ratio` | true | requireUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `approve-password-reset` | false | getUser + is_admin_user | service_role + usuário | Zod | não | lista | sim (1) | link gerado e nunca enviado |
| `auto-scorecard` | false | token cron em ENV ou papel admin/supervisor | service_role + usuário | só presença | não | lista | sim (1) |  |
| `chat-widget-session` | false | nenhuma (público); posse por visitor_token | service_role | Zod | sim, abre na falha | lista | sim (1) |  |
| `chatbot-respond` | true | visitor_token da conversa OU getUser (sem dono) | service_role + usuário | Zod | sim, fecha na falha | lista | sim (4) | logado escreve em qualquer conversa |
| `check-alerts` | true | papel admin/supervisor | service_role + usuário | Zod | não | lista | não | botão do painel sempre 400 |
| `check-calling-hours` | true | getUser | usuário (RLS) | Zod | não | lista | sim (1) |  |
| `check-contact-alerts` | true | getUser | service_role + usuário | não lê corpo | não | lista | não | varredura global por qualquer logado |
| `check-dnc` | true | getUser | usuário (RLS) | Zod | não | lista | sim (1) |  |
| `check-goals` | true | getUser | service_role + usuário | não lê corpo | não | lista | não | varredura global por qualquer logado |
| `check-hold-alerts` | true | papel admin/supervisor | service_role + usuário | não lê corpo | não | lista | sim (1) |  |
| `check-queue-metrics` | false | token cron (Vault) OU qualquer logado | service_role + usuário | não lê corpo | não | lista | sim (1) |  |
| `cleanup-lock-conflicts` | false | token cron (Vault) OU admin (user_profiles.role) | service_role + usuário | não lê corpo | não | lista | sim (2) |  |
| `cleanup-recordings` | false | token cron (Vault) OU admin (user_profiles.role) | service_role + usuário | não lê corpo | não | lista | sim (1) | desagendada por decisão do dono |
| `compute-account-health` | true | getUser | service_role + usuário | Zod | não | lista | não | IDOR escrita; fórmula não filtra a conta |
| `compute-adherence` | true | getUser | usuário (RLS) | Zod | não | lista | não |  |
| `compute-best-time` | true | getUser | service_role com o JWT do usuário por cima (RLS vale) | mini-validador | não | lista | sim (1) |  |
| `compute-deal-health` | true | getUser | service_role | Zod | não | lista | sim (1) | IDOR leitura+escrita |
| `data-lake-flush` | false | token cron (Vault) OU admin (user_profiles.role) | service_role + usuário | Zod | não | lista | não | cursor pode pular linhas |
| `database-backup` | true | getUser + user_roles admin (ignora expires_at) | service_role + usuário | não lê corpo | não | lista | não | não faz backup, só conta linhas |
| `database-cleanup` | true | getUser + user_roles admin (ignora expires_at) | service_role + usuário | não lê corpo | não | lista | não |  |
| `detect-churn-risk` | true | getUser | service_role + usuário | Zod | não | lista | não | IDOR escrita; sinal não filtra a conta |
| `detect-key-moments` | true | getUser | service_role + usuário | mini-validador | não | lista | não | IDOR escrita |
| `dialer-pacing-tick` | false | token cron (Vault) OU is_admin_user | service_role + usuário | não lê corpo | não | lista | não |  |
| `elevenlabs-conversation-token` | true | getUser | usuário (RLS) | Zod | não | lista | não |  |
| `embed-kb-article` | true | papel admin/supervisor | service_role + usuário | mini-validador | sim, fecha na falha | lista | sim (1) |  |
| `enforce-sla` | false | token cron (Vault) OU qualquer logado | service_role + usuário | não lê corpo | não | lista | sim (1) | aviso grava user_id nulo (NOT NULL) |
| `enroll-voice` | true | getUser | service_role + usuário | parcial | sim, abre na falha | lista | não |  |
| `eventos-despachante` | false | x-cron-secret (ENV ou Vault) | service_role | não lê corpo | não | sem CORS (S2S) | não |  |
| `export-data-lake` | true | getUser + user_roles admin (ignora expires_at) | service_role + usuário | Zod | não | lista | sim (1) | corta em silêncio no teto |
| `extract-crm-fields` | true | getUser | service_role + usuário | mini-validador | sim, fecha na falha | lista | não | IDOR leitura+escrita |
| `forecast-call-volume` | true | getUser | usuário (RLS) | não lê corpo | não | lista | não |  |
| `forecast-deals` | true | getUser | service_role | Zod | não | lista | não | qualquer logado vê o funil inteiro |
| `fuzz-test-runner` | false | getUser + is_admin_user (reserva ignora expires_at) | service_role + usuário | lista fechada | não | lista | não |  |
| `generate-coaching` | true | getUser + is_admin_user | service_role + usuário | Zod | não | lista | não |  |
| `generate-coaching-plan` | true | getClaims (sessão) | usuário (RLS) | Zod | não | lista | não |  |
| `generate-coaching-track` | false | token cron (Vault) OU is_admin_user | service_role + usuário | não lê corpo | não | lista | sim (1) |  |
| `generate-meeting-summary` | true | getUser | service_role + usuário | Zod | sim, fecha na falha | lista | não | IDOR leitura+escrita |
| `generate-summary` | true | getUser | usuário (RLS) | Zod | sim, fecha na falha | lista | não |  |
| `global-load-test` | true | trava por ENV + is_admin_user | service_role + usuário | não lê corpo | não | lista | não |  |
| `health-check` | false | nenhuma (público, agregado) | service_role | não lê corpo | não | lista | sim (5) |  |
| `ldap-sync` | false | getUser + is_admin_user (reserva ignora expires_at) | service_role + usuário | Zod (passthrough) | não | lista | não | leitura/gravação no Vault quebrada |
| `login-attempt` | false | nenhuma (público) | service_role | manual | sim, abre na falha | lista | não | só aconselha o navegador |
| `notify-blocked-ip` | true | requireUser | usuário (RLS) | mini-validador | sim, fecha na falha | lista | sim (2) |  |
| `notify-new-device` | true | requireUser | usuário (RLS) | mini-validador | sim, fecha na falha | lista | sim (3) |  |
| `ocr-virtual-fax` | true | getUser | service_role + usuário | Zod | não | lista | não | IDOR escrita |
| `process-digest` | true | papel admin/supervisor | service_role + usuário | não lê corpo | não | lista | não |  |
| `realtime-analysis` | true | getUser | usuário (RLS) | mini-validador | sim, fecha na falha | lista | não |  |
| `record-consent` | true | getUser + is_admin_user | service_role com o JWT do usuário por cima (RLS vale) | mini-validador | não | lista | sim (1) |  |
| `redact-sensitive-audio` | true | getUser | service_role + usuário | mini-validador | sim, abre na falha | lista | não | IDOR escrita; não redige nada |
| `request-password-reset` | false | nenhuma (público) | service_role | manual | sim, abre na falha | lista | sim (1) |  |
| `rls-audit` | true | papel admin/supervisor | service_role + usuário | não lê corpo | não | lista | sim (1) |  |
| `score-call` | true | getUser | service_role | Zod | não | lista | sim (1) | IDOR leitura+escrita |
| `score-call-attempt` | true | getUser | service_role com o JWT do usuário por cima (RLS vale) | mini-validador | não | lista | sim (1) | perde a trava de horário |
| `search-calls` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `send-notification` | true | getUser; terceiros só com papel admin/supervisor | service_role + usuário | mini-validador | não | lista | sim (1) |  |
| `send-survey` | true | getUser | service_role + usuário | Zod | não | lista | não | IDOR escrita |
| `sip-config` | true | getUser | service_role + usuário | Zod | não | lista | não | devolve senha SIP; leitura do Vault quebrada |
| `suggest-shift-swaps` | true | getUser + user_roles admin/superv. (ignora expires_at) | service_role + usuário | não lê corpo | não | lista | não |  |
| `sync-colaboradores-dp` | false | só token cron (Vault) | service_role | não lê corpo | não | lista | não | cron atual usa SQL, não esta edge |
| `sync-crm-queue` | false | token cron (Vault) OU qualquer logado | service_role + usuário | não lê corpo | não | lista | não | conclui sem processar |
| `teams-fetch-recordings` | true | getUser | usuário (RLS) | não lê corpo | não | lista | não | nunca importa gravação |
| `transcribe-recording` | true | getUser | service_role + usuário | Zod | não | lista | não | IDOR leitura |
| `translate-summary` | true | getUser | service_role + usuário | Zod | não | lista | não |  |
| `translate-utterance` | true | getUser | service_role + usuário | Zod | não | lista | sim (1) | IDOR escrita |
| `turn-credentials` | true | requireUser | usuário (RLS) | não lê corpo | não | lista | não |  |
| `validate-geo` | true | opcional (getUser se houver sessão) | service_role + usuário | não lê corpo | sim, abre na falha | lista | não | só aconselha o navegador |
| `validate-ip` | true | getUser | service_role + usuário | não lê corpo | não | lista | sim (1) | só aconselha o navegador |
| `verify-voice` | true | getUser | service_role + usuário | Zod | sim, abre na falha | lista | não | IDOR escrita (sinal de fraude) |
| `voice-command` | true | getUser | service_role + usuário | Zod | não | lista | não |  |
| `voice-transcribe` | true | getUser | usuário (RLS) | só presença do arquivo | não | lista | não | sem teto de tamanho |
| `voip-anomaly-detector` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-anomaly-remediation` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-capacity-forecast` | true | getUser | service_role + usuário | mini-validador | não | lista | sim (1) |  |
| `voip-capacity-recommendations` | true | getUser | usuário (RLS) | não lê corpo | não | lista | sim (1) |  |
| `voip-diagnostic-voice-qa` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-executive-narrative` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-executive-summary` | true | getUser | service_role + usuário | mini-validador | não | lista | sim (1) |  |
| `voip-failover-notifier` | true | token em ENV ou service_role | service_role | Zod | não | lista | sim (1) | token opaco barrado no gateway |
| `voip-load-test` | true | getUser + is_admin_user | service_role + usuário | não lê corpo | não | lista | não | sem chamador |
| `voip-quality-alerts-summary` | true | getClaims (sessão) | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-quality-forecast` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-quality-heatmap` | true | getClaims (sessão) | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-recommendation-history` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-recommendation-insights` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-recommendation-simulate` | true | getUser | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-recommendations` | true | getUser | service_role + usuário | mini-validador | não | lista | sim (1) |  |
| `voip-sla-report` | true | getClaims (sessão) | usuário (RLS) | mini-validador | não | lista | sim (1) |  |
| `voip-trunks-healthcheck` | false | token cron (Vault), service_role OU is_admin_user | service_role + usuário | não lê corpo | não | lista | sim (2) |  |
| `voip-trunks-manage` | true | getUser + is_admin_user (reserva ignora expires_at) | service_role + usuário | Zod | não | lista | não | gravação no Vault quebrada |
| `wavoip-call` | true | getUser | usuário (RLS) | não lê corpo | não | lista | não | 501 honesto |
| `webauthn-authenticate` | false | asserção WebAuthn | service_role | Zod | sim, abre na falha | lista | sim (3) | recusa assinatura real (DER) |
| `webauthn-challenge` | false | nenhuma (público) | service_role | mini-validador | sim, abre na falha | lista | sim (1) |  |
| `webhook-handler` | false | HMAC (webhook_secrets) | service_role | Zod | não | lista | não |  |
| `whatsapp-inbound` | false | HMAC, só exigido se ENV de enforce = true | service_role | Zod | não | lista | sim (4) | aceita sem assinatura |
| `whatsapp-rewrite` | true | getUser | usuário (RLS) | mini-validador | sim, fecha na falha | lista | não |  |

**Totais medidos** (leitura das 100 pastas e do `config.toml`): 100 funções; 23 com `verify_jwt = false` e 77 com `true`; 50 sem nenhum teste próprio; 78 sem limite de taxa, 13 que recusam quando o contador falha e 9 que liberam; 99 com CORS por lista de origens e 1 (`eventos-despachante`) sem CORS por ser servidor a servidor. O comentário do `config.toml` fala em 99 edges e 19 públicas: está desatualizado.

**Coluna "Cliente do banco":** "service_role + usuário" quer dizer que a função usa o cliente do usuário só para saber quem é e consulta os dados com a chave de serviço, que ignora a RLS. "IDOR" quer dizer que ela aceita o id de um registro alheio sem conferir o dono.

**O que não pude medir:** a Management API respondeu 401 quando o retrato de produção foi tirado. Ficam como NÃO VERIFICADO: lista e versão das edges implantadas, segredos atuais, configuração do Auth (cadastro aberto, MFA), `max_rows` do PostgREST. A última lista de segredos que existe é a de 13/12/2026 (`docs/qa/04-PLANO.md:6117`). A suíte Deno não foi executada (Deno não está instalado aqui).

---

## 2. Autenticação (lado servidor)

**Justificativa.** A base é boa: helpers únicos, token de cron no Vault e comparação em tempo constante. Só que quatro peças vendidas como controle não controlam: passkey recusa assinatura real, recuperação de senha não entrega o link, e bloqueio por tentativas, IP e país rodam no navegador. Nenhuma edge exige segundo fator, nem as de administrador.

**Evidências**
- (+) `_shared/auth.ts` centraliza `requireUser`, `requireRole` e `requireCronToken`; `_shared/constant-time.ts` compara segredo em tempo constante.
- (+) Só 5 edges aceitam chamada sem credencial alguma por projeto (`health-check`, `login-attempt`, `request-password-reset`, `webauthn-challenge`, `chat-widget-session`); as outras `verify_jwt = false` autenticam no código, com a ressalva de `whatsapp-inbound` (dimensão 16).
- (+) `turn-credentials` emite credencial temporária e o segredo não sai na resposta.
- (−) **Passkey não autentica ninguém.** `webauthn-authenticate/verify.ts:116-121` entrega a assinatura direto ao WebCrypto, que espera o par r‖s de tamanho fixo; o navegador devolve DER. Testei `verificarAssercao` localmente com as duas formas: r‖s passa, DER dá `assinatura_invalida`. O teste do repositório gera a assinatura já em r‖s e por isso fica verde. Em produção `user_passkeys` tem 0 linhas.
- (−) O cadastro oferece RS256 (`src/lib/webauthn/webauthn-utils.ts:87`), que o servidor não sabe verificar.
- (−) `webauthn-authenticate/index.ts:85`: a lista padrão de origens inclui o domínio de outra empresa. A variável `WEBAUTHN_ALLOWED_ORIGINS` existia em 13/12 e substitui o padrão; o valor não foi verificado.
- (−) **Recuperação de senha sem entrega.** `approve-password-reset/index.ts:107` chama `generateLink`, que gera mas não envia; a resposta (`:149-154`) não traz o link. A tela afirma "O usuário receberá um email" (`src/pages/PasswordResetApproval.tsx:65`).
- (−) `login-attempt/index.ts:49-53`: `fail` e `success` são públicos. Quem sabe um e-mail consegue travar a conta ou zerar o contador, justamente o que o comentário das linhas 8-10 diz ter fechado. O limite por IP só reduz o ritmo.
- (−) O bloqueio só existe na tela: `src/pages/Login.tsx:75-84` consulta e depois chama `signIn`. Quem fala direto com o Auth não passa por ele.
- (−) `validate-ip` roda depois da sessão emitida (`src/pages/Login.tsx:92`). `validate-geo` lê o país de cabeçalho que o cliente pode enviar (`validate-geo/index.ts:51-53`) e seu resultado negativo não chega ao fluxo de login.
- (−) `webauthn-challenge/index.ts:54-76` responde 404 ou 200 com `credential_id` conforme o e-mail tenha passkey: revela quem usa.
- (−) Nenhuma checagem de nível de autenticação (`grep -rniw "aal\|aal2"` em `functions` = 0).

**Checklist**
- ✅ Edge interna exige sessão ou token
- ✅ Segredo de cron no Vault, em tempo constante
- ✅ Resposta neutra no pedido de reset quando o usuário não existe
- ⚠️ Reset responde 500 só quando o usuário existe (`request-password-reset/index.ts:99-104`)
- ❌ Passkey funcional
- ❌ Link de reset entregue
- ❌ Bloqueio por tentativas aplicado no servidor de login
- ❌ MFA exigido em ação de administrador
- NÃO AUDITÁVEL: cadastro público, política de senha e MFA do Auth

**Gaps para 10/10:** passkey, entrega do reset, bloqueio no servidor, IP/país no servidor, segundo fator.

**Ações corretivas**

1. **Aceitar assinatura DER na passkey** — P1 · impacto alto · esforço P (1 h) · código · `webauthn-authenticate/verify.ts`, `__tests__/verify.test.ts`, `src/lib/webauthn/webauthn-utils.ts`
   ```ts
   // Converte ECDSA DER (SEQUENCE de dois INTEGER) para r||s de 64 bytes
   export function derParaP1363(der: Uint8Array, n = 32): Uint8Array {
     let i = 0;
     const erro = () => new WebAuthnError("assinatura malformada", "assinatura_invalida");
     if (der[i++] !== 0x30) throw erro();
     if (der[i++] !== der.length - 2) throw erro(); // P-256 cabe sempre em 1 byte de tamanho
     const inteiro = () => {
       if (der[i++] !== 0x02) throw erro();
       const len = der[i++];
       if (!len || i + len > der.length) throw erro();
       let v = der.slice(i, i + len); i += len;
       while (v.length > n && v[0] === 0) v = v.slice(1);
       if (v.length > n) throw erro();
       const out = new Uint8Array(n); out.set(v, n - v.length); return out;
     };
     const r = inteiro(), s = inteiro();
     if (i !== der.length) throw erro();
     const out = new Uint8Array(2 * n); out.set(r); out.set(s, n); return out;
   }
   ```
   Tirar `alg: -257` do cadastro. **Aceite:** teste com assinatura DER gravada de um autenticador real passa; assinatura truncada falha; login por passkey testado em um aparelho.
2. **Entregar o link de recuperação** — P1 · alto · P · código + segredo · `approve-password-reset/index.ts`
   Trocar `generateLink` por `resetPasswordForEmail(email, { redirectTo })`, que envia pelo SMTP do Auth, e só marcar `approved` depois do envio. **Aceite:** o e-mail chega; se o envio falhar, o pedido segue pendente e a tela mostra o erro. Depende de SMTP configurado (NÃO VERIFICADO).
3. **Levar o bloqueio por tentativas ao Auth** — P1 · alto · M · config + banco
   Usar o gancho "Password verification attempt" do Supabase Auth, que recebe `user_id` e `valid` e pode recusar; conferir se o plano atual oferece. Depois, tirar `fail` e `success` da edge pública. **Aceite:** senha certa com conta bloqueada é recusada também em chamada direta ao Auth; anônimo não altera contador.
4. **Decidir IP e país no servidor** — P2 · médio · M · mover para um gancho de emissão de token ou assumir que é só aviso e corrigir os textos da tela. **Aceite:** usuário fora da regra não recebe sessão, ou a tela deixa de prometer bloqueio.
5. **Exigir segundo fator nas edges de administrador** — P1 · alto · M · `_shared/auth.ts`
   ```ts
   const { data } = await ctx.supabase.auth.getClaims(token);
   if (opts.exigeMfa && data?.claims?.aal !== "aal2") return respostaMfaObrigatorio(req);
   ```
   Ligar em `approve-password-reset`, `voip-trunks-manage`, `ldap-sync`, `export-data-lake`, `database-cleanup`. **Aceite:** administrador sem segundo fator recebe 403 com código próprio.
6. **Resposta uniforme em `webauthn-challenge` e origem estranha fora do padrão** — P2 · médio · P. **Aceite:** mesmo status para e-mail com e sem passkey; padrão só com `https://hello-v3.vercel.app`.

---

## 3. Autorização

**Justificativa.** As tabelas têm RLS que limita o agente às próprias chamadas, mas 16 edges trocam para a chave de serviço e não repetem essa checagem. Além disso, a policy de Storage em produção deixa qualquer logado ler gravações, fax e exportações completas. Com poucos usuários hoje o dano é contido; com a equipe dentro, não.

**Evidências**
- (+) `send-notification` exige papel para notificar terceiros; `notify-*` só atuam sobre o próprio usuário.
- (+) `record-consent`, `compute-best-time` e `score-call-attempt` parecem usar a chave de serviço, mas mandam o JWT do usuário por cima, então a RLS vale.
- (+) `search-calls` e as 15 edges `voip-*` de análise leem com o cliente do usuário (as 3 que usam a chave de serviço o fazem só para a capacidade dos troncos).
- (+) A trigger `prevent_role_escalation` impede o usuário de mudar o próprio papel.
- (−) **Storage aberto a qualquer logado.** Retrato de produção, `policies.md:480`: SELECT em `call-recordings`, `queue-audio`, `data-lake-exports` e `virtual-fax-docs` sem checar dono nem papel. INSERT idem (`:479`). DELETE foi corrigido (`:478`, migration `20261207030000`). Origem: `migrations/20261122360000:13-20`. As edges `data-lake-flush` e `export-data-lake` gravam ali cópias das tabelas que a RLS protege.
- (−) **Leitura de dado alheio via edge:** `generate-meeting-summary/index.ts:153-159` (sessão e transcrição por id do corpo), `score-call/index.ts:39-50`, `transcribe-recording/index.ts:67-69` (`filePath` livre), `analyze-contact-profile/index.ts:49-59`, `extract-crm-fields/index.ts:70-72`, `compute-deal-health/index.ts:41`, `forecast-deals/index.ts:41-44` (todos os negócios abertos).
- (−) **Escrita em dado alheio:** `analyze-sentiment/index.ts:79-84` sobrescreve o resumo de qualquer chamada; `translate-utterance/index.ts:75-87`; `verify-voice/index.ts:75-87` cria sinal de fraude na chamada de outra pessoa; `analyze-live-utterance/index.ts:64-78,192` aceita o nome do agente vindo do corpo; `send-survey/index.ts:51-63`; `detect-key-moments/index.ts:146`; `compute-account-health`; `detect-churn-risk/index.ts:118,143-149`.
- (−) `chatbot-respond/index.ts:92-96`: o visitante só fala na própria conversa, mas o usuário logado escreve em qualquer uma.
- (−) **Papel vencido continua valendo.** `get_user_role()` em produção ignora linhas vencidas e em seguida cai em `user_profiles.role`, que não vence. `_shared/auth.ts:59-60` afirma que `expires_at` é respeitado. O mesmo em `data-lake-flush/index.ts:52-53`, `cleanup-*`, `database-backup/index.ts:36-42`, `voip-trunks-manage/index.ts:42`, `ldap-sync`, `fuzz-test-runner`, `export-data-lake`, `suggest-shift-swaps`.
- (−) Qualquer logado dispara varreduras globais: `check-goals`, `check-contact-alerts`, `enforce-sla`, `check-queue-metrics`, `sync-crm-queue`.

**Checklist**
- ✅ Papel vem do banco, não do token
- ✅ Usuário não altera o próprio papel
- ⚠️ Papel conferido no servidor (sim, mas aceita papel vencido)
- ❌ Dono conferido quando a RLS é ignorada
- ❌ Storage por dono ou papel
- ❌ Rotina interna fechada a usuário comum
- ❌ Teste de "agente A tenta chamada do agente B"

**Gaps para 10/10:** Storage, 16 edges sem checagem de dono, vencimento de papel, rotinas globais, testes negativos.

**Ações corretivas**

1. **Fechar a leitura do Storage** — P0 · crítico · P (meio dia) · SQL
   ```sql
   drop policy if exists storage_select_authenticated on storage.objects;
   create policy storage_select_gestao on storage.objects for select to authenticated
     using (bucket_id in ('call-recordings','queue-audio','virtual-fax-docs')
            and public.is_admin_or_supervisor());
   create policy storage_select_exports_admin on storage.objects for select to authenticated
     using (bucket_id = 'data-lake-exports' and public.is_admin_user((select auth.uid())));
   -- gravação da própria chamada: a RLS de call_recordings decide o dono
   create policy storage_select_gravacao_propria on storage.objects for select to authenticated
     using (bucket_id = 'call-recordings' and exists (
       select 1 from public.call_recordings r where r.file_path = storage.objects.name));
   -- INSERT: tirar 'data-lake-exports' (só a chave de serviço grava) e exigir pasta do usuário
   ```
   A terceira policy funciona porque o `exists` obedece à RLS de `call_recordings`, que já limita o agente às próprias chamadas; confirmar se `file_path` guarda o nome exato do objeto e se o áudio da fila é tocado a agentes. **Aceite:** agente comum recebe erro ao listar `data-lake-exports` e ao abrir gravação alheia; supervisor segue ouvindo.
2. **Helper único de posse** — P1 · alto · M (2 a 3 dias) · `_shared/auth.ts` + 16 edges
   ```ts
   /** Lê com o JWT do usuário: se a RLS não mostra, para ele não existe. */
   export async function exigirVisivel(sb: SupabaseClient, tabela: string, id: string) {
     const { data, error } = await sb.from(tabela).select("id").eq("id", id).maybeSingle();
     if (error) throw error;
     return data !== null;   // false → responder 404, nunca 403
   }
   ```
   Chamar antes de qualquer uso da chave de serviço. Em `transcribe-recording`, ignorar `filePath` do corpo e lê-lo de `call_recordings` pelo `recordingId`. Em `analyze-live-utterance`, tirar `agentName` do corpo. Começar por `generate-meeting-summary`, `score-call`, `transcribe-recording`, `analyze-sentiment`. **Aceite:** um teste por edge com dois agentes; o segundo recebe 404 e nada é gravado.
3. **Papel vencido deixa de valer** — P1 · alto · P · SQL + código
   ```sql
   create or replace function public.get_user_role() returns text
   language sql stable security definer set search_path = '' as $$
     select case when bool_or(role = 'admin') then 'admin'
                 when bool_or(role = 'supervisor') then 'supervisor'
                 else min(role::text) end
     from public.user_roles
     where user_id = auth.uid() and coalesce(is_active, true)
       and (expires_at is null or expires_at > now());
   $$;
   ```
   Antes, conferir que todo usuário ativo tem linha em `user_roles`. Trocar as checagens manuais por `requireRole`. **Aceite:** papel com `expires_at` no passado recebe 403 em todas as edges de gestão.
4. **Rotinas globais só por cron ou gestão** — P2 · médio · P · `check-goals`, `check-contact-alerts`, `enforce-sla`, `check-queue-metrics`, `sync-crm-queue`. **Aceite:** agente recebe 403.
5. **Regra de CI contra chave de serviço sem posse** — P2 · médio · P · falhar quando uma edge usa a chave de serviço, lê id do corpo e não chama `exigirVisivel` nem `requireRole`. **Aceite:** edge de exemplo sem a checagem quebra o CI.

---

## 6. Data Integrity (lado servidor)

**Justificativa.** O barramento de eventos e o recebimento de webhook são bem feitos. O problema é outro: várias funções dizem "concluído" sem ter feito o trabalho, e a exportação pode pular linhas em silêncio. Para quem opera, relatório falso é pior que erro visível.

**Evidências**
- (+) `webhook-handler` é idempotente (`webhook_inbox` com conflito ignorado) e devolve 500 de propósito para forçar reenvio.
- (+) `whatsapp-inbound` deduplica por identificador da mensagem com índice único.
- (+) Outbox com reserva `FOR UPDATE SKIP LOCKED`, espera crescente e estado `morto`.
- (−) **`database-backup` não faz backup.** `:61-77` só conta linhas e grava `status: "completed"`. A tela diz "Executa backup dos dados críticos" (`SystemMaintenancePanel.tsx:15`).
- (−) **`sync-crm-queue` conclui sem processar.** `:61-75`: o `try` só muda o estado. O comentário conta com gatilhos que publicam ao gravar contato e ligação, mas a edge não grava nenhum dos dois.
- (−) **`redact-sensitive-audio` não redige.** `:104-111` só insere um log com `completed`; o áudio e a transcrição ficam iguais, e o log guarda trecho do dado sensível (`:98-99`).
- (−) **`data-lake-flush` pode perder linhas.** `:86-96` usa como ponto de partida o `completed_at` da última exportação do dataset: o que entrou durante a execução fica para trás, e uma exportação manual do mesmo dataset avança o ponto. Só olha `created_at` (`:122`), então atualização nunca sai. Passando de 200 mil linhas, corta e marca concluído (`:131`).
- (−) `export-data-lake/index.ts:56` pede 50 mil linhas de uma vez; se `max_rows` for o padrão de 1000, exporta truncado como `completed` (NÃO VERIFICADO).
- (−) `enforce-sla/index.ts:145-146` grava notificação com `user_id: null` em coluna NOT NULL: o aviso de SLA nunca é criado.
- (−) Valores inventados gravados como medida: confiança `0.92` fixa em `translate-utterance/index.ts:83`, `0.92/0.55` em `ocr-virtual-fax/index.ts:93`; `analyze-sentiment/index.ts:74-82` grava "neutro, 5" quando a IA responde algo ilegível; `analyze-call/index.ts:133-138` devolve nota 50.
- (−) `compute-account-health/index.ts:53-57` e `detect-churn-risk/index.ts:44-95` usam sinais da empresa inteira, sem filtrar a conta avaliada.
- (−) `score-call/index.ts:96-120` cria scorecard novo a cada clique e grava as respostas fora de transação.

**Checklist**
- ✅ Webhook idempotente
- ✅ Outbox com repetição
- ⚠️ Repetir a ação sem duplicar (falta em `score-call`, `transcribe-recording`, `auto-scorecard`)
- ❌ "Concluído" só quando concluiu
- ❌ Exportação completa e verificável
- ❌ Falha da IA separada de resultado real

**Gaps para 10/10:** quatro funções que relatam sucesso falso, exportação incremental, falha de IA gravada como dado, fórmulas por conta, transações.

**Ações corretivas**

1. **Parar de anunciar o que não foi feito** — P1 · alto · P · `database-backup`, `sync-crm-queue`, `redact-sensitive-audio`, `SystemMaintenancePanel.tsx`
   Renomear o botão para "Contagem de tabelas" (ou ligar a um backup real com restauração testada); `redact-sensitive-audio` passa a gravar `status: 'detectado'`. **Aceite:** nenhum texto fala em backup, sincronização ou redação sem o efeito existir.
2. **Processar ou aposentar `crm_sync_queue`** — P1 · alto · M. Gravar contato ou ligação na própria edge (aí o gatilho publica), com reserva atômica do item. **Aceite:** webhook de contato gera linha em `contacts` e evento `contato.criado`.
3. **Exportação com ponto de corte fixo** — P1 · alto · P · `data-lake-flush`, migration
   ```ts
   const corte = new Date(Date.now() - 60_000).toISOString();   // fixado ANTES de ler
   q.gt(coluna, cursorAnterior).lte(coluna, corte).order(coluna).order("id");
   // ao concluir: until_date = corte; o próximo parte de until_date e só de exportações automáticas
   ```
   Preferir `updated_at` onde existir; ao bater 200 mil, gravar `partial` e continuar. **Aceite:** linha criada durante a execução aparece na próxima; exportação manual não muda o ponto; soma das linhas bate com `count(*)`.
4. **Paginar `export-data-lake`** — P2 · médio · P · páginas de 1000 e conferência com `count: 'exact'`. **Aceite:** `row_count` igual à contagem.
5. **Avisos de SLA com destinatário** — P1 · alto · P · notificar quem atende e os supervisores ativos. **Aceite:** conversa vencida gera pelo menos uma notificação lida por alguém.
6. **Falha de IA não vira número** — P2 · médio · P · responder 502 e não gravar; confiança `null` quando não medida. **Aceite:** resposta ilegível da IA não altera `call_summaries`.
7. **Corrigir as fórmulas por conta** — P2 · médio · P · filtrar por `account_id` via contatos. **Aceite:** duas contas com históricos diferentes têm notas diferentes.
8. **Scorecard atômico** — P2 · médio · M · RPC única e índice único por chamada, modelo e origem de IA. **Aceite:** dois cliques geram um scorecard.

---

## 9. Logging & Monitoring

**Justificativa.** Erros têm identificador e mensagem genérica, e não achei segredo em log. Falta uniformidade: só 3 edges registram toda requisição, e as rotinas agendadas parecem bem-sucedidas mesmo quando a edge falha.

**Evidências**
- (+) 76 de 100 edges usam identificador de correlação; `_shared/errors.ts` devolve mensagem genérica com esse código.
- (+) Ações críticas deixam trilha em `audit_logs`, e falha ao auditar é registrada.
- (+) Nenhum segredo encontrado em log.
- (−) `withRequestLog` só em `health-check`, `analyze-call` e `data-lake-flush`.
- (−) `_shared/observability.ts` (`logRequest`) grava a query string inteira: qualquer dado posto na URL vai para o log.
- (−) Dado pessoal em log: `whatsapp-inbound/schema.ts:12` grava o telefone recusado.
- (−) `webhook-handler/index.ts:23-34` escreve em `audit_logs` a cada assinatura inválida, sem limite: qualquer um pode inflar a auditoria, que não é apagada.
- (−) O cron usa `net.http_post`, que não espera resposta: 401 ou 500 da edge aparece como sucesso em `cron.job_run_details`.
- (−) `queue_health_rows` não olha entregas mortas do barramento.

**Checklist**
- ✅ Identificador de correlação · ✅ Sem segredo em log · ✅ Auditoria de ação sensível
- ⚠️ Log estruturado (parte JSON, parte texto) · ⚠️ Dado pessoal fora do log
- ❌ Toda requisição registrada · ❌ Falha de rotina visível

**Gaps para 10/10:** registro universal, mascaramento, resultado real do cron, entregas mortas, inundação da auditoria.

**Ações corretivas**
1. **`withRequestLog` em todas** — P2 · médio · P · trocar `serve(` por `Deno.serve(withRequestLog('<nome>', …))` e registrar só `url.pathname`. **Aceite:** 100/100; regra de CI barra edge sem ele.
2. **Medir a resposta real do cron** — P1 · alto · M · SQL. Guardar o `request_id` de cada `net.http_post` e, 2 minutos depois, cruzar com `net._http_response`; status ≥ 400 ou ausente vira alerta em `check_cron_health`. **Aceite:** quebrar um token de propósito em ambiente de teste gera alerta.
3. **Alertar entrega morta** — P1 · alto · P · incluir `outbox_entregas` com `status = 'morto'` e `evento_publicacao_falha` em `queue_health_rows`. **Aceite:** entrega morta de teste aparece no monitor.
4. **Limitar auditoria de assinatura inválida** — P2 · médio · P · contador por IP e hora. **Aceite:** 1.000 tentativas geram uma linha com contagem.
5. **Mascarar telefone e e-mail** — P2 · médio · P · `mascarar()` em `observability.ts`. **Aceite:** teste sobre a saída do log.

---

## 10. Observabilidade

**Justificativa.** Há uma verificação de saúde com meta de disponibilidade calculada, o que é acima do comum para o porte. Mas ninguém a chama sozinha, as métricas são só linhas de console e os erros das edges não vão para nenhum rastreador.

**Evidências**
- (+) `health-check` mede componentes, orçamento de erro e tem 5 arquivos de teste.
- (+) Chamadas externas com prazo, repetição com espera e disjuntor (`_shared/resilience.ts`).
- (−) Nenhum dos 33 crons do retrato chama `health-check`: o alerta só sai se alguém abrir a página.
- (−) `trackMetric` se declara "Mock observability system" e só escreve no console (`_shared/observability.ts`).
- (−) Erros de edge não vão ao Sentry (a palavra aparece em 1 arquivo, no comentário acima).
- (−) O disjuntor fica na memória de cada instância e zera a cada reinício.
- (−) `voip-failover-notifier` exige JWT no gateway e recebe token opaco de `voip-trunks-healthcheck/index.ts:341`: a chamada morre em 401. Se passasse, `:53-54` grava o id do agente no lugar do id do usuário.
- (−) `check-queue-metrics/index.ts:129-132`: sem chamada na última hora, nível de serviço vira 0 e dispara alerta crítico.

**Checklist**
- ✅ Endpoint de saúde · ✅ Prazo em chamada externa
- ⚠️ Metas de serviço (calculadas, sem vigilância)
- ❌ Alerta ativo · ❌ Rastreador de erro · ❌ Métrica consultável · ❌ Custo de IA medido

**Gaps para 10/10:** vigia externo, rastreador, métricas em tabela, alertas que chegam e que não mintam.

**Ações corretivas**
1. **Vigiar de fora** — P1 · alto · P · config. Monitor externo a cada 5 minutos em `health-check`, com aviso para o canal que o dono já lê. **Aceite:** derrubar um componente em teste gera aviso em até 10 minutos.
2. **Erros das edges no Sentry** — P1 · alto · P · enviar em `logError`, com o identificador de correlação e sem corpo da requisição. **Aceite:** erro forçado aparece com o mesmo código mostrado ao usuário.
3. **Consertar o aviso de failover** — P1 · alto · P · `verify_jwt = false` com token do Vault e destinatário resolvido por `user_profiles.agent_id`. **Aceite:** queda simulada gera notificação ao usuário certo.
4. **Tabela de consumo de IA** — P2 · médio · M · edge, modelo, tokens, duração, usuário. **Aceite:** painel com gasto por dia.
5. **Sem chamada não é nível zero** — P2 · médio · P · propagar `null` e não alertar. **Aceite:** hora sem chamadas não gera alerta.

---

## 11. Lógica de Negócio (lado servidor)

**Justificativa.** As regras de lista de bloqueio e horário existem no banco e o navegador as respeita, recusando quando não consegue checar. Mas nada no servidor obriga: a ligação sai do navegador com a senha SIP em mãos. E três comparações erram: número com e sem 55, horário que se perde na nota, fuso trocado.

**Evidências**
- (+) `check_calling_hours` recusa quando não há configuração.
- (+) `useSipCall`, `useWavoipCall` e `useMultiChannelCall` checam antes de discar e bloqueiam em erro.
- (−) Não há aplicação no servidor: `claim_next_dialer_contact`, que entrega o próximo número, não consulta bloqueio nem horário.
- (−) **Lista de bloqueio não casa formatos.** Em produção, `check_dnc` e `add_to_dnc` só tiram o que não é dígito. Número gravado com 55 não bloqueia o mesmo número discado sem 55.
- (−) **`score-call-attempt` perde a trava de horário.** `:72-75` derruba a nota fora do horário, mas `:77-79` atribui valor novo quando há histórico e apaga a penalidade.
- (−) Na mesma edge, erro na consulta de bloqueio é ignorado e vira "pode ligar" (`:36-37`); erro no horário idem (`:42`).
- (−) `:57-58` usa a hora do servidor (UTC) contra `best_hour`, que é calculado no fuso da operação.
- (−) `record-consent` só aceita administrador: o agente que ouve "não me ligue mais" não consegue registrar.
- (−) `voip-trunks-healthcheck` troca todos os agentes de tronco com uma única medição ruim, sem confirmação nem volta; `sip-config` tem outro failover próprio.

**Checklist**
- ✅ Horário recusa sem configuração · ✅ Tela checa antes de discar
- ❌ Bloqueio no servidor · ❌ Telefone normalizado · ❌ Horário vale sempre · ❌ Registro de recusa por quem atende
- ⚠️ Failover (duplicado e sem histerese)

**Gaps para 10/10:** aplicação no servidor, normalização única, nota que respeita o veto, recusa registrada pelo agente, failover único.

**Ações corretivas**
1. **Uma normalização de telefone só** — P1 · alto · P · SQL
   ```sql
   create or replace function public.telefone_canonico(p text) returns text
   language sql immutable set search_path = '' as $$
     with n as (select ltrim(regexp_replace(coalesce(p,''), '[^0-9]', '', 'g'), '0') d),
     c as (select case when length(d) in (12,13) and left(d,2) = '55' then substr(d,3) else d end d from n)
     select case when length(d) = 10 and substr(d,3,1) between '6' and '9'
                 then substr(d,1,2) || '9' || substr(d,3) else d end from c;
   $$;
   ```
   Usar em `check_dnc`, `add_to_dnc` e nos dados já gravados (tratar duplicatas antes). **Aceite:** o mesmo celular escrito com e sem +55, 0 e nono dígito dá uma resposta só.
2. **Veto no servidor** — P1 · alto · M · `claim_next_dialer_contact` pula número bloqueado ou fora do horário; para ligação manual, a edge `sip-config` ou uma RPC de "autorizar discagem" grava o veredito e a central só completa com ele. **Aceite:** com o número na lista, nenhuma fila o entrega, mesmo chamando o banco direto. O bloqueio total da ligação manual depende da central (NÃO AUDITÁVEL aqui).
3. **`score-call-attempt` com veto primeiro** — P1 · alto · P
   ```ts
   if (dncErr || hoursErr || !hoursCheck) return json({ recommendation: 'block', score: 0, factors: ['Checagem indisponível'] }, 200, cors);
   if (!hoursCheck.can_call) return json({ recommendation: 'block', score: 0, within_hours: false, factors: ['Fora do horário'] }, 200, cors);
   ```
   Hora e dia via `Intl.DateTimeFormat` com `America/Sao_Paulo`. **Aceite:** contato com ótimo histórico fora do horário recebe `block`.
4. **Agente registra recusa** — P2 · médio · P · permitir só a retirada de consentimento, com autoria. **Aceite:** recusa registrada durante a chamada bloqueia a próxima.
5. **Failover com três falhas seguidas e volta** — P2 · médio · M · em um lugar só. **Aceite:** uma falha isolada não troca tronco.

---

## 13. Operacionalidade

**Justificativa.** O deploy é automático por função e cada uma tem documentação gerada. O ponto fraco é que correção em `_shared` não chega à produção sozinha, e há funções mortas publicadas junto das vivas.

**Evidências**
- (+) `deploy-edge.yml` publica só o que mudou; ações presas por hash.
- (+) `voip-trunks-healthcheck` distingue "não deu para medir" de "caiu".
- (+) `global-load-test:17` desligada por padrão; `fuzz-test-runner` com alvos fixos.
- (−) `deploy-edge.yml:70-75`: mudança em `_shared` gera só um aviso. Uma correção de segurança em `auth.ts` ficaria sem efeito até alguém republicar.
- (−) **Senha SIP inacessível.** `sip-config/index.ts:146` e `voip-trunks-manage/index.ts:69` leem e gravam no Vault com a chave de serviço, mas as RPCs chamam `assert_voip_trunk_admin()`, que exige usuário logado administrador (`migrations/20261129120000:52-67`). Resultado: exceção. `ldap_bind_password_*` usa a mesma guarda.
- (−) `voip-trunks-manage/index.ts:82-98` insere o tronco antes da senha: se o cofre falha, sobra tronco sem senha.
- (−) `eventos-despachante`: até 25 entregas em sequência de 15 s (`_shared/promo-tarefas/eventos.ts:134,168`) contra 30 s de espera do cron (`migrations/20261219234500:686`).
- (−) `auto-scorecard`: a trigger manda o token do Vault, a edge compara com `AUTO_SCORECARD_CRON_TOKEN` do ambiente, ausente na lista de 13/12. Provável 401 silencioso; estado atual NÃO VERIFICADO.
- (−) Dependências soltas: `supabase-js@2` sem versão fixa em 73 lugares, `@2.45.0` em 26, `@2.57.4` em 5; CI roda com `--no-lock`.

**Checklist**
- ✅ Deploy automático · ✅ Função perigosa desligada por padrão
- ⚠️ Segredos (metade Vault, metade ambiente)
- ❌ Helper compartilhado publicado junto · ❌ Versões presas · ❌ Função morta removida · ❌ Ambiente de teste das edges

**Gaps para 10/10:** deploy de dependentes, SIP e LDAP lendo o cofre, versões fixas, limpeza, tokens num lugar só.

**Ações corretivas**
1. **Consertar o acesso ao cofre** — P1 · alto · P · SQL
   ```sql
   create or replace function public.assert_voip_trunk_admin() returns void
   language plpgsql security definer set search_path = '' as $$
   begin
     if (select auth.role()) = 'service_role' then return; end if;  -- a edge já conferiu dono/papel
     if not public.is_admin_user((select auth.uid())) then
       raise exception 'somente admin' using errcode = '42501';
     end if;
   end $$;
   revoke execute on function public.voip_trunk_secret_read(text) from authenticated;
   ```
   Trocar `v_id bigint` por `uuid` em `voip_trunk_secret_upsert`. O retrato mostra `authenticated` com execução em `voip_trunk_secret_read`, contra a migration. **Aceite:** teste contra Supabase local grava, relê e regrava a senha; usuário comum recebe 42501.
2. **Publicar dependentes de `_shared`** — P1 · alto · P · `deploy-edge.yml`
   Quando `_shared` mudar, resolver os importadores (`deno info --json` ou grep recursivo) e incluí-los nos alvos. **Aceite:** mudar `_shared/cors.ts` publica as 99 que o usam.
3. **Token do auto-scorecard no Vault** — P1 · médio · P · usar `requireCronToken` com `auto_scorecard_token`. **Aceite:** chamada encerrada em teste gera scorecard.
4. **Entregas em paralelo com prazo total** — P2 · médio · P · 5 por vez, 25 s no total. **Aceite:** destino lento não atrasa os outros.
5. **Um `deno.json` com versões exatas** — P2 · médio · M. **Aceite:** `grep` de import sem versão = 0 e lock de volta ao CI.
6. **Aposentar função morta** — P2 · baixo · P · lista no fim. **Aceite:** repositório e projeto Supabase com a mesma lista.

---

## 16. Segurança

**Justificativa.** Há cuidado visível: CORS por lista, filtro contra acesso a rede interna, escape de HTML, prazos, erros genéricos. O que puxa a nota são um webhook público que aceita mensagem sem assinatura, a senha SIP no navegador, 14 edges de IA sem limite de uso e transcrição completa enviada a terceiros.

**Evidências**
- (+) `_shared/cors.ts` só devolve origem conhecida, nunca `*`.
- (+) `_shared/allowed-hosts.ts` barra rede interna e metadados de nuvem no monitor de troncos.
- (+) `webhook-handler` exige HMAC sempre.
- (−) **`whatsapp-inbound` aceita sem assinatura.** `:8,31`: só recusa se `WEBHOOK_ENFORCE_WAVOIP_SIGNATURE = true`; sem segredo, `_shared/webhook-signature.ts:34-37` devolve `not_configured` e segue. Em 13/12 nem o segredo nem a trava estavam entre os 15 segredos do projeto. É pública, usa a chave de serviço e não tem limite de taxa.
- (−) **Senha SIP vai ao navegador.** `sip-config/index.ts:156`, enquanto o comentário de `:143-145` diz que não vai e cita uma edge `sip-websocket` que não existe. Sem tronco atribuído, qualquer logado receberia a senha global (`:117`); as variáveis `SIP_*` não existiam em 13/12.
- (−) **Limite de taxa fraco.** `rate_limit_settings` tem 0 linhas em produção, então login, reset e passkey usam o padrão de 100 por minuto. O bloqueio dura só a janela de 60 s, embora anuncie 3.600. Contar e inserir não é atômico.
- (−) O IP vem de cabeçalhos (`_shared/client-ip.ts:17-28`); se a borda não os sobrescreve, o cliente escolhe o próprio IP (NÃO VERIFICADO).
- (−) **Sem limite nas edges que gastam IA ou voz (14):** `voice-transcribe`, `transcribe-recording`, `elevenlabs-conversation-token`, `voice-command`, `translate-utterance`, `translate-summary`, `ocr-virtual-fax`, `score-call`, `auto-scorecard`, `generate-coaching`, `generate-coaching-plan`, `detect-key-moments`, `voip-diagnostic-voice-qa`, `voip-executive-narrative`. `voice-transcribe/index.ts:45-65` nem limita o tamanho.
- (−) `elevenlabs-conversation-token/index.ts:51-55` aceita qualquer `agentId` do corpo.
- (−) Texto do cliente entra no prompt sem separação e a saída da IA vai ao banco sem esquema em `score-call` e `analyze-sentiment`: quem fala na chamada pode influenciar a nota.
- (−) Erro interno devolvido ao cliente: `score-call/index.ts:107,120,127`, `compute-best-time/index.ts:42,53,76`, `cleanup-recordings/index.ts:76,102,117`, `voip-trunks-manage/index.ts:44`.
- (−) CORS de produção inclui 5 portas de `localhost` e 2 origens da Lovable (`_shared/cors.ts:7-13`), sem `Vary: Origin`.
- (−) `voip-trunks-manage/index.ts:159-168`: teste de conexão sem o filtro de rede interna e sem prazo no TCP (só administrador).
- (−) LDAP sai sem criptografia por padrão (`ldap-sync/index.ts:34`, porta 389).
- (−) **LGPD:** nome e telefone vão ao provedor de IA (`generate-meeting-summary/index.ts:199`); `enroll-voice` guarda biometria sem registro de consentimento e devolve o vetor (`:100`). A limpeza de gravações foi desligada por decisão do dono, então não há prazo de retenção.

**Checklist**
- ✅ CORS por lista · ✅ Escape de HTML em e-mail · ✅ Prazo em chamada externa
- ⚠️ Rede interna bloqueada (falta no teste de tronco) · ⚠️ Limite de taxa · ⚠️ Mensagens de erro
- ❌ Webhook sempre assinado · ❌ Teto de gasto de IA · ❌ Upload com tamanho e tipo · ❌ Consentimento de biometria
- NÃO AUDITÁVEL: segredos atuais, cabeçalhos na borda

**Segredo em resposta ou log:** em resposta, a senha SIP (acima) e o token de entrada em `webauthn-authenticate/index.ts:211-212` (o `token` é necessário; o `action_link` ao lado não). Em log, nenhum encontrado.

**Gaps para 10/10:** assinatura obrigatória, credencial SIP temporária, limites e teto de IA, saída de IA validada, retenção e consentimento.

**Ações corretivas**
1. **Assinatura obrigatória no WhatsApp** — P0 · crítico · P (1 h) · `whatsapp-inbound/index.ts`
   ```ts
   const assinatura = await verifyHmac(req, rawBody, 'WAVOIP_WEBHOOK_SECRET');
   if (assinatura !== 'valid') {
     return createErrorResponse('Assinatura do webhook inválida', 'invalid_signature', undefined, 401, cors);
   }
   ```
   Tirar a variável de "enforce" e, como nenhum provedor está ligado, a função pode sair do ar até lá. Somar limite por IP e tamanho máximo nos campos. **Aceite:** sem segredo configurado, toda chamada recebe 401; teste cobre ausente, inválida e válida.
2. **Limites por usuário e teto diário de IA** — P1 · alto · M · banco + `_shared`
   Semear `rate_limit_settings` (login, reset e passkey: 10 por minuto; IA: 30 por minuto), chave por `user.id`, contagem com `insert … on conflict do update … returning`, e fazer o bloqueio durar o tempo anunciado. Teto diário por usuário nas 14. **Aceite:** a 11ª tentativa de login no minuto dá 429 e permanece bloqueada pelo prazo.
3. **Credencial SIP temporária** — P1 · alto · G · central + `sip-config`. Usuário SIP por ramal com senha curta e trocada, limitado a chamadas permitidas; até lá, remover o caminho legado e corrigir o comentário. **Aceite:** a senha do tronco nunca aparece na resposta.
4. **Teto de upload** — P1 · médio · P · `voice-transcribe`
   ```ts
   if (!(audioFile instanceof File) || audioFile.size > 25 * 1024 * 1024 || !audioFile.type.startsWith('audio/')) {
     return json({ code: 'BAD_REQUEST', error: 'Áudio inválido ou acima de 25 MB' }, 400);
   }
   ```
   **Aceite:** arquivo de 30 MB recebe 400 sem chamar o provedor.
5. **Validar a saída da IA** — P2 · médio · M · esquema Zod com limites, texto do cliente delimitado e instrução de tratá-lo como dado. **Aceite:** nota fora da faixa é recusada; teste com transcrição que tenta dar ordens não muda a nota.
6. **Reduzir dado pessoal enviado** — P1 · alto · M · trocar nome, telefone, CPF e cartão por marcadores antes do envio; consentimento com data antes de `enroll-voice`. **Aceite:** teste confere que o corpo enviado não tem telefone.
7. **CORS por ambiente e erros genéricos** — P2 · médio · P · `localhost` só via `CORS_EXTRA_ORIGINS`, `Vary: Origin`, `internalErrorResponse` nos arquivos citados. **Aceite:** origem `localhost` sem cabeçalho em produção.
8. **LDAP com TLS por padrão e teste de tronco com o filtro** — P2 · médio · P · `assertSafeOutboundUrl` e prazo de 4 s. **Aceite:** destino interno recusado.
9. **Política de retenção** — P2 · alto · decisão do dono · definir prazo por tipo de dado. **Aceite:** prazo escrito e rotina ligada, ou exceção justificada.

---

## 19. Validação (lado servidor)

**Justificativa.** É a parte mais consistente: 65 das 72 edges que leem corpo usam Zod ou o mini-validador da casa, com erro padronizado. Faltam limites de tamanho nos pontos públicos e uma biblioteca só.

**Evidências**
- (+) 33 edges com Zod (31 pelo `validateBody` comum), 32 com o validador próprio; 28 não leem corpo.
- (+) `whatsapp-inbound/schema.ts` restringe o alfabeto do telefone porque ele vira filtro de consulta.
- (+) Teste de propriedades sobre o validador (`_shared/__tests__/validate.fuzz.test.ts`).
- (−) `whatsapp-inbound`: sem tamanho máximo para mensagem, nome e anexos.
- (−) `voice-transcribe/index.ts:46`: `as File` sem conferir.
- (−) `ldap-sync` aceita campos extras; `auto-scorecard` só confere presença.
- (−) Dois validadores com formatos de erro diferentes.
- (−) `check-alerts` exige corpo que o painel de manutenção não manda: o botão sempre falha.

**Checklist**
- ✅ Corpo validado na maioria · ✅ Erro com código · ✅ Consulta parametrizada
- ⚠️ Tamanho máximo · ⚠️ Biblioteca única
- ❌ Arquivo validado · ❌ Contrato tela–servidor testado

**Gaps para 10/10:** limites em entrada pública, arquivo, validador único, contrato.

**Ações corretivas**
1. **Limites em toda entrada pública** — P1 · alto · P · texto até 4.096, nome até 120, anexos até 10, corpo até 256 KB antes do parse. **Aceite:** corpo acima recebe 413.
2. **Um validador só** — P3 · baixo · M · migrar as 32 para `validateBody`. **Aceite:** mesmo formato de erro em todas.
3. **Esquema compartilhado com a tela** — P2 · médio · M · tipos do front saem do esquema da edge. **Aceite:** o caso `check-alerts` quebra na compilação.

---

## Edges sem uso, sem efeito ou simuladas

| Função | Situação | Sugestão |
|---|---|---|
| `voip-load-test` | Sem chamador; a tela diz que ela não existe (`ObservabilityDashboard.tsx:39`) | Remover |
| `wavoip-call` | Responde 501 honesto; não liga | Manter fora do ar até integrar |
| `teams-fetch-recordings` | Nunca importa gravação; informa zero | Remover ou terminar |
| `database-backup` | Conta linhas e diz "completed" | Renomear ou trocar |
| `sync-crm-queue` | Marca concluído sem processar | Corrigir (dimensão 6) |
| `redact-sensitive-audio` | Só detecta | Renomear ou terminar |
| `sync-colaboradores-dp` | O cron atual usa função SQL, não a edge | Remover |
| `cleanup-recordings` | Desagendada por decisão do dono (`20261215160000`) | Manter documentada |
| `voip-failover-notifier` | Chamada sempre recusada no gateway | Corrigir (dimensão 10) |
| `notify-blocked-ip` | Ramo da tela que não é alcançado: o 403 de `validate-ip` chega como erro | Corrigir com a decisão de IP |
| `whatsapp-inbound` | Nenhum provedor ligado encontrado | Fechar até integrar |
| `fuzz-test-runner` | Um dos alvos (`elevenlabs-tts`, `:13`) não existe | Tirar o alvo; não publicar em produção |

`email-inbound` já foi removida do repositório; se continua publicada no Supabase é NÃO VERIFICADO.

---

## Achados mais graves

1. **Qualquer logado lê gravações, fax e exportações completas (P0).** Um agente comum passa por cima da RLS lendo os arquivos gerados pelas edges. *Tentei refutar:* procurei policy restritiva, migration posterior e a definição em produção; o retrato (`policies.md:480`) confirma, e só o DELETE foi corrigido depois. Se o cadastro público estiver aberto, "qualquer logado" vira "qualquer pessoa" (NÃO VERIFICADO).
2. **`whatsapp-inbound` aceita mensagem de qualquer origem (P0).** Um anônimo cria conversas falsas e ocupa agentes. *Tentei refutar:* a trava existe, mas depende de variável que não constava na lista de 13/12, assim como o segredo; o valor de hoje não foi verificado. Um plano do repositório marca o item como resolvido.
3. **16 edges ignoram a RLS sem checar o dono (P1).** Um agente lê resumo, transcrição e nota de colega, ou altera registros dele. *Tentei refutar:* três suspeitas foram descartadas porque o JWT do usuário vai junto; `translate-summary` também, porque lê pela RLS.
4. **Papel vencido continua com acesso de gestão (P1).** Supervisor temporário mantém o acesso. *Tentei refutar:* li a função em produção e a sincronização do perfil, que só roda quando a linha muda, não quando o prazo vence.
5. **Senha SIP: o cofre recusa a edge, e o desenho a entrega ao navegador (P1).** Telefonia por tronco não conecta; quando for consertada, a senha sai na resposta. *Tentei refutar:* a definição em produção é a mesma da migration. O cofre já tem 2 senhas de tronco, então a gravação por outro caminho funciona; o que falha é a chamada feita com a chave de serviço. Não testei em produção.
6. **Recuperação de senha e passkey não funcionam (P1).** Quem perde a senha fica de fora, com o pedido marcado como aprovado. *Tentei refutar:* procurei envio em outro ponto do fluxo e não há; a passkey foi testada localmente com os dois formatos.
7. **Funções que relatam sucesso sem fazer o trabalho (P1).** Backup, fila do CRM e redação de áudio; e os avisos de SLA e failover nunca chegam. *Tentei refutar:* segui a hipótese do comentário de `sync-crm-queue` (gatilhos publicam) e a edge não grava nada que os acione. Se existe backup do próprio Supabase é NÃO VERIFICADO.
8. **Lista de bloqueio e horário só valem no navegador (P1).** Número com 55 escapa da lista, e a edge de recomendação sugere ligar fora do horário. *Tentei refutar:* a tela bloqueia de fato e recusa em erro; a falha está no formato do número e na falta de aplicação no servidor.
