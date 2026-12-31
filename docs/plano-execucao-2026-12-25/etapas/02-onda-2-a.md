# Onda 2: Acesso, chaves e proteção de dados

Objetivo: só entra quem deve, a chave mestra é trocada sem parada e o discador respeita bloqueio e horário. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E047 · Liberar 190, 191, 192 e 193 em todas as checagens do discador

- **Rastreio:** FP-089 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E048, E049, E050, E051, E052
- **Objetivo de negócio:** Ninguém fica impedido de chamar socorro por regra de horário, feriado ou consentimento.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** dialing-gate.ts:29-36,60 libera os números de emergência, mas `preDialCheck` (useDNCCompliance.ts:298) não tem essa exceção. Ele roda antes em PhoneDialer.tsx:164 e em `initiateCall`. Resultado: 190 é recusado fora do horário, em feriado ou sem consentimento.
- **Escopo, fazer:**
  1. Importar `isEmergencyNumber`, já exportada por src/lib/dialer/dialing-gate.ts, em useDNCCompliance.ts.
  2. Em preDialCheck, devolver `canDial: true` para emergência antes de qualquer consulta.
  3. Testar os quatro números com horário fechado, feriado e lista de bloqueio.
- **Escopo, NÃO fazer:** Não liberar outros números curtos nesta etapa.
- **Arquivos/objetos esperados:** `src/lib/dialer/dialing-gate.ts`; `src/hooks/useDNCCompliance.ts`; `src/hooks/__tests__/useDNCCompliance.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `npx vitest run src/hooks/__tests__/useDNCCompliance.coverage.test.tsx` → 0 falhas, com 190, 191, 192 e 193 liberados fora do horário.
  - [ ] `npx vitest run src/lib/__tests__/dialing-gate.test.ts` → 0 falhas.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Fora do horário, digitar 190 e apertar ligar não mostra 'Chamada bloqueada por compliance' (sem completar a ligação).
  - [ ] Inventário atualizado: FP-089 → resolvido (E047)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit na main; a Vercel republica a versão anterior.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E048 · Aplicar em produção a regra do banco que barra número proibido na campanha

- **Rastreio:** ET-037 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E047, E049, E050, E051, E052
- **Objetivo de negócio:** O discador deixa de entregar número bloqueado ou fora do horário, mesmo que a tela falhe.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A #996 (30/12) levou a decisão ao banco: `pode_discar` confere bloqueio, pedido de não contato e horário, e `claim_next_dialer_contact` só entrega contato liberado. A medição de 30/12 (docs/BANCO-FORA-DO-AR.md) achou `pode_discar` e `telefone_normalizado` ausentes na produção. Se foi aplicada depois disso está ⚠ confirmar.
- **Escopo, fazer:**
  1. Consultar em produção se `pode_discar(text,timestamptz)` já existe; se existir, pular para a prova.
  2. Se não, com aprovação, rodar `Aplicar migration (manual)` com ref main e o arquivo 20261229200000: primeiro dry-run, depois APLICAR.
  3. Rodar os testes discagem_decidida_no_banco e discagem_normalizacao_telefone no modo verificar e anotar o resultado no livro.
- **Escopo, NÃO fazer:** Não chamar `claim_next_dialer_contact` para testar: ela reserva o contato.
- **Arquivos/objetos esperados:** `supabase/migrations/20261229200000_discagem_decidida_no_banco.sql`; `supabase/tests/discagem_decidida_no_banco_rls_test.sql`; `supabase/tests/discagem_normalizacao_telefone_rls_test.sql`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] `select to_regprocedure('public.pode_discar(text,timestamptz)')` em produção → não nulo.
  - [ ] `select public.pode_discar('190') ->> 'can_dial'` → true; com número vazio → false.
  - [ ] assinaturas de `claim_next_dialer_contact` em pg_proc → exatamente 1, com `p_agora`.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Número próprio posto na lista de bloqueio faz `pode_discar` responder `dnc`, com ou sem o 55.
  - [ ] Inventário atualizado: ET-037 → parcial (E048); o resto está adiado (seção 8 do plano)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Rodar supabase/voltas/20261229_discagem_decidida_no_banco.sql.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E049 · Tirar localhost e endereços da Lovable da lista de origens das funções em produção

- **Rastreio:** FP-055 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E047, E048, E050, E051, E053
- **Objetivo de negócio:** Só o site oficial conversa com o servidor a partir do navegador.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** supabase/functions/_shared/cors.ts:3-14 tem lista fixa com hello-v3.vercel.app, 5 portas de localhost, uma prévia id-preview em lovable.app e lovable.dev. CORS_EXTRA_ORIGINS (linhas 17-20) já libera origem sem alterar código. O teste _shared/__tests__/cors.test.ts:28-33 fixa a prévia e localhost como liberados e precisa mudar junto.
- **Escopo, fazer:**
  1. Deixar só https://hello-v3.vercel.app na lista fixa e atualizar _shared/cors_test.ts e _shared/__tests__/cors.test.ts
  2. Trocar o Origin lovable.dev usado em 7 testes de função (grep lovable.dev em supabase/functions)
  3. Explicar CORS_EXTRA_ORIGINS para quem roda local em .env.example:133-135
  4. Conferir no resumo do deploy que as funções que importam cors.ts foram publicadas
- **Escopo, NÃO fazer:** Não ecoar origem desconhecida nem usar asterisco; não cadastrar localhost no segredo de produção.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/cors.ts`; `supabase/functions/_shared/cors_test.ts`; `supabase/functions/_shared/__tests__/cors.test.ts`; `supabase/functions/check-dnc/__tests__/index.test.ts`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/_shared/ → 0 failed; grep lovable.dev em supabase/functions → 0
  - [ ] OPTIONS em health-check com Origin http://localhost:5173 → sem Access-Control-Allow-Origin
  - [ ] OPTIONS em health-check com Origin https://hello-v3.vercel.app → cabeçalho com essa origem
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: https://hello-v3.vercel.app usa funções sem erro de CORS no console
  - [ ] Inventário atualizado: FP-055 → resolvido (E049)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar as funções.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E050 · Pôr limite de uso nas duas funções de voz que faltam e incluir a ElevenLabs no teste do CI

