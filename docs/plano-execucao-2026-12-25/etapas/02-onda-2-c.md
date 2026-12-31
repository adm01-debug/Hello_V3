# Onda 2: Acesso, chaves e proteção de dados

Objetivo: só entra quem deve, a chave mestra é trocada sem parada e o discador respeita bloqueio e horário. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E061 · Centralizar a leitura das chaves do Supabase em um módulo único das funções

- **Rastreio:** FP-079 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E060 · paralelizável com E056, E057, E058, E059, E064
- **Objetivo de negócio:** Permitir trocar a chave em um lugar só, sem editar cada função no dia do corte.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D02 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Cada função lê Deno.env.get direto. Nos módulos comuns: _shared/rate-limit.ts:41, hmac.ts:21, validator.ts:64, ai-chat.ts:84 e auth.ts:35. A chave nova chega em SUPABASE_SECRET_KEYS e SUPABASE_PUBLISHABLE_KEYS, em JSON, na posição default. Desde a #955 o deploy republica toda função que importa o módulo alterado.
- **Escopo, fazer:**
  1. Criar _shared/chaves.ts com chaveServico() e chavePublica(): lê o JSON novo e, se faltar, a variável atual
  2. Trocar os 5 módulos comuns para usar o helper
  3. Escrever teste Deno: só a antiga, só a nova, as duas, JSON inválido e nenhuma (erro claro)
  4. Conferir no resumo do deploy-edge.yml que as funções que importam os módulos foram publicadas
- **Escopo, NÃO fazer:** Não mudar qual chave cada módulo usa nem o contrato de erro de auth.ts.
- **Arquivos/objetos esperados:** `supabase/functions/_shared/chaves.ts` (novo); `supabase/functions/_shared/auth.ts`; `supabase/functions/_shared/rate-limit.ts`; `supabase/functions/_shared/hmac.ts`; `supabase/functions/_shared/validator.ts`; `supabase/functions/_shared/ai-chat.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] deno test -A supabase/functions/_shared/ → 0 failed
  - [ ] grep -rn "SUPABASE_SERVICE_ROLE_KEY" supabase/functions/_shared fora de testes → só chaves.ts
  - [ ] grep -rn "SUPABASE_ANON_KEY" supabase/functions/_shared fora de testes → só chaves.ts e comentário
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Login e uma análise de sentimento funcionam e rate_limit_logs recebe linha nova
  - [ ] Inventário atualizado: FP-079 → parcial, fecha na E065
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar as mesmas funções.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E062 · Passar as funções de rotina, login e webhook para o módulo único de chaves

- **Rastreio:** FP-079 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E061 · paralelizável com E057, E058, E059, E064, E066
- **Objetivo de negócio:** Garantir que login, rotinas e entrada de mensagens sobrevivam ao corte da chave antiga.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D02 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** São as 22 funções com verify_jwt = false no config.toml: entre elas login-attempt, request-password-reset, webauthn-*, whatsapp-inbound, webhook-handler, enforce-sla, voip-trunks-healthcheck, dialer-pacing-tick e eventos-despachante. Desde a #974 a tela de login entra por login-attempt: se ela falhar no corte, ninguém entra. eventos-despachante é cópia do kit promo-tarefas.
- **Escopo, fazer:**
  1. Listar as funções públicas pelo config.toml e trocar a leitura direta por chaveServico() e chavePublica()
  2. Rodar os testes de cada pasta alterada
  3. Conferir no log do deploy que cada função está na lista de alvos
  4. Acompanhar cron.job_run_details e net._http_response por 1 hora; em voip-trunks-healthcheck, testar a comparação da chave
- **Escopo, NÃO fazer:** Não editar eventos-despachante aqui: check-promo-tarefas.mjs reprova; a mudança nasce no repositório do kit.
- **Arquivos/objetos esperados:** `supabase/functions/login-attempt/index.ts`; `supabase/functions/request-password-reset/index.ts`; `supabase/functions/whatsapp-inbound/index.ts`; `supabase/functions/enforce-sla/handler.ts`; `supabase/functions/check-queue-metrics/index.ts`; `supabase/config.toml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep por SUPABASE_SERVICE_ROLE_KEY nas pastas do lote → 0, menos eventos-despachante
  - [ ] deno test -A nas pastas do lote → 0, menos eventos-despachante failed
  - [ ] Resposta mais recente de enforce-sla em net._http_response → status_code 200
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Prova do login (prova-login.yml) escreve entrou e o job enforce-sla segue respondendo 200
  - [ ] Inventário atualizado: FP-079 → parcial, fecha na E065
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar o lote.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E063 · Passar as demais funções para o módulo único de chaves

