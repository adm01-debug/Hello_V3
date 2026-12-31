# Onda 7: WhatsApp, pesquisa, Singu e escala

Objetivo: o atendente responde pelo Zapp, a pesquisa vai e volta, e a escala muda de verdade. Leia antes as regras globais (seção 4) em [PLANO_200_ETAPAS.md](../PLANO_200_ETAPAS.md).

### E158 · Mostrar as ligações do contato dentro da conversa do Inbox

- **Rastreio:** FP-006 (evidência na matriz)
- **Onda / ordem:** Onda 7 · sem dependência direta · paralelizável com E159, E160, E161, E162, E163
- **Objetivo de negócio:** O atendente vê voz e texto do mesmo cliente numa linha do tempo só.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O roadmap D1 promete WhatsApp, SMS e voz numa linha única. O filtro 'Voz' existe em Inbox.tsx:143, mas nenhum código cria conversa com channel='voice', então vem sempre vazio. As ligações do Hello ficam em call_sessions, por contact_id e com acesso por pessoa e equipe. As antigas do Bitrix não saem dessa tabela para a tela (20261227010000) e ficam fora aqui.
- **Escopo, fazer:**
  1. Na conversa com contact_id, buscar as últimas 50 ligações do contato e intercalar por data com as mensagens, com direção, duração e situação.
  2. Dar link de cada ligação para /history?session=<id>.
  3. Tirar a opção 'Voz' do filtro de canal.