- **Rastreio:** ET-012 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E047, E048, E049, E051, E052
- **Objetivo de negócio:** Impedir gasto sem controle de crédito de voz e de IA por uso repetido.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A #1013 pôs limite nas 11 funções de IA que faltavam e fez o teste reprovar quem esquece. Ficaram de fora voice-transcribe (index.ts:64) e elevenlabs-conversation-token (handler.ts:66), que só falam com a ElevenLabs. transcribe-recording tem reserva por gravação e teto mensal em dólar (#964) e não precisa.
- **Escopo, fazer:**
  1. Chamar checkRateLimitDB com { onError: 'deny' } logo após a sessão ser validada nas 2 funções e responder 429 RATE_LIMITED
  2. Separar o corpo de voice-transcribe em handler.ts para poder testar
  3. Em rate-limit-fecha_test.ts, incluir api.elevenlabs.io na busca, com transcribe-recording como exceção explicada
- **Escopo, NÃO fazer:** Não mudar o limite por minuto da RPC check_rate_limit, o teto mensal de transcrição nem o papel exigido.
- **Arquivos/objetos esperados:** `supabase/functions/voice-transcribe/index.ts`; `supabase/functions/voice-transcribe/handler.ts` (novo); `supabase/functions/voice-transcribe/__tests__/limite.test.ts` (novo); `supabase/functions/elevenlabs-conversation-token/handler.ts`; `supabase/functions/elevenlabs-conversation-token/__tests__/limite.test.ts` (novo); `supabase/functions/_shared/__tests__/rate-limit-fecha_test.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/_shared/__tests__/rate-limit-fecha_test.ts → passa; contra a main anterior → falha citando as 2 funções
  - [ ] deno test -A nas 2 pastas → 0 failed, com caso 429 que não chama o provedor
  - [ ] deno check nos arquivos alterados → sai 0
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Transcrição ao vivo e atendente de voz seguem respondendo 200 em uso normal
  - [ ] Inventário atualizado: ET-012 → resolvido (E050)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert; o deploy republica as 2 funções.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E051 · Conferir se o SMS do segundo fator funciona e esconder o cartão se não funcionar

- **Rastreio:** FP-175 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E048, E049, E050, E052, E053
- **Objetivo de negócio:** Não oferecer uma proteção de conta que falha no meio do cadastro.
- **Tipo:** verificação · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** TwoFactorAuth.tsx:102 chama enrollPhone (useMFA.ts:104-112), que usa o cadastro nativo de telefone do Supabase. Isso só envia código com provedor de SMS ligado no painel, o que nunca foi medido. SmsCard aparece sempre (:236). Desde a #984 quem tem segundo fator precisa do código para entrar: a conta passa a depender desse SMS.
- **Escopo, fazer:**
  1. Ler GET /auth/v1/settings com a chave pública e olhar o campo de telefone
  2. Se estiver ligado → testar com um número do dono e fechar com a data; se desligado → esconder SmsCard e o texto de SMS
  3. Se esconder, cobrir com teste de TwoFactorAuth sem o cartão
- **Escopo, NÃO fazer:** Não contratar provedor de SMS nem mexer no fator por aplicativo ou nas passkeys.
- **Arquivos/objetos esperados:** `src/pages/TwoFactorAuth.tsx`; `src/pages/two-factor/SmsCard.tsx`; `src/hooks/useMFA.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] GET /auth/v1/settings → valor de external.phone registrado em 05-PROGRESSO.md
  - [ ] Se phone = false: npx vitest run no teste novo → cartão de SMS ausente
  - [ ] Se phone = true: código recebido e fator com status verified
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
  - [ ] Em produção: /two-factor-auth mostra só os métodos que concluem o cadastro
  - [ ] Inventário atualizado: FP-175 → resolvido (E051)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E052 · Configurar o envio dos e-mails de IP bloqueado e de aparelho novo