- **Rastreio:** FP-079 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E062 · paralelizável com E058, E059, E064, E066, E067
- **Objetivo de negócio:** Eliminar a última dependência das funções na chave antiga antes do corte.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** G · **Aprovação humana:** não
- **Decisão pendente:** D02 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** Depois do lote 1 restam as funções chamadas pela tela (IA, relatórios, VoIP e administração). A contagem de hoje, somando todos os lotes, é de 68 arquivos com a chave de serviço e 56 com a pública. Várias têm o corpo em handler.ts desde a #934 e a #935.
- **Escopo, fazer:**
  1. Trocar a leitura direta pelo helper em todas as funções restantes
  2. Acrescentar regra em scripts/audit-edge-functions.ts que reprova leitura direta das duas variáveis fora de _shared/chaves.ts
  3. Publicar em grupos de até 20 funções e conferir a lista de alvos do log
- **Escopo, NÃO fazer:** Não alterar regra de negócio, papel exigido nem resposta das funções.
- **Arquivos/objetos esperados:** `supabase/functions/score-call/index.ts`; `supabase/functions/analyze-call/handler.ts`; `supabase/functions/voip-trunks-manage/handler.ts`; `scripts/audit-edge-functions.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rl "SUPABASE_SERVICE_ROLE_KEY\|SUPABASE_ANON_KEY" supabase/functions fora de testes → só _shared/chaves.ts e eventos-despachante
  - [ ] bun scripts/audit-edge-functions.ts → sai 0
  - [ ] deno test -A supabase/functions/ → mesmo número de falhas da main ou menos
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Análise de chamada, relatório de SLA e tela de troncos respondem 200
  - [ ] Inventário atualizado: FP-079 → parcial, fecha na E065
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert e republicar o grupo afetado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E064 · Tirar do front as chamadas que usam a chave pública como identidade do usuário

- **Rastreio:** FP-079 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E021 · paralelizável com E061, E062, E063, E066, E067
- **Objetivo de negócio:** Evitar que telas de IA e de presença parem quando a chave pública antiga for desligada.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** D02 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** src/components/ai/AICallAnalysis.tsx:99 e src/components/calls/live-transcription/useLiveTranscription.ts:58 mandam Bearer com VITE_SUPABASE_PUBLISHABLE_KEY em vez da sessão. src/hooks/useAgentStatus.ts:156 cai na mesma chave quando não há token. useLiveInsights.ts:56 e SlaReportCards.tsx:58 enviam a chave só como apikey.
- **Escopo, fazer:**
  1. Trocar os Bearer com a chave pública pelo access_token da sessão, de preferência com supabase.functions.invoke
  2. Em useAgentStatus, não enviar a atualização quando não houver sessão
  3. Cobrir os 3 casos com teste que falha se o Authorization levar a chave pública
- **Escopo, NÃO fazer:** Não mudar src/integrations/supabase/client.ts nem as variáveis VITE_.
- **Arquivos/objetos esperados:** `src/components/ai/AICallAnalysis.tsx`; `src/components/calls/live-transcription/useLiveTranscription.ts`; `src/hooks/useAgentStatus.ts`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] grep -rn "Bearer ${import.meta.env" src → 0 ocorrências
  - [ ] npx vitest run src/hooks/__tests__/useAgentStatus.coverage.test.tsx → passa
  - [ ] bun run type-check → 0 erros
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Na aba Rede, a chamada analyze-call leva o token do usuário e responde 200
  - [ ] Inventário atualizado: FP-079 → parcial, fecha na E065
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E065 · Trocar a chave de serviço em produção e provar que a antiga não funciona mais

- **Rastreio:** FP-079 (evidência na matriz)
- **Onda / ordem:** Onda 2 · depois de E063, E064 · paralelizável com E057, E058, E059, E066, E067
- **Objetivo de negócio:** Encerrar o acesso de qualquer cópia antiga da chave que ignora as regras do banco.
- **Tipo:** infra · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D02 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A auditoria (FP-079) pede a troca da chave de serviço: apagar arquivo não revoga chave, só a troca no painel resolve. Com as etapas anteriores, funções e front já leem a chave nova. SUPABASE_SECRET_KEY no GitHub alimenta o inventário semanal.
- **Escopo, fazer:**
  1. Com o dono: criar a chave nova, gravar nos segredos das funções e do GitHub e na variável VITE_SUPABASE_PUBLISHABLE_KEY da Vercel
  2. Redeploy do front, health-check e prova-login.yml
  3. Desligar as chaves antigas no painel do Supabase
  4. Testar a chave antiga sem imprimir o valor e registrar só o status HTTP
- **Escopo, NÃO fazer:** Não desligar a antiga antes de login, rotina e função responderem com a nova; não imprimir chave.
- **Arquivos/objetos esperados:** `.github/workflows/inventario-estado-semanal.yml`; `docs/runbooks/chaves-api-supabase.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] curl em /rest/v1/agents com a chave antiga → 401
  - [ ] curl em /rest/v1/agents com a chave nova → 200
  - [ ] cron.job_run_details 1 hora depois → 0 com status failed; net._http_response → 0 com 401
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: Usuário real entra, vê o painel e recebe notificação após a troca
  - [ ] Inventário atualizado: FP-079 → resolvido (E065)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Religar as chaves antigas no painel enquanto a correção é feita.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E066 · Exigir a mesma regra de senha no servidor e na redefinição