- **Escopo, NÃO fazer:** Não criar conversa artificial para cada ligação nem mudar política de acesso.
- **Arquivos/objetos esperados:** `src/pages/Inbox.tsx`; `src/hooks/useLigacoesDoContato.ts` (novo); `src/hooks/__tests__/useLigacoesDoContato.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/hooks/__tests__/useLigacoesDoContato.test.tsx → passa: ordena por data e, sem contact_id, não consulta
  - [ ] grep -n 'value="voice"' src/pages/Inbox.tsx → 0 linhas
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Conversa de contato com ligação gravada mostra a ligação na linha do tempo.
  - [ ] Inventário atualizado: FP-006 → parcial, fecha na E169
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; nenhum dado muda.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E159 · Criar a função que busca contato no Singu por telefone ou nome

- **Rastreio:** OBS-BTX-05 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E077, E105 · paralelizável com E158, E161, E162, E163, E164
- **Objetivo de negócio:** O Hello passa a consultar o cadastro mestre em vez de manter agenda paralela.
- **Tipo:** edge · **Risco:** R3 · **Esforço:** M · **Aprovação humana:** sim, antes de aplicar
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** O mapeamento pede que a antiga aba Bitrix seja substituída por busca no Singu, fonte única de contato (bitrix-mapeamento, P-3 item 6). A #923 trocou por leitura da própria tabela contacts. O formato e a autenticação saem do documento contrato-contatos-singu.
- **Escopo, fazer:**
  1. Criar singu-buscar-contato: exige sessão, recebe telefone ou nome com 3 letras ou mais e devolve no máximo 20 itens com id, nome, empresa e telefone.
  2. Chamar o Singu com prazo de 8 s e devolver 502 claro se ele falhar.
  3. Cadastrar o segredo de acesso, com aprovação do dono, e testar sessão ausente, sem resultado e queda do Singu.
- **Escopo, NÃO fazer:** Não gravar nada no Singu e não devolver campo além dos listados.
- **Arquivos/objetos esperados:** `supabase/functions/singu-buscar-contato/index.ts` (novo); `supabase/functions/singu-buscar-contato/index.test.ts` (novo); `supabase/config.toml`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Aprovação humana registrada na PR (quem e quando) ANTES de aplicar
  - [ ] Estado anterior ou cópia registrado antes de aplicar
  - [ ] deno test -A supabase/functions/singu-buscar-contato/ → passa: sem sessão 401, vazio 200 com lista vazia, Singu fora 502
  - [ ] node scripts/ci/check-env-example.mjs → sem erro
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: POST sem Authorization em singu-buscar-contato responde 401.
  - [ ] Inventário atualizado: OBS-BTX-05 → parcial, fecha na E160
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Despublicar a função pelo workflow manual e revogar o segredo.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E160 · Buscar no Singu ao criar contato e usar o cadastro que já existe

- **Rastreio:** OBS-BTX-05 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E019, E159 · paralelizável com E158, E161, E162, E163, E164
- **Objetivo de negócio:** Acaba a duplicidade de cliente entre Hello e Singu na hora do cadastro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** CreateContactDialog.tsx valida e grava direto em contacts, sem olhar o Singu. contacts tem external_id e source para guardar a referência, e o ContactCard já trata source 'singu' (linha 72).
- **Escopo, fazer:**
  1. No diálogo de novo contato, ao digitar telefone ou nome, consultar a função e listar os cadastros encontrados.
  2. Ao escolher um, preencher os campos e gravar external_id do Singu com source='singu'.
  3. Se o Singu não responder, avisar e deixar cadastrar manualmente.
- **Escopo, NÃO fazer:** Não importar a base do Singu em lote.
- **Arquivos/objetos esperados:** `src/components/contacts/CreateContactDialog.tsx`; `src/hooks/useBuscaSingu.ts` (novo); `src/hooks/__tests__/useBuscaSingu.test.tsx` (novo)
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/hooks/__tests__/useBuscaSingu.test.tsx → passa: 1 chamada após a pausa de digitação e erro vira aviso
  - [ ] Teste do diálogo: escolher resultado grava source='singu' e external_id preenchido
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Digitar o telefone de um cliente do Singu em /contacts mostra o cadastro existente.
  - [ ] Inventário atualizado: OBS-BTX-05 → resolvido (E160)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; contatos gravados permanecem.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E161 · Fazer a sugestão de troca de turno ler as colunas que existem

- **Rastreio:** FP-034 (evidência na matriz)
- **Onda / ordem:** Onda 7 · sem dependência direta · paralelizável com E158, E159, E160, E163, E164
- **Objetivo de negócio:** Com turnos cadastrados, a sugestão aparece; falha de leitura vira erro.
- **Tipo:** edge · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** A edge pede `agent_id`, `starts_at` e `ends_at` em `agent_shifts` e notas inexistentes em `agent_weekly_stats`. O banco tem `agent_name`, `shift_date`, `start_time`, `end_time`, `avg_satisfaction` e `avg_performance`. O erro é engolido e a tela diz "0 sugestões".
- **Escopo, fazer:**
  1. Reescrever as consultas com as colunas reais e devolver erro quando a leitura falhar.
  2. Extrair a regra para função pura e testar conflito, folga e nota.
  3. Trocar o rótulo "IA" por "regra automática" na tela.
- **Escopo, NÃO fazer:** Não criar colunas para combinar com o código antigo.
- **Arquivos/objetos esperados:** `supabase/functions/suggest-shift-swaps/index.ts`; `supabase/functions/suggest-shift-swaps/regra_test.ts` (novo); `src/hooks/useShiftSwapSuggestions.ts`; `src/pages/Scheduling.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] `deno test -A supabase/functions/suggest-shift-swaps/` passa com 2 turnos trocáveis gerando 1 sugestão.
  - [ ] Teste com erro de leitura devolve 500, não lista vazia.
  - [ ] `grep -n "starts_at" supabase/functions/suggest-shift-swaps/index.ts` não devolve linha.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Run do `deploy-edge.yml` verde, com a função entre os alvos (id registrado)
  - [ ] Em produção: Log do `deploy-edge.yml` lista `suggest-shift-swaps` entre os alvos publicados.
  - [ ] Inventário atualizado: FP-034 → parcial, fecha na E162
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; a edge anterior é republicada.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E162 · Fazer a aprovação trocar os turnos de verdade

- **Rastreio:** FP-034 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E161 · paralelizável com E159, E160, E163, E164, E165
- **Objetivo de negócio:** Aprovar uma sugestão muda a escala dos dois agentes e registra quem aprovou.
- **Tipo:** código-front · **Risco:** R2 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** Hoje aprovar só muda o status da sugestão. Os turnos continuam iguais e `approved_by` fica vazio, então a escala mostrada não reflete a decisão do supervisor.
- **Escopo, fazer:**
  1. Na aprovação, trocar `agent_name` dos dois turnos e gravar `approved_by`.
  2. Conferir antes se os turnos ainda são os da sugestão; se mudaram, recusar com aviso.
  3. Desfazer a primeira troca se a segunda falhar e cobrir em teste.