- **Rastreio:** FP-163 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E050, E051, E053, E054, E055
- **Objetivo de negócio:** O responsável é avisado por e-mail quando alguém é barrado ou entra de aparelho novo.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** notify-blocked-ip/index.ts:97-127 e notify-new-device/index.ts:126-147 respondem emailSent false quando falta segredo de envio. Em 13/12 a produção não tinha RESEND_API_KEY, FROM_EMAIL nem ADMIN_EMAIL (05-PROGRESSO.md:835). O remetente de teste já foi retirado e há teste para isso.
- **Escopo, fazer:**
  1. Com o dono: verificar um domínio remetente no Resend e escolher o e-mail que recebe os alertas
  2. Gravar RESEND_API_KEY, FROM_EMAIL e ADMIN_EMAIL nos segredos das funções
  3. Disparar um alerta de teste para o próprio responsável e ler a resposta
- **Escopo, NÃO fazer:** Não usar resend.dev como remetente nem e-mail de cliente no teste.
- **Arquivos/objetos esperados:** `supabase/functions/notify-blocked-ip/index.ts`; `supabase/functions/notify-new-device/index.ts`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] Resposta de notify-blocked-ip com usuário de teste → emailSent true
  - [ ] Painel do Resend → 1 envio com status delivered
  - [ ] Nomes dos 3 segredos aparecem na lista de segredos do projeto
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: O responsável recebe o e-mail de alerta com o domínio da empresa
  - [ ] Inventário atualizado: FP-163 → resolvido (E052)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Apagar os 3 segredos; as funções voltam a responder emailSent false.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E053 · Preparar as migrations da trilha de permissões e da view da fila de eventos

- **Rastreio:** ET-139, FP-086 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E050, E051, E052, E055, E056
- **Objetivo de negócio:** Saber quem mudou permissão de quem e zerar o aviso mais alto do banco.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** 
  - No retrato do banco de 25/12, audit_logs_resource_type_check lista 30 tipos e não inclui role_permissions; nenhuma migration de 25 a 31/12 mexeu nele. O gatilho trg_audit_role_permissions chama audit_role_change(), que grava resource_type com o nome da tabela e transforma o erro em aviso. RoleAuditTrail.tsx:126 busca justamente user_roles e role_permissions.
  - O retrato do banco de 25/12 tem um único lint ALTA: view_security_definer em public.evento_fila_saude, criada na migration 20261219234500:539 por cópia do kit promo-tarefas. As outras views já têm security_invoker, inclusive gravacoes_lista (#944). Só service_role tem acesso à view (grants.md:245).
- **Escopo, fazer:**
  1. Criar migration que recria o CHECK com role_permissions, no padrão de 20261204260000 (drop, add not valid, validate)
  2. Criar teste SQL: alterar role_permissions em transação revertida e conferir a linha em audit_logs
  3. Atualizar docs/agentes/banco.md com a regra: tabela nova com gatilho de auditoria entra na lista
  4. Escrever a volta em supabase/voltas/ e ensaiar aplicar, desfazer e reaplicar em banco descartável (docs/runbooks/reversao-de-migration.md)
  5. Criar migration com ALTER VIEW public.evento_fila_saude SET (security_invoker = true)
  6. Criar teste SQL que falha se qualquer view de public estiver sem a opção
  7. Abrir aviso no repositório adm01-debug/promo-tarefas para o modelo nascer corrigido
- **Escopo, NÃO fazer:** Não reescrever linhas antigas de audit_logs nem unificar grafias já gravadas. Não editar a cópia em supabase/promo-tarefas: scripts/check-promo-tarefas.mjs reprova.
- **Arquivos/objetos esperados:** `supabase/migrations/<data>_audit_role_permissions_check.sql` (novo); `supabase/tests/audit_role_permissions_rls_test.sql` (novo); `supabase/voltas/<data>_audit_role_permissions_check.sql` (novo); `supabase/migrations/manifest.json`; `docs/agentes/banco.md`; `supabase/migrations/<data>_evento_fila_saude_security_invoker.sql` (novo); `supabase/voltas/<data>_evento_fila_saude_security_invoker.sql` (novo); `supabase/tests/views_security_invoker_rls_test.sql` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Job Banco descartavel com o teste novo → verde
  - [ ] O teste novo sem a migration → FALHA (0 linhas em audit_logs)
  - [ ] node scripts/ci/check-migrations.mjs → sai 0
  - [ ] O teste novo sem a migration → FALHA citando evento_fila_saude
  - [ ] node scripts/check-promo-tarefas.mjs → sai 0
  - [ ] PR aberta com CI verde e SQL de volta; aprovação humana registrada (quem e quando) antes do merge
  - [ ] PR mergeada; nada aplicado em produção nesta etapa
  - [ ] Inventário atualizado: ET-139 → parcial, fecha na E054; FP-086 → parcial, fecha na E054
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Fechar a PR sem aplicar.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