- **Rastreio:** FP-083, FP-177 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E062, E063, E064, E065, E067
- **Objetivo de negócio:** A conta não volta a usar senha fraca ou já vazada, nem por fora da tela.
- **Tipo:** código-front + infra · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D22 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** 
  - PasswordStrength.tsx:19-57 consulta a base pública de vazamentos. O cadastro usa usePasswordStrength e trava o botão (Register.tsx:27,37,181). A redefinição só mostra o componente: ResetPassword.tsx:250 desabilita apenas por isLoading e :62 grava a senha mesmo com o aviso na tela.
  - A tela exige 8 caracteres, símbolo e 3 dos 5 critérios (PasswordStrength.tsx:255-261). A medição de 22/11, guardada em scorecard-final.md:1333, traz password_required_characters nulo e tamanho mínimo 10. O retrato de 25/12 não trouxe a configuração do Auth porque o token estava inválido.
- **Escopo, fazer:**
  1. Usar usePasswordStrength em ResetPassword.tsx e recusar o envio quando isValid for falso
  2. Desabilitar o botão enquanto isCheckingLeak for verdadeiro
  3. Teste: senha marcada como vazada não chama supabase.auth.updateUser
  4. Ler GET /v1/projects/cfmlmcdyjuotqobjapng/config/auth e anotar password_min_length e password_required_characters
  5. Se já exigir letras, número e símbolo → fechar com o valor lido; se nulo → gravar a regra pelo painel, com o dono
  6. Se o mínimo do servidor for maior que 8 → ajustar o texto e o mínimo de PasswordStrength.tsx em PR