- **Escopo, NÃO fazer:** Não aplicar troca automática sem aprovação do supervisor.
- **Arquivos/objetos esperados:** `src/hooks/useShiftSwapSuggestions.ts`; `src/hooks/useShifts.ts`; `src/pages/Scheduling.tsx`; `src/hooks/__tests__/useShiftSwapSuggestions.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste: aprovar troca os agentes nos 2 turnos e grava `approved_by`.
  - [ ] Teste com falha no segundo turno deixa os 2 como estavam.
  - [ ] Teste com turno alterado mostra aviso e não grava.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Troca aprovada em produção aparece na escala após recarregar.
  - [ ] Inventário atualizado: FP-034 → resolvido (E162)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; trocas feitas são desfeitas pela tela.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E163 · Dar ao agente uma tela para pedir e acompanhar a própria folga

- **Rastreio:** FP-103 (evidência na matriz)
- **Onda / ordem:** Onda 7 · sem dependência direta · paralelizável com E160, E161, E162, E164, E165
- **Objetivo de negócio:** O agente pede folga e vê a resposta; o supervisor aprova com registro.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** nenhuma
- **Contexto mínimo (da auditoria):** As políticas de `time_off_requests` já deixam o agente criar e ver o próprio pedido. O formulário, porém, está em `/scheduling`, aberta só a supervisor e administrador. A revisão não grava `reviewed_by`.
- **Escopo, fazer:**
  1. Criar a tela "Minhas folgas" para qualquer logado, com pedido e situação, reaproveitando `useTimeOff`.
  2. Gravar `reviewed_by` na aprovação e na recusa.
  3. Pôr a rota no menu do agente e cobrir em teste.
- **Escopo, NÃO fazer:** Não abrir `/scheduling` ao agente nem mudar políticas do banco.
- **Arquivos/objetos esperados:** `src/pages/MinhasFolgas.tsx` (novo); `src/routes/protectedRoutes.tsx`; `src/hooks/useTimeOff.ts`; `src/components/layout/AppSidebar.tsx`; `src/hooks/__tests__/useTimeOff.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] Teste: agente envia pedido e vê "Pendente".
  - [ ] Teste: aprovar grava `reviewed_by` com o usuário atual.
  - [ ] Teste de rota: agente abre "Minhas folgas" e não abre `/scheduling`.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Conta de agente em produção abre a tela pelo menu.
  - [ ] Inventário atualizado: FP-103 → resolvido (E163)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit da PR; pedidos ficam no banco.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E164 · Escrever o que a central telefônica faz e o que o sistema manda a ela

- **Rastreio:** FP-053, FP-027, FP-052, FP-007 (evidência na matriz)
- **Onda / ordem:** Onda 7 · sem dependência direta · paralelizável com E161, E162, E163, E165, E166
- **Objetivo de negócio:** O dono sabe o que contratar, e a equipe sabe o que construir, antes de gastar com servidor.
- **Tipo:** docs · **Risco:** R0 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D01 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** `call_queues`, `ring_groups`, `call_flows` e `queue_skill_requirements` têm só cadastro: nenhuma chamada passa por elas. Estacionar para outro atendente e escutar com áudio também dependem de central. Desde a #987 o navegador não recebe mais a senha do tronco, e falta quem registre o ramal por ele (docs/agentes/telefonia-voip.md).
- **Escopo, fazer:**
  1. Escrever a ADR com o papel da central: registro do ramal sem senha no navegador, fila, toque em grupo, URA, música, estacionamento, escuta e barreira de discagem.
  2. Definir o formato que o sistema exporta (filas, membros, ordem, estratégia, habilidades) e os eventos que a central devolve.
  3. Listar servidor, custo mensal, quem opera e plano de volta.
  4. Se a decisão não for central própria, listar o que sai da tela.
- **Escopo, NÃO fazer:** Não contratar nem instalar nada nesta etapa.
- **Arquivos/objetos esperados:** `docs/adr/*-central-telefonica.md` (novo); `docs/agentes/telefonia-voip.md`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] A ADR tem uma linha para cada tabela: call_queues, ring_groups, call_flows, queue_skill_requirements e parked_calls.
  - [ ] A ADR traz custo mensal com fonte e data, e o esquema JSON de exportação e de eventos.
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Inventário atualizado: FP-052, FP-007 → resolvido (E164)
  - [ ] Inventário atualizado: FP-053, FP-027 → parcial (E164); o resto está adiado (seção 8 do plano)
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist.
- **Rollback:** Reverter o commit do documento.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E165 · Criar o link que abre a conversa no Zapp Web com contato e texto prontos