- **Escopo, NÃO fazer:** Não enviar a senha nem o hash completo; manter só os 5 primeiros caracteres do hash. Não reduzir o tamanho mínimo atual nem forçar troca de senha de quem já tem conta.
- **Arquivos/objetos esperados:** `src/pages/ResetPassword.tsx`; `src/pages/__tests__/ResetPassword.senhaVazada.test.tsx` (novo); `src/components/auth/PasswordStrength.tsx`; `docs/audit/scorecard-final.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] npx vitest run src/pages/__tests__/ResetPassword.senhaVazada.test.tsx → passa
  - [ ] O mesmo teste contra o arquivo antigo → falha
  - [ ] npx eslint src/pages/ResetPassword.tsx → 0 erros
  - [ ] GET config/auth → password_required_characters preenchido
  - [ ] Cadastro pela API com senha só de letras → 422 weak_password
  - [ ] Mínimo mostrado na tela = password_min_length lido
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em /reset-password, uma senha conhecida como vazada deixa o botão desabilitado
  - [ ] Em produção: Cadastro com senha fora da regra é recusado com mensagem clara
  - [ ] Inventário atualizado: FP-177 → resolvido (E066)
  - [ ] Inventário atualizado: FP-083 → parcial, fecha na E192
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** git revert da PR. Voltar password_required_characters ao valor anotado.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E067 · Bloquear as contas de teste no login de produção

- **Rastreio:** OBS-LED-03 (evidência na matriz)
- **Onda / ordem:** Onda 2 · sem dependência direta · paralelizável com E062, E063, E064, E065, E066
- **Objetivo de negócio:** Só pessoas da empresa conseguem entrar no sistema.
- **Tipo:** banco · **Risco:** R3 · **Esforço:** P · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** D12 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** A auditoria registra perfis sem papel criados por testes (OBS-LED-03). O inventário de 28/12 conta 11 perfis e 5 papéis. A conta E2E dos segredos E2E_ADMIN_* é usada por prova-login.yml e prova-ramal.yml e precisa continuar. A regra do dono é não apagar informação: por isso bloquear em vez de excluir.
- **Escopo, fazer:**
  1. Listar em consulta só de leitura as contas sem papel ativo, com data do último acesso, e mandar ao dono em privado, com a conta E2E marcada como exceção
  2. Com o aceite, suspender cada conta pelo Auth (banimento) e encerrar as sessões
  3. Procurar nos testes e workflows algum uso das contas suspensas e trocar pela conta E2E única
- **Escopo, NÃO fazer:** Não apagar conta nem perfil; não publicar e-mails em PR, issue ou documento.
- **Arquivos/objetos esperados:** `docs/qa/05-PROGRESSO.md`; `.github/workflows/prova-login.yml`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] Login com uma conta suspensa → 400 user_banned
  - [ ] Contas ativas sem papel no banco → 0
  - [ ] prova-login.yml depois do bloqueio → escreve entrou
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Em produção: As pessoas com papel ativo continuam entrando normalmente
  - [ ] Inventário atualizado: OBS-LED-03 → resolvido (E067)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, resposta real de produção.
- **Rollback:** Retirar a suspensão da conta no painel do Auth.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E068 · Verificar a onda 2 em produção: acesso, chaves e discagem

- **Rastreio:** IDs fechados na onda 2 (17, ver matriz)
- **Onda / ordem:** Onda 2 · depois de E047 a E067 · fecha a onda, não corre em paralelo
- **Objetivo de negócio:** provar que só entra quem deve, a chave mestra é trocada sem parada e o discador respeita bloqueio e horário.
- **Tipo:** verificação · **Risco:** R0 · **Esforço:** P · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A onda 2 vai da E047 à E067. "Mergeado" não prova que está no ar: a medição de 30/12 achou migrations mergeadas e ausentes em produção.
- **Escopo, fazer:**
  1. Conferir no CSV se todas as etapas da onda estão concluídas ou bloqueadas com motivo.
  2. Executar, só com leitura e contas de teste, cada item do checklist abaixo e colar a saída.
  3. Se um falhar, reabrir a etapa que o entregou, com a saída; não corrigir aqui.
- **Escopo, NÃO fazer:** não corrigir código nem banco nesta etapa.
- **Arquivos/objetos esperados:** `plano_200_etapas.csv`; `docs/qa/05-PROGRESSO.md`
- **Checklist de conclusão:**
  - [ ] OPTIONS em `health-check` com Origin http://localhost:5173 → sem `Access-Control-Allow-Origin`
  - [ ] `select public.pode_discar('190') ->> 'can_dial'` → true; número de teste bloqueado → recusado
  - [ ] Lints do banco → 0 de `security_definer_view`
  - [ ] Mudança de teste na matriz de permissões → 1 linha em `audit_logs`
  - [ ] Se a D02 foi aprovada e executada: chave antiga em /rest/v1/ → 401; senão, item anotado como bloqueado
  - [ ] Resultado registrado no plano e decisão de fluxo escrita (seguir para outra etapa ou fechar o item)
- **Evidência a anexar no fechamento:** saída de cada comando, consulta ou requisição.
- **Rollback:** nada muda em produção.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