- **Rastreio:** FP-006 (evidência na matriz)
- **Onda / ordem:** Onda 7 · sem dependência direta · paralelizável com E160, E161, E162, E163, E164
- **Objetivo de negócio:** O atendente fala com o cliente pelo WhatsApp oficial da empresa em um clique.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** O kit descreve o deep link do Zapp (?view=inbox&telefone=&origem=&ref=, com texto opcional) e aceita 'hello' como origem no evento conversa.aberta v1 (contratos.gerado.ts:1233). O Hello não tem nenhum link para o Zapp; ContactCard.tsx só oferece ligar.
- **Escopo, fazer:**
  1. Confirmar no repo Zapp_Web_V2 o receptor do link (parâmetros, origem 'hello') e o endereço público; citar arquivo:linha na PR.
  2. Criar src/lib/zapp-link.ts: telefone normalizado, origem=hello, ref=id do contato, texto codificado; endereço em VITE_ZAPP_URL.
  3. Pôr a ação 'WhatsApp no Zapp' no menu do ContactCard, escondida sem telefone ou sem VITE_ZAPP_URL.
- **Escopo, NÃO fazer:** Não chamar API do WhatsApp nem guardar credencial do Zapp no Hello.
- **Arquivos/objetos esperados:** `src/lib/zapp-link.ts` (novo); `src/lib/__tests__/zapp-link.test.ts` (novo); `src/components/contacts/ContactCard.tsx`; `.env.example`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/lib/__tests__/zapp-link.test.ts → passa: texto com acento e & chega íntegro; telefone inválido devolve null
  - [ ] node scripts/ci/check-env-example.mjs → sem erro
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em /contacts, 'WhatsApp no Zapp' abre nova aba do Zapp com o número do contato.
  - [ ] Inventário atualizado: FP-006 → parcial, fecha na E169
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit ou apagar VITE_ZAPP_URL na Vercel.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).

### E166 · Trocar o Enviar do WhatsApp no Inbox por 'Abrir no Zapp com este texto'

- **Rastreio:** FP-006 (evidência na matriz)
- **Onda / ordem:** Onda 7 · depois de E018, E165 · paralelizável com E163, E164, E167, E168, E169
- **Objetivo de negócio:** A resposta escrita no Hello finalmente chega ao cliente, pelo canal oficial.
- **Tipo:** código-front · **Risco:** R1 · **Esforço:** M · **Aprovação humana:** não
- **Decisão pendente:** D04 (seção 3); sem resposta, seguir a linha "Sem resposta" da decisão
- **Contexto mínimo (da auditoria):** No Inbox, conversa WhatsApp usa WhatsappComposer (Inbox.tsx:398) e useSendMessage só grava a mensagem com o aviso 'não entregue' (useConversations.ts:189). O botão 'Melhorar com IA' já prepara o texto; falta levar esse texto a quem envia.
- **Escopo, fazer:**
  1. Em conversa WhatsApp e resposta pública, trocar Enviar por 'Abrir no Zapp', usando zapp-link com o rascunho.
  2. Gravar a mensagem com metadata.delivery='aberta_no_zapp' e mostrar esse estado no balão, no lugar de 'não entregue'.
  3. Manter nota interna e 'Melhorar com IA' como estão.
- **Escopo, NÃO fazer:** Não marcar a mensagem como entregue: só o Zapp sabe se foi enviada.
- **Arquivos/objetos esperados:** `src/pages/Inbox.tsx`; `src/components/whatsapp/WhatsappComposer.tsx`; `src/hooks/useConversations.ts`; `src/hooks/__tests__/useConversations.coverage.test.tsx`
- **Checklist de conclusão:**
  - [ ] 🔄 Lacuna reconfirmada na `main` do dia (regra 10)
  - [ ] npx vitest run src/hooks/__tests__/useConversations.coverage.test.tsx → passa com o caso 'aberta_no_zapp'
  - [ ] Teste do composer: clicar em 'Abrir no Zapp' chama window.open 1 vez com o texto do rascunho
  - [ ] PR mergeada na `main` com CI verde
  - [ ] Deploy da Vercel `READY` com o SHA da `main` (id registrado)
  - [ ] Em produção: Em conversa WhatsApp, o botão abre o Zapp com o texto escrito e o balão mostra 'aberta no Zapp'.
  - [ ] Inventário atualizado: FP-006 → parcial, fecha na E169
- **Evidência a anexar no fechamento:** link da PR, saída dos comandos do checklist, id do deploy, resposta real de produção.
- **Rollback:** Reverter o commit; mensagens gravadas continuam legíveis.
- **Se travar:** marcar `⛔ bloqueada: motivo` no CSV e parar (regra 11).
