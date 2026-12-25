# Auditoria técnica do Hello V3: rumo ao 10/10

> **Data:** 25/12/2026. **Código auditado:** `main` em `69a8ab09` (25/12, 03:13 BRT), a mesma versão que está em produção na Vercel.
> **Nota geral ponderada: 5,3 / 10.** A avaliação anterior deste arquivo, de 22/11/2026, dizia 9,1. Ela está preservada no fim, em "Histórico".
> **Método:** leitura do código e análise estática própria, retrato do banco de produção (branch `contexto`, 25/12, 03:30 BRT) e conferência ao vivo, só leitura, de GitHub e Vercel em 25/12, a partir das 04:10 BRT. O comando ou a fonte de cada número está em "Como cada número foi medido".
> **Escopo:** só auditoria e registro. Nada foi corrigido, nenhuma credencial encontrada foi testada e nenhuma falha foi explorada. Este documento não traz valor de segredo nem dado pessoal.
> **Evidência completa por bloco:** [front-end](2026-12-25/A-frontend.md), [edge functions](2026-12-25/B-edge-functions.md), [CI, testes, documentação e infra](2026-12-25/C-ci-testes-docs-infra.md), [banco](2026-12-25/D-banco.md). Lá estão também os trechos de código e SQL propostos para cada ação.

O roteiro pedido cita 22 dimensões, mas descreve 20. Foram auditadas as 20 descritas.

**Por que a nota caiu de 9,1 para 5,3.** O sistema não piorou tanto em um mês. A avaliação de novembro mediu principalmente quantidade (testes, tabelas com RLS, documentos) e deu nota a 11 dimensões. Esta seguiu o caminho de cada função até o fim e encontrou controles que existem na tela e não funcionam. A base continua acima da média para o porte; o que falta é ligar as pontas e fechar as portas antes de a equipe entrar.

## Risco imediato

| # | Risco | Situação da prova | Primeiro passo |
|---|---|---|---|
| 1 | A chave mestra do banco (`service_role`, válida até 2036) e a senha do Postgres estão no histórico público do Git, sem registro de troca. A troca é pedida desde 16/08. | Presença confirmada no histórico. Se ainda funcionam é NÃO VERIFICADO: não foram testadas. | Trocar as duas (dimensão 16, ação SEG-1) |
| 2 | Toda PR que mexe em migration ou em teste SQL executa, no banco de **produção**, testes que apagam e recriam tabelas reais dentro de uma transação. | Confirmado no log de 23/12: três `DROP TABLE` seguidos no teste da etapa 243. | Tirar o passo do workflow (dimensão 5, ação CI-1) |
| 3 | Qualquer conta logada lê gravações, fax e exportações, e o histórico de chamadas de todos. | Confirmado nas policies e na função em produção. Hoje há 0 gravações e 0 chamadas. | Restringir Storage e a função (dimensão 3, AUTZ-1 e AUTZ-2) |
| 4 | O token que publica as edge functions responde 401 desde 20/12. O que foi mergeado depois não foi publicado por essa rota. | Confirmado nos logs de 21/12 e 23/12. | Token novo e republicar (dimensão 5, CI-2) |
| 5 | A porta de entrada do WhatsApp aceita mensagem sem assinatura. | Confirmado no código. Os segredos que ligariam a trava não existiam em 13/12; estado de hoje NÃO VERIFICADO. | Exigir assinatura sempre (dimensão 16, SEG-2) |

---

# 1. Inventário do sistema (Fase 0)

```
INVENTÁRIO DO SISTEMA
├── Repositório: adm01-debug/Hello_V3 (público) · branch principal: main
├── Função: central de voz e atendimento (discador, softphone, inbox, qualidade, análise por IA)
├── Stack
│   ├── Frontend: React 18, TypeScript estrito, Vite 8, Tailwind, shadcn/Radix, React Query, Zod, JsSIP
│   ├── Backend: Supabase Cloud (Auth, RLS, Storage, Realtime, Vault, pg_cron, pg_net) + 100 edge functions Deno
│   ├── Banco: PostgreSQL 17.6, projeto cfmlmcdyjuotqobjapng, 157 MB
│   └── Infra: Vercel (projeto hello-v3), GitHub Actions, bun
├── Integrações: tronco SIP por WebSocket, DeepSeek e OpenRouter (IA), ElevenLabs (voz), WhatsApp (entrada),
│   barramento de eventos do ecossistema (saída para o Champions), Departamento Pessoal (espelho de RH), LDAP, Microsoft Teams
├── Ambientes: 1. Só produção. Preview da Vercel usa o mesmo banco; não há staging
├── Código: 2.284 arquivos versionados
│   ├── src: 782 arquivos de produção (cerca de 113 mil linhas) + 422 arquivos de teste
│   ├── supabase/functions: cerca de 22 mil linhas fora os testes
│   └── supabase/migrations: 382 arquivos SQL (28 mil linhas)
├── Banco: 178 tabelas (145 vazias), 1.942 colunas, 5 views, 152 funções, 133 triggers, 473 policies, 583 índices, 146 FKs, 5 buckets
├── Endpoints e rotas: 100 edge functions (23 públicas no gateway) · cerca de 110 rotas de tela
├── Automações: 33 rotinas no banco (pg_cron) · 9 workflows do GitHub · nenhum workflow n8n no repositório
├── Uso atual: 11 usuários, 5 papéis atribuídos, 1 agente, 1 contato, 0 chamadas registradas
├── Processo: 4.350 commits na main, 778 PRs mergeadas, 237 tags, 0 releases, 2 PRs e 2 issues abertas
└── Último deploy: tela em 25/12/2026 03:13 BRT (Vercel, READY, commit 69a8ab09).
    Edge functions: última publicação concluída em 20/12/2026; as de 20/12 (tarde), 21/12 e 23/12 falharam
```

O número que mais pesa na leitura da nota é o de uso: **a telefonia ainda não registrou nenhuma chamada**. As falhas abaixo existem hoje, mas o dano ainda é pequeno. É a hora mais barata de corrigir.

### O que está bem feito

- RLS ligada em 178 de 178 tabelas, nenhuma policy para visitante anônimo e `search_path` fixo em 152 de 152 funções.
- Papel do usuário protegido contra autopromoção, e o sistema impede ficar sem administrador.
- TypeScript estrito com zero `any` em produção, zero ciclo de import em tempo de execução e 0,91% de duplicação.
- CI com 11 verificações próprias, lint, tipos, 3.240 testes de tela, 860 de edge, E2E com login real e um Postgres descartável que aplica todas as migrations.
- Nenhuma dependência com alerta aberto; actions presas por hash; proteção contra envio de segredo ligada.
- Barramento de eventos com repetição, idempotência e reserva atômica; lock otimista em 8 tabelas.

### Como cada número foi medido

| Número | Fonte |
|---|---|
| Arquivos, linhas, `any`, ciclos, duplicação, complexidade | `git ls-files`, `rg` e análise da árvore sintática com o compilador TypeScript, em `69a8ab09` |
| Tabelas, policies, funções, índices, cron, uso | `docs/contexto/supabase/` na branch `contexto`, 25/12 06:30 UTC. Contagem de linhas é a estimativa do Postgres |
| Testes e cobertura | log do CI de `b24b4b1a` (23/12, verde) e de `69a8ab09` (25/12, vermelho) |
| Proteção da `main`, alertas, segredos (só nomes), execuções | API do GitHub, 25/12 |
| Deploy, domínios, variáveis (só nomes) | API da Vercel, 25/12 |

---

# 2. Análise das 20 dimensões (Fase 1)

Prioridade: **P0** agir já · **P1** próxima quinzena · **P2** próximo mês · **P3** quando houver folga. Caminhos de edge function são relativos a `supabase/functions/`.

## 1. Arquitetura: 6,5/10 (peso 2)

**Justificativa.** Pastas previsíveis, rotas sob demanda, nenhum ciclo em tempo de execução e fronteira de erro por rota. Perde nota porque o acesso a dados não tem camada própria e porque a chamada telefônica tem dois donos de estado, ligados por uma ponte incompleta. Essa ponte é a origem da maioria dos defeitos da dimensão 11.

**Evidências**
- ✅ Tabela única de rotas e papéis, da qual o menu deriva o filtro: `src/routes/protectedRoutes.tsx:109-215`. Erro isolado por rota: `src/App.tsx:94-107`.
- ✅ Integração entre sistemas por eventos com contrato e assinatura, não por acesso direto a banco alheio.
- ❌ A ponte entre o motor SIP e a chamada só propaga mudo, espera e transferência: `src/contexts/SipContext.tsx:21-59`. Atendimento, desligar e fim remoto ficam de fora.
- ❌ 571 consultas ao banco espalhadas, 117 delas direto em componente ou página.
- ⚠️ Dois padrões para dado de servidor: React Query em 114 arquivos e `useState` com `setInterval` em outros (`src/hooks/useDeals.ts`, `src/hooks/useAgentRanking.ts`).
- ⚠️ `useAuth()` instanciado fora do provider em 12 lugares; cada um refaz a leitura de sessão e papéis.
- ⚠️ 53 ADRs, todos "aceitos", dois com o número 012. Nenhum decide quem é dono do estado da chamada, nem registra a saída do Bitrix24.

**Gaps para 10/10:** dono único do estado da chamada; dados por domínio; um só padrão de estado de servidor; pessoas ligadas por id, não por nome; ADRs com ciclo de vida.

**Ações corretivas**
```
[P1] [ARQUITETURA] — ARQ-1 Dar um dono único ao estado da chamada
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: src/contexts/SipContext.tsx, src/components/calls/UnifiedSoftphone.tsx, src/components/calls/ActiveCallBar.tsx
├── Descrição técnica: o provider SIP passa a espelhar atendida, encerrada, desligar e recebida; componentes deixam de alterar o estado (código em A-frontend, ação 11.1)
└── Critério de aceite: nenhum componente fora do provider marca a chamada como ativa; teste cobre atender, desligar e fim remoto em qualquer tela

[P2] [ARQUITETURA] — ARQ-2 Criar a camada de dados por domínio
├── Impacto: Médio
├── Esforço: Alto (incremental, por módulo tocado)
├── Tipo: Código
├── Arquivos afetados: novo src/data/<dominio>.ts; componentes e páginas com supabase.from
├── Descrição técnica: mover consultas para funções por domínio e barrar novas com no-restricted-imports
└── Critério de aceite: 0 consultas em src/components e src/pages (hoje 117)

[P2] [ARQUITETURA] — ARQ-3 Usar só o contexto de autenticação
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: 12 arquivos, entre eles src/pages/CallQueues.tsx:31 e src/hooks/useNotifications.ts:55; src/App.tsx:61
├── Descrição técnica: trocar useAuth() por useAuthContext() e mover o provider de chamada para dentro da rota protegida
└── Critério de aceite: a tela de login não consulta tabelas de discagem; useAuth() só aparece em AuthContext.tsx
```

---

## 2. Autenticação: 4,0/10 (peso 3)

**Justificativa.** O básico funciona: login, renovação de sessão, política de senha e verificação de senha vazada. Mas cinco proteções que a tela mostra não protegem: o segundo fator nunca é pedido, a passkey recusa assinatura real, o link de recuperação de senha não é enviado, "revogar sessão" não derruba ninguém e o bloqueio por tentativas mora no navegador.

**Evidências**
- ✅ Sessão expirada renova sem perder a tela: `src/components/auth/ProtectedRoute.tsx:30-35`. Senha checada contra vazamentos conhecidos.
- ✅ Segredo de rotina interna no Vault, comparado em tempo constante: `_shared/constant-time.ts`.
- ❌ **Segundo fator decorativo.** Nenhuma ocorrência de `aal` em `src`, edges, policies ou funções. `src/pages/Login.tsx:73-115` entra só com a senha, mesmo para quem ativou o fator.
- ❌ Códigos de backup gerados no navegador, gravados em texto puro e sem nenhum lugar que os aceite: `src/pages/TwoFactorAuth.tsx:80-93`.
- ❌ **Passkey não autentica ninguém.** `webauthn-authenticate/verify.ts:116-121` espera a assinatura num formato que o navegador não envia. O teste do repositório gera a assinatura já convertida, por isso passa.
- ❌ **Recuperação de senha sem entrega.** `approve-password-reset/index.ts:107` gera o link e não envia; a tela afirma que o usuário receberá e-mail: `src/pages/PasswordResetApproval.tsx:65`.
- ❌ **Revogar sessão não revoga.** `src/hooks/useSessionManager.ts:147,175` só muda uma coluna que ninguém lê. A chave usada (`:75`) são os 32 primeiros caracteres do token, iguais entre pessoas.
- ❌ Bloqueio por tentativas conferido no navegador (`src/pages/Login.tsx:73-87`); a edge pública que conta falhas aceita registro para qualquer e-mail: `login-attempt/index.ts:49-55`. Bloqueio por país é calculado e descartado: `src/lib/geo.ts:21-34`.
- ⚠️ Cadastro público em `/register` (`src/routes/publicRoutes.tsx:21`) sem aprovação. Se o Auth aceita cadastro hoje é NÃO VERIFICADO.
- ⚠️ Sair do sistema só existe na paleta Ctrl+K, invisível no celular, e não limpa o cache: `src/components/layout/AppLayout.tsx:78`.

**Gaps para 10/10:** segundo fator exigido na tela e no banco; passkey funcional; link entregue; sessão revogada de verdade; bloqueio no servidor; cadastro por convite; saída limpa e visível.

**Ações corretivas**
```
[P0] [AUTENTICAÇÃO] — AUT-1 Fechar o cadastro público
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config + Código
├── Arquivos afetados: Supabase Auth, src/routes/publicRoutes.tsx, src/pages/Register.tsx, src/pages/Login.tsx:187, src/pages/marketing/Landing.tsx:370
├── Descrição técnica: desligar signup no Auth, criar conta só por convite do administrador, retirar a rota e os links
└── Critério de aceite: tentativa de cadastro é recusada pelo Auth; login Google só entra em conta existente

[P1] [AUTENTICAÇÃO] — AUT-2 Exigir o segundo fator de quem é administrador
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código + Migration
├── Arquivos afetados: src/hooks/useAuth.ts, src/components/auth/ProtectedRoute.tsx, _shared/auth.ts, policies de user_roles, role_permissions, voip_trunks e audit_logs
├── Descrição técnica: pedir o fator quando o nível de sessão for menor que o exigido e negar também na RLS e nas edges administrativas. Aplicar a regra no banco só depois de os administradores cadastrarem o fator
└── Critério de aceite: administrador com sessão só de senha não abre rota protegida nem lê dado sensível pela API

[P1] [AUTENTICAÇÃO] — AUT-3 Fazer a passkey aceitar assinatura real
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: webauthn-authenticate/verify.ts, src/lib/webauthn/webauthn-utils.ts:87
├── Descrição técnica: converter a assinatura DER para o formato esperado, retirar RS256 da oferta e a origem de terceiro da lista padrão (index.ts:85)
└── Critério de aceite: teste com assinatura gravada de um aparelho real passa; login por passkey feito num celular

[P1] [AUTENTICAÇÃO] — AUT-4 Entregar o link de recuperação de senha
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: approve-password-reset/index.ts
├── Descrição técnica: trocar generateLink por resetPasswordForEmail e só marcar como aprovado depois do envio
└── Critério de aceite: o e-mail chega; se o envio falhar, o pedido continua pendente e a tela mostra o erro

[P1] [AUTENTICAÇÃO] — AUT-5 Revogar sessão de verdade e limpar a saída
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: src/hooks/useSessionManager.ts, src/components/layout/AppSidebar.tsx, src/App.tsx
├── Descrição técnica: usar signOut com escopo "others", chave pela sessão do token, botão Sair visível no menu e no celular, limpar o cache ao sair
└── Critério de aceite: "encerrar outras sessões" derruba o segundo navegador; trocar de usuário não mostra dado do anterior

[P1] [AUTENTICAÇÃO] — AUT-6 Levar o bloqueio por tentativas para o servidor
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Config + Migration
├── Arquivos afetados: Supabase Auth (gancho de verificação de senha), login-attempt/index.ts, validate-ip, validate-geo
├── Descrição técnica: contar e recusar no próprio Auth; a edge pública deixa de aceitar "falha" e "sucesso". Enquanto país e IP não bloquearem, a tela deve dizer que é só aviso
└── Critério de aceite: a sexta senha errada é recusada também em chamada direta; chamada anônima não altera contador
```

---

## 3. Autorização: 4,5/10 (peso 3)

**Justificativa.** A fundação é rara nesse porte: RLS em tudo, papel vindo do banco e protegido, rotas com papel declarado. O problema são os contornos: Storage aberto a qualquer logado, uma função que devolve as chamadas de todos, 16 edges que ignoram a RLS sem conferir o dono e o nome da pessoa servindo de chave de acesso.

**Evidências**
- ✅ 178/178 tabelas com RLS, 473 policies, 0 para anônimo. Autopromoção barrada por `prevent_role_escalation`; último administrador protegido.
- ✅ Todas as rotas protegidas declaram papel: `src/routes/protectedRoutes.tsx:109-215`.
- ❌ **Storage aberto.** Leitura e gravação em `call-recordings`, `data-lake-exports`, `virtual-fax-docs` e `queue-audio` só conferem o bucket: `supabase/migrations/20261122360000_storage_policies_rename_and_scope.sql:12-20`. O teste atual exige esse comportamento: `supabase/tests/storage_objects_policies_rls_test.sql`.
- ❌ **Histórico de todos.** `get_call_history_with_summaries` roda com privilégio do dono do banco, sem conferir papel; a tela a chama em `src/hooks/useCallHistory.ts:87`.
- ❌ **16 edges com chave de serviço sem checar o dono**, entre elas `generate-meeting-summary/index.ts:153-159`, `score-call/index.ts:39-50`, `transcribe-recording/index.ts:67-69` e `analyze-sentiment/index.ts:79-84`.
- ❌ Nome editável vale como chave de acesso a mensagens (`conversation_messages`, policy "Users can view messages of their conversations").
- ❌ Papel vencido continua valendo em 11 policies: `get_user_role()` cai em `user_profiles.role`, que não vence.
- ❌ **Tela de Permissões não grava.** `src/pages/Permissions.tsx:93,107` separa por hífen um id que contém hífens; ao desmarcar, nada é apagado e aparece "Permissões salvas com sucesso!" (`:136`).
- ❌ Espelho de RH (16 pessoas) legível por qualquer logado: `rh_colaboradores_espelho` com `USING (true)`.
- ❌ 148 gravações sem conferir se alguma linha mudou; a RLS nega em silêncio e a tela confirma. Caso real: `src/hooks/useAgentStatus.ts:87`.
- ⚠️ 46 tabelas legíveis por qualquer conta; 163 com privilégio de escrita concedido ao anônimo, segurado só pela RLS.

**Gaps para 10/10:** nenhum caminho que contorne a RLS; identidade por id; papel com validade única; tela de permissões que grava e vale no servidor; testes "agente A tenta ver o que é do B".

**Ações corretivas**
```
[P0] [AUTORIZAÇÃO] — AUTZ-1 Fechar o Storage por dono e papel
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: nova migration; supabase/tests/storage_objects_policies_rls_test.sql
├── Descrição técnica: trocar as duas policies abertas por regras por bucket (SQL em D-banco, dimensão 3, ação 2) e inverter o teste para exigir a negação
└── Critério de aceite: agente comum não lista exportações nem abre gravação alheia; supervisor continua ouvindo

[P0] [AUTORIZAÇÃO] — AUTZ-2 Fazer as funções de leitura respeitarem a RLS
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: get_call_history_with_summaries, get_agents_with_active_calls, get_agent_performance
├── Descrição técnica: alter function ... security invoker, limite de 200 linhas e guarda de papel nos agregados
└── Critério de aceite: teste com agentes A e B; cada um recebe só as próprias chamadas

[P1] [AUTORIZAÇÃO] — AUTZ-3 Conferir o dono antes de usar a chave de serviço
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: _shared/auth.ts e as 16 edges marcadas como IDOR na tabela de B-edge-functions
├── Descrição técnica: helper que lê o registro com o login do usuário; se a RLS não mostra, responde 404. Regra de CI para edge nova
└── Critério de aceite: um teste por edge com dois agentes; o segundo recebe 404 e nada é gravado

[P1] [AUTORIZAÇÃO] — AUTZ-4 Consertar a tela de Permissões
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: src/pages/Permissions.tsx:93-136
├── Descrição técnica: usar separador que não exista em uuid e conferir a quantidade de linhas afetadas antes de confirmar
└── Critério de aceite: marcar, desmarcar, recarregar e conferir com id real; hoje a página não tem teste

[P1] [AUTORIZAÇÃO] — AUTZ-5 Papel com validade e identidade por id
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: get_user_role(), get_profile_role(), assert_voip_trunk_admin(), is_own_call_session, policy de conversation_messages
├── Descrição técnica: retirar o recurso a user_profiles.role e a comparação por full_name
└── Critério de aceite: papel vencido lê 0 linhas de auditoria; trocar o próprio nome não muda o que se enxerga

[P1] [AUTORIZAÇÃO] — AUTZ-6 Restringir RH, lista de bloqueio e agentes
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: policies de rh_colaboradores_espelho, dnc_list, entity_versions, agents
├── Descrição técnica: leitura só para gestão; para agentes, visão com nome, ramal e status
└── Critério de aceite: conta sem papel de gestão lê 0 linhas de RH

[P1] [AUTORIZAÇÃO] — AUTZ-7 Gravação negada vira erro na tela
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: 148 chamadas de update/delete; scripts/guard-supabase-error.mjs
├── Descrição técnica: utilitário que exige ao menos uma linha de retorno e verificação no CI
└── Critério de aceite: 0 gravações sem conferência fora da lista de exceções
```

---

## 4. Banco de Dados: 7,0/10 (peso 2)

**Justificativa.** Esquema bem formado e fiel ao repositório: chave primária em tudo, relacionamentos com ação definida, dinheiro sem ponto flutuante, datas com fuso. Perde por tamanho desproporcional ao uso, dois registros de migration e uma migration que o código já supõe aplicada e não está.

**Evidências**
- ✅ 178/178 com chave primária; 146 FKs (4 sem ação explícita); 154 CHECK; 0 índice inválido.
- ✅ Nenhum objeto em produção sem origem no repositório; o CI recria o banco do zero.
- ❌ **Migration pendente.** `20261222180000_contato_registrado_no_barramento.sql` não está em produção, mas o código que retirou o Bitrix24 conta com ela (`sync-crm-queue/index.ts:62-75`). Contato novo não é publicado e não deixa rastro. A issue #888 também lista `20261213220000` como pendente.
- ⚠️ Dois registros de migration: o do Supabase parou em 28/11 com 279 versões; 104 arquivos do repositório não estão nele. O registro válido passou a ser `public.schema_migrations`.
- ⚠️ 145 de 178 tabelas vazias; 7 sem nenhum uso no código (`bitrix_departments`, `bitrix_users`, `call_records`, `deal_revenue_snapshots`, `email_tickets`, `entity_versions`, `queue_items`).
- ⚠️ Retenção em triplicata com prazos diferentes (90 e 180 dias) para as mesmas tabelas.
- ⚠️ 17 de 382 migrations explicam como reverter; 12 tabelas e 57 colunas comentadas.
- NÃO AUDITÁVEL: backup, pooler e restrição de rede (API de gestão respondeu 401).

**Gaps para 10/10:** nenhuma migration pendente que o código use; registro único; reversão escrita; catálogo enxuto; restauração de backup ensaiada.

**Ações corretivas**
```
[P1] [BANCO] — BD-1 Aplicar a migration de contato no barramento
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: supabase/migrations/20261222180000_contato_registrado_no_barramento.sql
├── Descrição técnica: aplicar pelo workflow e republicar os contatos criados desde 23/12
└── Critério de aceite: contato de teste gera linha na fila de saída ou registro de falha

[P1] [BANCO] — BD-2 Avisar na hora quando há migration pendente
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: .github/workflows/ci.yml, .github/workflows/migrations.yml
├── Descrição técnica: verificação na main que compara os arquivos com public.schema_migrations; hoje o aviso só sai às segundas
└── Critério de aceite: merge com migration não aplicada deixa a main marcada no mesmo dia

[P2] [BANCO] — BD-3 Uma rotina de retenção, um prazo por tabela
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: cleanup_old_logs(), purgar_logs_por_classe(), rotinas retencao-logs-diaria e retencao_logs_diaria
├── Descrição técnica: manter uma só rotina e guardar os prazos numa tabela
└── Critério de aceite: 1 rotina e 1 prazo por tabela

[P3] [BANCO] — BD-4 Decidir o destino das tabelas mortas e da numeração antiga
├── Impacto: Baixo
├── Esforço: Médio
├── Tipo: Migration + Processo
├── Arquivos afetados: 7 tabelas citadas; banco-virgem.yml (Postgres 15.8, produção é 17.6)
├── Descrição técnica: arquivar tabelas vazias se o dono concordar (regra atual: nada se apaga) e alinhar a versão do Postgres de teste
└── Critério de aceite: teste e produção na mesma versão principal; tabelas sem uso justificadas ou removidas
```

---

## 5. CI/CD: 5,5/10 (peso 1)

**Justificativa.** O pipeline é mais completo que a média, e a `main` é protegida por regra no servidor. A nota cai porque os testes de banco rodam também em produção, a publicação das edges está quebrada desde 20/12, a tela vai ao ar mesmo com CI vermelho e o administrador pode passar por cima da regra.

**Evidências**
- ✅ Lint, tipos, testes, cobertura, E2E, build, limite de tamanho e auditoria de dependências que reprova: `.github/workflows/ci.yml:35-235`. Actions presas por hash.
- ✅ Regra `protecao-main` ativa desde 28/11: exige PR e as verificações principal e de segurança, sem apagar nem reescrever. O `AGENTS.md:95` ainda diz que não existe.
- ❌ **Testes destrutivos em produção.** `.github/workflows/migrations.yml:285-313` usa a conexão de produção em toda PR de banco. O log de 23/12 mostra o teste da etapa 243 derrubando três tabelas reais dentro da transação, e o da 242 inserindo 200 mil linhas.
- ❌ **Edges sem publicar.** `deploy-edge.yml` falhou com "Invalid access token" em 21/12 (troca para o DeepSeek em 21 edges) e em 23/12 (retirada do Bitrix24).
- ❌ Tela publicada com CI vermelho: `69a8ab09` está em produção e o CI desse commit falhou. A Vercel não espera o CI.
- ❌ Das 30 últimas versões da `main`, 19 têm alguma verificação vermelha. Contando só o CI principal, as falhas desde 19/12 são 3.
- ⚠️ `bun.lock` não corresponde ao `package.json` em 5 pacotes (`vite`, `eslint`, `@hookform/resolvers`, `@types/node`, `typescript-eslint`), e a auditoria de segurança lê o lock antigo.
- ⚠️ `deploy-edge.yml:66-74` ignora mudança em `_shared` e em arquivo auxiliar; não espera o CI.
- ⚠️ Administrador do repositório passa por cima da regra sempre; "Banco descartável" não é verificação obrigatória; nenhum ambiente exige aprovação; CodeQL desligado.
- ⚠️ Sem cache, sem formatação verificada, sem aviso de falha, sem reversão automatizada.

**Gaps para 10/10:** nada de teste em produção; publicação confiável, dependente do CI e com aprovação; lock íntegro; aviso de falha; reversão ensaiada.

**Ações corretivas**
```
[P0] [CI/CD] — CI-1 Tirar os testes SQL do banco de produção
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: .github/workflows/migrations.yml:53-59,285-313; supabase/tests/
├── Descrição técnica: remover o passo "Testes de RLS" e o gatilho de PR; a mesma suíte já roda no banco descartável do CI. Em produção, só consulta em modo leitura
└── Critério de aceite: nenhum workflow de PR lê SUPABASE_DB_URL; o insert de 200 mil linhas some das estatísticas

[P0] [CI/CD] — CI-2 Renovar o token e republicar as edges
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: secret SUPABASE_ACCESS_TOKEN; edges alteradas em a3303e7e, 770beee8 e db822651
├── Descrição técnica: token novo criado pelo dono, publicação manual das edges mudadas desde 20/12 e verificação diária que falhe se a API responder 401
└── Critério de aceite: execução verde de "Deploy edge functions" e versão publicada igual à do repositório

[P1] [CI/CD] — CI-3 Lock íntegro
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: bun.lock, .github/workflows/ci.yml:33, vercel.json, .github/dependabot.yml
├── Descrição técnica: regerar o lock, instalar com --frozen-lockfile e apontar o Dependabot para o ecossistema bun
└── Critério de aceite: PR que muda só o package.json falha

[P1] [CI/CD] — CI-4 Publicar só o que passou no CI, com aprovação para produção
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Config
├── Arquivos afetados: deploy-edge.yml, deploy-edge-functions.yml, migrations.yml, projeto na Vercel, regra protecao-main
├── Descrição técnica: publicar após CI verde, incluir dependentes de _shared, usar ambiente com aprovação, tornar o banco descartável obrigatório e limitar o desvio do administrador a emergência
└── Critério de aceite: versão com CI vermelho não chega a produção por nenhum dos dois caminhos

[P2] [CI/CD] — CI-5 Aviso de falha, cache e versões fixas
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: .github/workflows/*.yml
├── Descrição técnica: abrir issue quando a main falhar, cachear dependências e navegador, fixar bun e Supabase CLI, ligar CodeQL e o verificador de verify_jwt
└── Critério de aceite: falha na main gera aviso no mesmo dia; CI abaixo de 5 minutos por job
```

---

## 6. Data Integrity: 5,5/10 (peso 3)

**Justificativa.** Lock otimista, idempotência no barramento e reserva atômica mostram cuidado real. O problema é a verdade do dado: há funções que gravam "concluído" sem fazer o trabalho, valores inventados quando a IA falha e pessoas ligadas a registros pelo nome.

**Evidências**
- ✅ Lock otimista em 8 tabelas; fila de saída única por tipo e chave; webhook de entrada idempotente.
- ❌ **"Concluído" sem efeito:** `database-backup/index.ts:50-77` só conta linhas; `sync-crm-queue/index.ts:62-75` só muda o status; `redact-sensitive-audio/index.ts:104-111` só registra que detectou.
- ❌ **Mudança de permissão não é auditada:** o gatilho grava um tipo que a restrição de `audit_logs` não aceita, e o erro vira aviso.
- ❌ 37 colunas apontam para o agente pelo nome, e `agents.name` não é único. Renomear desliga o histórico.
- ❌ 68 de 136 colunas de domínio sem CHECK, entre elas o status de `deals`.
- ❌ Sem unicidade em telefone, e-mail e id externo de contato, nem em chamada externa; sem garantia de que o fim é depois do início.
- ❌ Exportação incremental pode pular linhas: `data-lake-flush/index.ts:86-96`.
- ⚠️ Resposta ilegível da IA vira "neutro, 5" (`analyze-sentiment/index.ts:74-82`) ou nota 50 (`analyze-call/index.ts:133-138`).
- ⚠️ Sem exclusão lógica; apagar uma chamada leva transcrição, resumo e avaliação junto. Contraria a regra do dono de que nada se apaga.

**Gaps para 10/10:** "concluído" só quando concluiu; chave por id; domínio e tempo garantidos no banco; trilha em negócio, consentimento e configuração; falha de IA separada de resultado.

**Ações corretivas**
```
[P1] [DATA INTEGRITY] — INT-1 Parar de anunciar o que não foi feito
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: database-backup, sync-crm-queue, redact-sensitive-audio, src/components/settings/SystemMaintenancePanel.tsx
├── Descrição técnica: renomear a contagem de tabelas, processar a fila de fato ou aposentá-la, gravar "detectado" em vez de "concluído"
└── Critério de aceite: nenhum texto ou status fala em backup, sincronização ou redação sem o efeito existir

[P1] [DATA INTEGRITY] — INT-2 Ligar registros ao agente por id
├── Impacto: Alto
├── Esforço: Alto (barato agora: 1 agente, 0 chamadas)
├── Tipo: Migration + Código
├── Arquivos afetados: agents e as 37 colunas *_agent_name; src/hooks/useMultiChannelCall.ts:226,283
├── Descrição técnica: índice único no nome já; depois coluna agent_id com FK, preenchimento por gatilho e policies por id
└── Critério de aceite: renomear o agente não muda o que ele enxerga

[P1] [DATA INTEGRITY] — INT-3 Auditar mudança de permissão
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: audit_logs_resource_type_check, audit_role_change()
├── Descrição técnica: aceitar os tipos que os gatilhos gravam e parar de engolir a exceção
└── Critério de aceite: alterar uma permissão aumenta a auditoria em uma linha

[P1] [DATA INTEGRITY] — INT-4 Domínio, tempo e unicidade no banco
├── Impacto: Alto
├── Esforço: Baixo (tabelas vazias, entra sem limpeza)
├── Tipo: Migration
├── Arquivos afetados: deals, crm_sync_queue, scheduled_callbacks, renewals, cadence_enrollments, call_sessions, contacts
├── Descrição técnica: CHECK nos 21 status, fim maior ou igual ao início, índice único por id externo
└── Critério de aceite: valor fora da lista e chamada com fim antes do início são recusados

[P2] [DATA INTEGRITY] — INT-5 Exportação com ponto de corte e falha de IA sem número
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: data-lake-flush, export-data-lake, analyze-sentiment, analyze-call, score-call
├── Descrição técnica: fixar o corte antes de ler, paginar e conferir a contagem; responder erro em vez de gravar valor padrão
└── Critério de aceite: linha criada durante a exportação aparece na seguinte; resposta ilegível não altera o resumo
```

---

## 7. Documentação: 5,0/10 (peso 1)

**Justificativa.** Muito material, parte dele gerada e conferida no CI. Mas a porta de entrada está errada: o README descreve outro produto e a configuração que ensina não sobe o sistema. Os documentos que os agentes leem primeiro têm fatos vencidos.

**Evidências**
- ✅ Catálogo das 100 edges gerado e verificado no CI; retrato do banco atualizado; variáveis explicadas em `.env.example`.
- ❌ `README.md:1,3,47` apresenta "Bitrix Call Connect", integração já removida; `:59` ensina `VITE_SUPABASE_ANON_KEY`, mas o código lê `VITE_SUPABASE_PUBLISHABLE_KEY` (`src/integrations/supabase/client.ts:7`); `:78` declara "maturidade 10/10".
- ❌ `AGENTS.md:55,95,121,123,132` traz estado do CI, proteção da `main`, número de migrations e pasta de testes que não conferem mais.
- ❌ `.github/SECURITY.md:12` manda avisar falhas a um endereço herdado de outro produto; o canal privado do GitHub está desligado.
- ⚠️ Sem contrato das edges (OpenAPI), sem CHANGELOG, sem guia para pessoa nova, regras de negócio manuais só com o modelo vazio.

**Gaps para 10/10:** README verdadeiro; números fora dos textos de regra; contato de segurança real; ADRs com substituição; contrato das edges; regras de negócio escritas.

**Ações corretivas**
```
[P1] [DOCUMENTAÇÃO] — DOC-1 Reescrever o README
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Documentação
├── Arquivos afetados: README.md
├── Descrição técnica: produto, stack e variáveis reais, como rodar, como publicar, ligação para esta auditoria
└── Critério de aceite: máquina limpa sobe o sistema seguindo só o README

[P1] [DOCUMENTAÇÃO] — DOC-2 Tirar fatos medidos do AGENTS.md
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Documentação
├── Arquivos afetados: AGENTS.md, docs/agentes/github-ci.md, docs/agentes/lovable-deploy.md, .hermes.md
├── Descrição técnica: regra fica, número sai e vira ligação para o arquivo gerado
└── Critério de aceite: nenhum número datado em arquivo de regra

[P1] [DOCUMENTAÇÃO] — DOC-3 Canal real para aviso de falha
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Config + Documentação
├── Arquivos afetados: .github/SECURITY.md
├── Descrição técnica: ligar o aviso privado do GitHub e apontar para ele
└── Critério de aceite: aviso de teste chega ao dono

[P2] [DOCUMENTAÇÃO] — DOC-4 ADRs, contratos e regras de negócio
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Documentação
├── Arquivos afetados: docs/adr/, docs/contexto/regras/manual/, docs/edge-functions/
├── Descrição técnica: marcar ADR substituído, registrar a saída do Bitrix24 e a entrada do DeepSeek, gerar contrato pelos esquemas Zod
└── Critério de aceite: ADR vigente identificável; cada edge com corpo e resposta documentados
```

---

## 8. Infraestrutura e DevOps: 4,0/10 (peso 1)

**Justificativa.** Para uma aplicação na Vercel com Supabase gerenciado, pouca infraestrutura em código é aceitável, e TLS, CDN e cabeçalhos estão bem. Faltam os três itens que protegem o negócio: segundo ambiente, backup comprovado e segredos trocados.

**Evidências**
- ✅ Cabeçalhos completos e política de conteúdo bloqueante, conferidos no CI: `vercel.json`, `scripts/ci/check-csp.mjs`.
- ✅ Configuração das edges, rotinas e banco versionada.
- ❌ **Um só ambiente.** Preview e produção usam a mesma configuração do Supabase na Vercel, logo o preview grava em produção. `bun run dev` também (`AGENTS.md:147`). O E2E do CI entra com conta de administrador.
- ❌ **Backup sem prova.** Nenhum procedimento, prazo de perda aceitável, cópia externa ou ensaio no repositório. Se o plano do Supabase faz cópia diária é NÃO VERIFICADO.
- ❌ A política de conteúdo bloqueia o próprio softphone: `src/hooks/useSipCall.ts:177` conecta em `wss://` na porta 8089 e `connect-src` só libera Supabase, fontes e senha vazada.
- ⚠️ Mais de 65 variáveis na Vercel, a maioria sem uso por uma aplicação de tela (senha de banco, chave de serviço, segredo de JWT) e várias expostas também ao preview.
- NÃO AUDITÁVEL: banco acessível pela internet, SSL obrigatório e restrição de rede.

**Gaps para 10/10:** staging; backup externo com restauração ensaiada; só as variáveis necessárias; política compatível com a telefonia; monitor externo.

**Ações corretivas**
```
[P0] [INFRA] — INF-1 Backup externo com restauração ensaiada
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Config + Processo
├── Arquivos afetados: novo workflow de backup, novo docs/runbooks/restauracao.md
├── Descrição técnica: confirmar a cópia do plano, somar pg_dump cifrado fora do Supabase e os buckets, restaurar num banco descartável todo mês
└── Critério de aceite: restauração com contagem de linhas igual e tempo registrado

[P1] [INFRA] — INF-2 Ambiente de teste separado
├── Impacto: Alto
├── Esforço: Médio (tem custo: decisão do dono)
├── Tipo: Config
├── Arquivos afetados: Vercel (escopo Preview), environment e2e do GitHub, .env local
├── Descrição técnica: segundo projeto Supabase para preview, desenvolvimento e E2E
└── Critério de aceite: o projeto de produção só aparece no escopo Production

[P1] [INFRA] — INF-3 Limpar as variáveis da Vercel
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: projeto hello-v3 na Vercel
├── Descrição técnica: manter só as VITE_* usadas; retirar chave de serviço, senha e segredos de banco
└── Critério de aceite: nenhuma credencial de banco no projeto; build e site funcionando

[P1] [INFRA] — INF-4 Liberar o servidor de voz na política de conteúdo
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: vercel.json, scripts/ci/check-csp.mjs
├── Descrição técnica: acrescentar o endereço exato do servidor SIP e exigir a presença no CI; trocar *.supabase.co pelo projeto
└── Critério de aceite: conexão do softphone sem erro de política no console
```

---

## 9. Logging e Monitoring: 6,0/10 (peso 1)

**Justificativa.** Erros têm código de correlação, mensagem genérica e trilha de auditoria. Falta uniformidade, e a rotina agendada parece ter dado certo mesmo quando a função chamada falhou.

**Evidências**
- ✅ 76 de 100 edges com identificador de correlação; nenhum segredo encontrado em log; `src/lib/logger.ts:20-35` mascara dado pessoal.
- ❌ O cron só confirma que enfileirou a chamada. Ninguém confere a resposta, e já houve 404 invisível (`docs/qa/05-PROGRESSO.md:718`).
- ⚠️ Registro de toda requisição em 3 edges; endereço completo com parâmetros vai para o log (`_shared/observability.ts`).
- ⚠️ Telefone recusado em texto claro: `whatsapp-inbound/schema.ts:12`. Telemetria da tela grava o endereço inteiro, que pode trazer nome e telefone: `src/hooks/telemetry/useTelemetry.ts:25`.
- ⚠️ Assinatura inválida gera linha de auditoria sem limite: `webhook-handler/index.ts:23-34`.
- ❌ Sem monitor externo nem alerta que chegue a alguém.

**Gaps para 10/10:** registro em 100%; resultado real do cron; mascaramento; monitor externo; alerta entregue.

**Ações corretivas**
```
[P1] [LOGGING] — LOG-1 Medir a resposta real das rotinas
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Migration
├── Arquivos afetados: check_cron_health(), cron_health_rows, queue_health_rows
├── Descrição técnica: guardar o id de cada chamada e cruzar com net._http_response; incluir entregas mortas do barramento
└── Critério de aceite: rotina que recebe 401 aparece como falha em até uma hora

[P2] [LOGGING] — LOG-2 Registro uniforme e sem dado pessoal
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: todas as edges, _shared/observability.ts, whatsapp-inbound/schema.ts, src/hooks/telemetry/useTelemetry.ts, webhook-handler/index.ts
├── Descrição técnica: aplicar withRequestLog em todas, gravar só o caminho, mascarar telefone e e-mail, limitar auditoria de assinatura inválida
└── Critério de aceite: 100 de 100 edges registram; nenhum telefone em claro no log
```

---

## 10. Observabilidade: 4,5/10 (peso 1)

**Justificativa.** Existe verificação de saúde com meta de disponibilidade e tratamento de falha externa, acima do comum. Mas ninguém a consulta sozinho, os erros não vão para rastreador nenhum e parte dos alertas nunca chega ou mente.

**Evidências**
- ✅ `health-check` com orçamento de erro e metas escritas em `docs/observabilidade/SLI_SLO.md`; prazo, repetição e disjuntor em `_shared/resilience.ts`.
- ❌ Nenhuma das 33 rotinas chama o `health-check`.
- ❌ Sem rastreador de erro: não há SDK do Sentry no código; a única menção é um comentário.
- ❌ Métrica só no console: `_shared/observability.ts` se declara simulada.
- ❌ Aviso de queda de tronco barrado no gateway: `voip-trunks-healthcheck/index.ts:341` chama com credencial que o destino não aceita. Aviso de SLA grava destinatário nulo em coluna obrigatória: `enforce-sla/index.ts:145-146`.
- ⚠️ Hora sem chamada vira nível de serviço zero e dispara alerta crítico: `check-queue-metrics/index.ts:129-132`.
- ❌ Sem rastreamento entre sistemas e sem medição de gasto com IA.

**Gaps para 10/10:** vigia externo; rastreador; métricas em tabela; alertas que chegam e não mentem; custo de IA visível.

**Ações corretivas**
```
[P1] [OBSERVABILIDADE] — OBS-1 Monitor externo com aviso ao dono
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: serviço de monitoramento (o site e a edge health-check)
├── Descrição técnica: consulta a cada 5 minutos com aviso no canal que o dono já lê
└── Critério de aceite: queda simulada avisa em até 10 minutos

[P1] [OBSERVABILIDADE] — OBS-2 Rastreador de erro na tela e nas edges
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: src/main.tsx, src/components/error-boundary/ErrorBoundary.tsx, _shared/errors.ts
├── Descrição técnica: enviar erro com o código de correlação e sem corpo da requisição
└── Critério de aceite: erro forçado aparece com o mesmo código mostrado ao usuário

[P1] [OBSERVABILIDADE] — OBS-3 Consertar os avisos de SLA, tronco e fila
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: enforce-sla, voip-failover-notifier, voip-trunks-healthcheck, check-queue-metrics
├── Descrição técnica: destinatário real, credencial aceita pelo destino e "sem dado" diferente de zero
└── Critério de aceite: cada situação simulada gera um aviso a uma pessoa; hora sem chamada não alerta

[P2] [OBSERVABILIDADE] — OBS-4 Consumo de IA por dia
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Migration + Código
├── Arquivos afetados: _shared/ (cliente de IA), nova tabela de consumo
├── Descrição técnica: gravar edge, modelo, tokens, duração e usuário
└── Critério de aceite: painel com gasto diário
```

---
## 11. Lógica de Negócio: 4,0/10 (peso 1)

**Justificativa.** As regras isoladas são boas: puras, testadas, em linguagem do negócio e recusam na dúvida. O que falta é a ligação. O ciclo da chamada, razão de existir do sistema, não fecha de ponta a ponta, e regras de conformidade consultam o lugar errado.

**Evidências**
- ✅ Horário legal com fuso e feriado no banco; sem configuração, bloqueia. Portão de discagem testado: `src/lib/__tests__/dialing-gate.test.ts`.
- ✅ Reserva atômica no discador; cadência com motivo gravado; dinheiro de oportunidades em centavos.
- ❌ **Chamada de saída atendida vira "perdida".** `src/components/calls/UnifiedSoftphone.tsx:193-196` observa uma cópia antiga do estado; a chamada nunca passa a ativa e é gravada como perdida, com duração zero.
- ❌ **"Encerrar" na barra não desliga a linha.** `src/components/calls/ActiveCallBar.tsx:158,205,212` encerra só na tela; o cliente continua conectado.
- ❌ **Consentimento LGPD na tabela errada.** A checagem lê `consent_history` (`src/hooks/useDNCCompliance.ts:361`), que ninguém preenche; a tela grava em `consent_records`. Com a regra ligada, que é o padrão, ninguém consegue discar.
- ❌ **Lista de não-perturbe não reconhece o mesmo número com e sem 55.** Só existe no navegador: a fila do discador entrega o número sem consultar a lista.
- ❌ **Senha do tronco inacessível.** As edges leem o cofre com a chave de serviço, e a função exige um administrador logado: `sip-config/index.ts:146`, `voip-trunks-manage/index.ts:69`. Pela leitura do código, o softphone por tronco não registra.
- ❌ Venda ganha não vira receita: a tela muda `stage` e nada muda `status`; receita, custo de aquisição e retorno ficam em zero (`src/hooks/useDeals.ts:131`).
- ❌ Um contato concluído encerra a campanha inteira; contato reservado fica preso se a aba fechar.
- ❌ SLA conta como respondida a mensagem que não foi entregue: `src/hooks/useConversations.ts:204-225`.
- ❌ Ligação de emergência (190, 192) é barrada pela checagem de horário: `src/hooks/useMultiChannelCall.ts:173-193`.
- ⚠️ "Hoje" diverge entre tela e banco das 21h à meia-noite; escala mostra o dia trocado (`src/pages/Scheduling.tsx:52,172-177`).

**Gaps para 10/10:** ciclo da chamada fechado e testado; decisão de discar no servidor; estados explícitos para chamada, negócio e campanha; um só "hoje", o de Brasília.

**Ações corretivas**
```
[P0] [LÓGICA] — NEG-1 Fechar o ciclo da chamada
├── Impacto: Alto (condição para ligar a telefonia)
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: src/contexts/SipContext.tsx, UnifiedSoftphone.tsx, ActiveCallBar.tsx, useMultiChannelCall.ts, AppLayout.tsx
├── Descrição técnica: junto da ARQ-1; atender e recusar em qualquer tela; uma chamada por vez até o motor suportar mais; encerrar a sessão certa no banco
└── Critério de aceite: com motor simulado, atender grava ativa, fim remoto grava concluída com duração maior que zero e "Encerrar" derruba a linha em qualquer tela

[P0] [LÓGICA] — NEG-2 Decidir a discagem no banco
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Migration + Código
├── Arquivos afetados: nova função pode_discar, check_dnc, add_to_dnc, claim_next_dialer_contact, src/hooks/useDNCCompliance.ts, src/lib/dialer/dialing-gate.ts
├── Descrição técnica: uma função com lista de bloqueio, horário, consentimento de consent_records e tentativas de todos; número normalizado; emergência liberada antes de tudo (SQL em A-frontend 11.4 e B-edge-functions 11.1)
└── Critério de aceite: cadastrar com 55 bloqueia sem 55; consentimento dado na tela libera; 192 passa a qualquer hora; a fila nunca entrega número bloqueado

[P1] [LÓGICA] — NEG-3 Senha do tronco acessível só à edge
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: voip_trunk_secret_read, voip_trunk_secret_upsert, voip_trunk_secret_delete, assert_voip_trunk_admin
├── Descrição técnica: aceitar a chave de serviço, limitar ao prefixo sip_trunk_, corrigir o tipo do id e tirar a execução do navegador (resolve também a SEG-4)
└── Critério de aceite: agente com tronco recebe a configuração; administrador pedindo outro segredo é recusado

[P1] [LÓGICA] — NEG-4 Negócio ganho vira receita
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: deals, financial_impact_daily, get_agent_financial_leaderboard
├── Descrição técnica: gatilho que deriva o status do estágio e grava a data do ganho; relatórios usam essa data, não a da última edição
└── Critério de aceite: mover para "Ganha" soma na receita do dia e sai da previsão

[P1] [LÓGICA] — NEG-5 Campanha e reserva do discador
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: dialer_queue_espelha_campanha, claim_next_dialer_contact, nova rotina de recuperação
├── Descrição técnica: encerrar só sem pendentes, reservar só de campanha ativa, devolver à fila o que ficou preso
└── Critério de aceite: 3 contatos e 1 concluído mantém a campanha ativa; aba fechada libera o contato

[P1] [LÓGICA] — NEG-6 SLA só com mensagem entregue
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: src/hooks/useConversations.ts:55,204-253
├── Descrição técnica: gravar a primeira resposta só com entrega confirmada e tratar e-mail como canal sem envio até haver provedor
└── Critério de aceite: mensagem não entregue mantém o SLA correndo

[P2] [LÓGICA] — NEG-7 Um só dia, o de Brasília
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código + Migration
├── Arquivos afetados: get_dashboard_stats, get_queue_stats, src/pages/Scheduling.tsx, WeeklyRanking.tsx, useAdherence.ts
├── Descrição técnica: função única de data local no banco e na tela
└── Critério de aceite: às 22h os dois lados mostram o mesmo dia
```

---

## 12. Manutenibilidade: 6,5/10 (peso 1)

**Justificativa.** Quase nada duplicado ou morto, e o débito está comentado com motivo. O custo está no tamanho, concentrado nas telas de telefonia, justamente onde estão os defeitos.

**Evidências**
- ✅ 0,91% de duplicação; 9 módulos órfãos (715 linhas); nenhum `TODO` esquecido em produção relevante.
- ⚠️ 153 arquivos acima de 200 linhas e 14 acima de 400; maiores: `src/components/ui/sidebar.tsx` (640) e o assistente de voz (631).
- ⚠️ 72 de 7.438 funções com complexidade acima de 15; a pior tem 54 (`ActiveCallDisplay`). Nenhuma regra cobra isso.
- ⚠️ 14 comentários justificam consulta repetida por "publicação vazia", mas 33 tabelas já estão publicadas.
- ⚠️ `tsconfig.tsbuildinfo` versionado; ferramentas de build em `dependencies`.

**Gaps para 10/10:** limite cobrado no CI; telas de telefonia divididas; nenhum módulo órfão.

**Ações corretivas**
```
[P2] [MANUTENIBILIDADE] — MAN-1 Travar tamanho e complexidade
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: eslint.config.js, .github/workflows/ci.yml
├── Descrição técnica: regras complexity 15 e max-lines 300 com contagem máxima que só pode cair
└── Critério de aceite: PR que aumenta a contagem falha

[P2] [MANUTENIBILIDADE] — MAN-2 Dividir as telas de telefonia
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: ActiveCallDisplay, ActiveCallBar, VoiceAssistantDialog, UnifiedSoftphone
├── Descrição técnica: separar junto com a ARQ-1, para não mexer duas vezes
└── Critério de aceite: nenhuma função acima de 25

[P3] [MANUTENIBILIDADE] — MAN-3 Limpar órfãos e comentários vencidos
├── Impacto: Baixo
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: 9 módulos listados em A-frontend, tsconfig.tsbuildinfo
├── Descrição técnica: apagar módulos e testes sem uso, corrigir os 14 comentários
└── Critério de aceite: análise de importação aponta 0 módulo sem caminho
```

---

## 13. Operacionalidade: 4,5/10 (peso 1)

**Justificativa.** O código aguenta falha de terceiro. A operação humana não acompanha: reversão não está escrita, o manual de incidente aponta para o fornecedor errado e não há como desligar uma função sem publicar.

**Evidências**
- ✅ Prazo, repetição e disjuntor em 31 arquivos; tronco reserva; função perigosa desligada por padrão.
- ✅ Vercel mantém versões anteriores prontas para promover.
- ❌ `docs/runbooks/incident-response.md:26,46,53,122-124` manda procurar suporte e canal que não existem. Não cobre chave vazada, tronco fora, edge não publicada nem restauração.
- ❌ Nenhuma chave de liga e desliga de função; nenhuma migration com reversão pronta.
- ⚠️ Tela e edges vão no merge, migration vai depois à mão: há um intervalo em que o código roda sem a coluna. Foi o que aconteceu com `20261222180000`.
- ⚠️ `eventos-despachante`: 25 entregas em sequência de até 15 s contra 30 s de espera do cron.

**Gaps para 10/10:** reversão em minutos, ensaiada; manual real; chaves de função; ordem segura de publicação.

**Ações corretivas**
```
[P1] [OPERACIONALIDADE] — OPE-1 Manual de reversão e de incidente
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Documentação
├── Arquivos afetados: novo docs/runbooks/rollback.md, docs/runbooks/incident-response.md
├── Descrição técnica: um roteiro por peça (tela, edge, banco) e os seis cenários que faltam, com contatos reais
└── Critério de aceite: um ensaio registrado por peça, tela em menos de 5 minutos

[P2] [OPERACIONALIDADE] — OPE-2 Chaves de liga e desliga
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Migration + Código
├── Arquivos afetados: nova tabela feature_flags e leitura única na tela
├── Descrição técnica: começar por discador, IA e WhatsApp
└── Critério de aceite: desligar o discador sem publicar nada

[P2] [OPERACIONALIDADE] — OPE-3 Ordem segura de publicação
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Processo + Config
├── Arquivos afetados: docs/agentes/banco.md, scripts/ci/check-migrations.mjs, eventos-despachante
├── Descrição técnica: expandir, publicar e só depois retirar; cabeçalho de reversão obrigatório; entregas em paralelo com prazo total
└── Critério de aceite: migration nova sem reversão escrita é recusada
```

---

## 14. Performance: 6,0/10 (peso 1)

**Justificativa.** Banco com folga para o volume atual e tela com carregamento sob demanda. A carga inicial passa da meta, telas de gestão somam no navegador e as regras de acesso são reavaliadas linha a linha.

**Evidências**
- ✅ Todas as 109 páginas sob demanda; busca com atraso; consulta pausada com a aba oculta; 141 de 146 FKs com índice.
- ❌ **Carga inicial acima de 250 kB.** Só os quatro maiores pacotes iniciais somam cerca de 260 kB comprimidos no CI de 23/12; a soma completa medida em 12/12 era 329 kB. O CI limita cada arquivo, não a soma.
- ❌ Somas no navegador sem teto: `src/hooks/useAgentRanking.ts:175,193`, `src/hooks/useExecutiveDashboard.ts:115-123`. Acima do limite de linhas da API, o número sai errado.
- ❌ 336 de 473 policies chamam função auxiliar por linha; a listagem de auditoria leva em média 1.061 ms com 5,2 mil linhas.
- ❌ Contatos baixados em toda página pela barra de chamada (`src/components/calls/ActiveCallBar.tsx:62`) e qualidade consultada a cada 5 s por todos (`src/hooks/useQualityMetrics.ts:45`).
- ⚠️ Telemetria sem amostragem é a maior tabela do banco (96,8 mil linhas).
- NÃO AUDITÁVEL: LCP e INP reais. O site é bloqueado na rede desta auditoria e a análise da Vercel está desligada.

**Gaps para 10/10:** carga inicial até 250 kB; soma no banco; função avaliada uma vez por consulta; Web Vitals com meta.

**Ações corretivas**
```
[P1] [PERFORMANCE] — PER-1 Avaliar as funções de acesso uma vez por consulta
├── Impacto: Alto
├── Esforço: Médio (mecânico)
├── Tipo: Migration
├── Arquivos afetados: 336 policies (SQL em D-banco, dimensão 14, ação 1)
├── Descrição técnica: envolver as funções em subconsulta, sem mudar a regra
└── Critério de aceite: suíte de RLS verde e listagem de auditoria abaixo de 50 ms

[P1] [PERFORMANCE] — PER-2 Somar no banco, não no navegador
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Migration + Código
├── Arquivos afetados: useAgentRanking.ts, useExecutiveDashboard.ts, useDashboardData.ts, ConversationIntelligenceCard.tsx
├── Descrição técnica: funções agregadas por período
└── Critério de aceite: com 1.500 chamadas de teste o total é 1.500

[P1] [PERFORMANCE] — PER-3 Orçamento da carga inicial inteira
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Config + Código
├── Arquivos afetados: scripts/check-bundle-budget.mjs, ActiveCallBar.tsx
├── Descrição técnica: somar script e pré-carga da página inicial; tirar contatos e transcrição do núcleo
└── Critério de aceite: CI imprime a soma e falha acima de 300 kB, descendo a 250

[P1] [PERFORMANCE] — PER-4 Consultar só o necessário
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: src/components/layout/GlobalServices.tsx, useQualityMetrics.ts, useTelemetry.ts
├── Descrição técnica: monitor de qualidade só para gestão, telemetria uma vez por carga e por amostra
└── Critério de aceite: agente parado faz menos de 5 consultas por minuto
```

---

## 15. Qualidade de Código: 7,0/10 (peso 1)

**Justificativa.** Disciplina acima da média: verificações próprias no CI, nenhum HTML bruto, erros com causa escrita e commits semânticos em 740 de 741. Faltam teto de avisos e formatação garantida.

**Evidências**
- ✅ ESLint com acessibilidade como erro e regras próprias: `eslint.config.js:27-70`.
- ⚠️ `any`, variável sem uso e `console` são só aviso, sem limite de quantidade; 57 supressões; 6 regras do React desligadas com 174 ocorrências declaradas.
- ⚠️ As 100 edges ficam fora do lint.
- ❌ Prettier instalado e nunca executado; sem verificação antes do commit; sem modelo de PR.
- ⚠️ 68 de 444 `catch` vazios, a maioria legítima; gravação no banco dentro de atualizador de estado: `src/hooks/useMultiChannelCall.ts:219-243`.

**Gaps para 10/10:** avisos com teto que só cai; formatação no CI; edges no lint; nenhum efeito em atualizador de estado.

**Ações corretivas**
```
[P2] [QUALIDADE] — QUA-1 Teto de avisos, edges no lint e formatação
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: package.json, eslint.config.js, .prettierrc, .github/workflows/ci.yml
├── Descrição técnica: --max-warnings com a contagem atual, incluir supabase/functions, uma PR só de formatação e prettier --check
└── Critério de aceite: aviso novo ou arquivo fora do formato reprova a PR

[P1] [QUALIDADE] — QUA-2 Tirar gravação de dentro do atualizador de estado
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: src/hooks/useMultiChannelCall.ts:219-243,357-368
├── Descrição técnica: mover a gravação para um efeito, junto da NEG-1
└── Critério de aceite: chamada ativada grava uma única sessão com o modo estrito do React ligado

[P3] [QUALIDADE] — QUA-3 Modelo de PR e donos de arquivo
├── Impacto: Baixo
├── Esforço: Baixo
├── Tipo: Processo
├── Arquivos afetados: .github/PULL_REQUEST_TEMPLATE.md, .github/CODEOWNERS
├── Descrição técnica: causa, prova e reversão no modelo; donos para migrations e workflows
└── Critério de aceite: PR nova abre com o modelo
```

---

## 16. Segurança: 4,0/10 (peso 3)

**Justificativa.** Há cuidado visível: cabeçalhos, origem restrita, proteção contra acesso interno, dependências sem alerta e cofre de segredos. A nota é puxada para baixo por credenciais mestras em histórico público sem troca há quatro meses, webhook sem assinatura obrigatória, senha de telefonia entregue ao navegador e LGPD incompleta para um sistema que grava voz.

**Evidências**
- ✅ Dependabot com 0 alertas; varredura de segredo e bloqueio de envio ligados; `vercel.json` com HSTS e política bloqueante; origem por lista em 99 edges.
- ❌ **Credenciais no histórico público.** Chave de serviço em 7 scripts e senha do Postgres em 8, já removidos da versão atual e citados em `ESTADO_ATUAL.md:53-58`. A varredura do GitHub não acusa. O roteiro de troca em aberto (PR #928) não cobre a senha do Postgres.
- ❌ **WhatsApp sem assinatura:** `whatsapp-inbound/index.ts:8,28,31` só recusa se uma variável estiver ligada. Função pública, com chave de serviço e sem limite de uso.
- ❌ Senha SIP devolvida ao navegador: `sip-config/index.ts:156`; sem tronco atribuído, o caminho antigo atende qualquer logado (`:100-123`), se os segredos `SIP_*` existirem (NÃO VERIFICADO).
- ❌ Função que lê o cofre devolve qualquer segredo pelo nome a um administrador no navegador: `voip_trunk_secret_read`. Alcança credencial de outro sistema.
- ❌ 14 edges de IA e voz sem limite de uso; envio de áudio sem teto: `voice-transcribe/index.ts:45-65`.
- ❌ **LGPD:** nome e telefone enviados à IA (`generate-meeting-summary/index.ts:199`); biometria de voz sem consentimento registrado; nenhuma rotina de apagamento de titular; gravação sem prazo por decisão do dono.
- ⚠️ Limite de tentativas com configuração vazia e bloqueio que dura 60 s anunciando 1 hora.
- ⚠️ `dblink` no schema público sem retirada de permissão nas migrations. Se o anônimo executa é NÃO VERIFICADO; se sim, vira P0.
- ⚠️ Só o bucket `avatars` limita tipo e tamanho. Origens de `localhost` aceitas em produção: `_shared/cors.ts:7-13`.
- ⚠️ O CI guarda por 7 dias, em arquivo público, capturas de 5 telas com login de administrador, entre elas o histórico de chamadas: `tests/e2e/screenshots.spec.ts:65-73`, `.github/workflows/ci.yml:113-120`. Há 42 arquivos, os últimos de 24 e 25/12; não foram abertos. Sem chamadas o risco é baixo; com a operação no ar, mostraria cliente.
- ✅ Nenhum workflow publica cópia do banco.
- ⚠️ Cerca de 830 e-mails distintos em `account_lockouts` para 11 usuários: teste ou tentativa de invasão, origem não apurada.

**Gaps para 10/10:** segredos trocados com rotina; toda entrada externa assinada; credencial de voz temporária; teto de gasto; apagamento de titular; teste de invasão.

**Ações corretivas**
```
[P0] [SEGURANÇA] — SEG-1 Trocar as credenciais expostas
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Config
├── Arquivos afetados: Supabase (chaves e senha do Postgres), secrets do GitHub, variáveis da Vercel, docs/runbooks (PR #928)
├── Descrição técnica: trocar a senha do Postgres e atualizar SUPABASE_DB_URL; seguir o roteiro da PR #928 e desligar as chaves antigas; revisar contas e papéis criados desde 05/08. Reescrever o histórico não substitui a troca
└── Critério de aceite: chamada com a chave antiga e login com a senha antiga são recusados; data registrada

[P0] [SEGURANÇA] — SEG-2 Assinatura obrigatória no WhatsApp
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: whatsapp-inbound/index.ts, whatsapp-inbound/schema.ts
├── Descrição técnica: recusar tudo que não vier com assinatura válida, sem variável que desligue; limite por origem e tamanho. Sem provedor ligado, a função pode sair do ar
└── Critério de aceite: assinatura ausente ou inválida recebe 401, coberto por teste

[P1] [SEGURANÇA] — SEG-3 Conferir e fechar o dblink
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: extensão dblink, enforce_optimistic_lock, dp_ler_colaboradores
├── Descrição técnica: consultar quem executa (consulta em D-banco, dimensão 16) e retirar de público, anônimo e logado
└── Critério de aceite: a consulta devolve falso para todos os papéis da API

[P1] [SEGURANÇA] — SEG-4 Limitar o leitor do cofre
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Migration
├── Arquivos afetados: voip_trunk_secret_read, voip_trunk_secret_delete
├── Descrição técnica: aceitar só nomes de tronco e retirar a execução do navegador; mesma migration da NEG-3
└── Critério de aceite: outro nome é recusado, inclusive para administrador

[P1] [SEGURANÇA] — SEG-5 Limite por usuário e teto de gasto de IA
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Migration + Código
├── Arquivos afetados: rate_limit_settings, check_rate_limit, 14 edges de IA e voz, voice-transcribe
├── Descrição técnica: preencher os limites, contar de forma atômica, bloquear pelo prazo anunciado, teto diário e áudio até 25 MB
└── Critério de aceite: a 11ª tentativa de login no minuto é recusada pelo prazo inteiro; passar do teto de IA devolve aviso

[P1] [SEGURANÇA] — SEG-6 Senha SIP fora do navegador
├── Impacto: Alto
├── Esforço: Alto
├── Tipo: Código + Config da central
├── Arquivos afetados: sip-config/index.ts, central telefônica
├── Descrição técnica: já: remover o caminho antigo; depois: credencial por ramal, curta e trocada
└── Critério de aceite: a senha do tronco nunca aparece na resposta

[P1] [SEGURANÇA] — SEG-7 LGPD: apagar titular, reduzir envio e consentir biometria
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Migration + Código + Processo
├── Arquivos afetados: nova função de anonimização, process_audit_log, generate-meeting-summary, enroll-voice, voice_prints, consent_records
├── Descrição técnica: anonimizar por telefone com registro do pedido, trocar nome e telefone por marcador antes da IA, guardar prova de consentimento mesmo sem o contato. Prazo das gravações é decisão do dono
└── Critério de aceite: após o pedido, nenhum dado do titular é encontrado nas tabelas e arquivos previstos

[P2] [SEGURANÇA] — SEG-8 Capturas públicas, limites de arquivo, origens e erros
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Migration + Código
├── Arquivos afetados: storage.buckets, _shared/cors.ts, score-call, compute-best-time, cleanup-recordings, voip-trunks-manage, ldap-sync, .github/workflows/ci.yml:113-120
├── Descrição técnica: parar de publicar as capturas de tela logada, tipo e tamanho por bucket, localhost fora de produção, erro genérico, LDAP cifrado
└── Critério de aceite: arquivo de tipo errado é recusado pelo servidor; resposta de erro não traz detalhe interno
```

---

## 17. Testes: 6,0/10 (peso 2)

**Justificativa.** Volume e intenção fortes, com teste de banco em papel real e concorrência de verdade. A nota não sobe porque metade das edges não tem teste, parte dos testes passa sem executar e a cobertura é de 61%, com 46% dos caminhos.

**Evidências**
- ✅ 3.240 testes de tela em 422 arquivos, 860 de edge aprovados, 83 arquivos SQL no banco descartável, 32 E2E com login no CI de 23/12.
- ✅ Bloqueio, horário legal e último administrador cobertos; concorrência com 8 conexões simultâneas.
- ⚠️ Cobertura medida em 23/12: 60,8% das instruções, 45,6% dos ramos, 49,4% das funções. Piso exigido: 53, 40 e 43 (`vitest.config.ts:32-37`).
- ❌ 50 de 100 edges sem teste próprio, entre elas `sip-config`, `turn-credentials`, `login-attempt` e `webhook-handler`.
- ❌ **Verde sem rodar:** 21 testes de edge ignorados e outros 27 que retornam antes de testar, por falta de um Supabase local que o CI não sobe. Incluem lista de bloqueio, horário e recuperação de senha.
- ❌ 11 arquivos SQL sem nenhuma condição que reprove; o pior é o da fonte de verdade dos papéis: `supabase/tests/role_source_of_truth_rls_test.sql`.
- ❌ Instáveis: o toque de campainha falhou por tempo em 25/12 (`src/hooks/__tests__/useRingtoneSettings.test.tsx:141`), e o de feriados falha em todo feriado, porque usa a data do dia (`supabase/tests/recurring_holidays_rls_test.sql`).
- ❌ Nenhum E2E completa uma ligação; sem teste de carga. Os testes do CI passam de 5 minutos.

**Gaps para 10/10:** nenhum verde sem executar; edges críticas testadas; 80% no caminho crítico; ligação de ponta a ponta com servidor simulado; zero instável.

**Ações corretivas**
```
[P1] [TESTES] — TES-1 Verde só quando testou
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: 11 arquivos SQL, scripts/ci/run-rls-tests.sh:121, 14 arquivos de teste de edge
├── Descrição técnica: exceção explícita em cada portão, runner que reprova arquivo sem condição, retorno silencioso trocado por ignorado e listado
└── Critério de aceite: divergência semeada deixa o CI vermelho

[P1] [TESTES] — TES-2 Eliminar os testes instáveis
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: useRingtoneSettings.test.tsx, recurring_holidays_rls_test.sql, tests/e2e/performance.spec.ts
├── Descrição técnica: relógio simulado e data fixa
└── Critério de aceite: 20 execuções seguidas verdes, inclusive simulando 25/12

[P1] [TESTES] — TES-3 Testar as edges críticas
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: sip-config, turn-credentials, check-dnc, check-calling-hours, login-attempt, resets de senha, eventos-despachante, webhook-handler
├── Descrição técnica: usar o padrão sem rede que já existe em _shared/__tests__/capture-handler.ts
└── Critério de aceite: caso negado, inválido e válido em cada uma

[P2] [TESTES] — TES-4 Ligação de ponta a ponta e piso por pasta
├── Impacto: Médio
├── Esforço: Alto
├── Tipo: Código + Config
├── Arquivos afetados: tests/e2e/, vitest.config.ts
├── Descrição técnica: servidor SIP simulado; 80% de linhas em src/lib
└── Critério de aceite: E2E disca, atende, encerra e confere o registro no banco
```

---

## 18. Tipagem: 7,0/10 (peso 2)

**Justificativa.** Modo estrito e zero `any` em produção num código desse tamanho é raro. Falta tratar a borda: o que chega do servidor é convertido, nunca conferido.

**Evidências**
- ✅ `strict` e proibição de variável sem uso: `tsconfig.json`. Tipos do banco quase em dia (173 de 178 tabelas).
- ⚠️ 94 conversões forçadas (`as unknown as`) e 37 `as never`, que desligam a checagem de gravação.
- ❌ Quatro supressões escondem um provável defeito: o período escolhido nas telas de voz não chega ao servidor, que usa sempre a semana (`src/hooks/useVoipExecutiveSummary.ts:52` e outras três). Confirmar em execução.
- ❌ Nenhuma resposta de banco, função ou edge validada em tempo de execução; 24 leituras de JSON sem esquema.
- ⚠️ 651 de 1.062 funções exportadas sem tipo de retorno; papel de usuário definido em 4 lugares; 7 `any` nas edges.

**Gaps para 10/10:** resposta validada onde decide acesso ou discagem; zero `as never`; tipos do banco conferidos no CI; tipos compartilhados com as edges.

**Ações corretivas**
```
[P1] [TIPAGEM] — TIP-1 Consertar o período das telas de voz
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: useVoipExecutiveSummary.ts:52, useVoipRecommendations.ts:53, useVoipRecommendationHistory.ts:52, useVoipRecommendationInsights.ts:38
├── Descrição técnica: enviar o período no endereço ou no corpo e retirar a supressão
└── Critério de aceite: trocar o período muda a resposta

[P2] [TIPAGEM] — TIP-2 Validar as respostas que decidem
├── Impacto: Alto
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: perfil e papel, sip-config, get_dashboard_stats, checagem de discagem
├── Descrição técnica: esquema Zod na chegada e mensagem clara quando vier fora do formato
└── Critério de aceite: resposta alterada mostra erro, não tela quebrada

[P2] [TIPAGEM] — TIP-3 Tipos do banco conferidos e sem "as never"
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Config + Código
├── Arquivos afetados: src/integrations/supabase/types.ts, eslint.config.js, .github/workflows/ci.yml
├── Descrição técnica: gerar a partir do banco descartável e reprovar divergência; regra contra as never
└── Critério de aceite: coluna nova sem tipo reprova a PR; 0 ocorrências
```

---

## 19. Validação: 6,0/10 (peso 2)

**Justificativa.** No servidor é a parte mais consistente do sistema: 65 das 72 edges que leem corpo validam com esquema. Na tela é a exceção, e não há esquema compartilhado.

**Evidências**
- ✅ Validação com código de erro padronizado e teste de propriedades: `_shared/__tests__/validate.fuzz.test.ts`.
- ✅ Contato, senha e tronco com esquema e mensagem em português: `src/lib/validation/contact-schema.ts:18-59`.
- ❌ Formulário com esquema em 5 arquivos, de 115 com campo de entrada. Oportunidade com valor vazio vira R$ 0,00 sem aviso (`src/pages/Deals.tsx:77`); escala aceita fim antes do início (`src/pages/Scheduling.tsx:77-80`).
- ❌ Entrada pública sem tamanho máximo: `whatsapp-inbound/schema.ts`. Áudio aceito sem conferir tipo nem tamanho: `voice-transcribe/index.ts:46`.
- ❌ Arquivo conferido só pelo tipo que o navegador informa, nunca pelos primeiros bytes.
- ⚠️ Telefone aceita qualquer coisa com 8 dígitos; DDD não é conferido. CPF, CNPJ e CEP não se aplicam: nenhuma tela coleta.
- ⚠️ Botão de alertas do painel de manutenção sempre falha, porque a tela não manda o corpo que a edge exige: `check-alerts`.

**Gaps para 10/10:** esquema em todo formulário que grava, o mesmo da edge; limites em toda entrada pública; arquivo conferido no servidor; transição de estado validada.

**Ações corretivas**
```
[P1] [VALIDAÇÃO] — VAL-1 Limite em toda entrada pública
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Código
├── Arquivos afetados: whatsapp-inbound/schema.ts, voice-transcribe/index.ts, chat-widget-session, webhook-handler
├── Descrição técnica: corpo até 256 KB antes de ler, texto até 4.096, nome até 120, 10 anexos
└── Critério de aceite: corpo maior recebe 413

[P2] [VALIDAÇÃO] — VAL-2 Esquema em todo formulário que grava
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: Deals.tsx, Scheduling.tsx, campanhas, renovações, retornos, políticas de SLA
├── Descrição técnica: Zod compartilhado com a edge, relação entre horários e telefone com DDD válido
└── Critério de aceite: valor vazio e fim antes do início são recusados no campo

[P2] [VALIDAÇÃO] — VAL-3 Contrato entre tela e servidor
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Código
├── Arquivos afetados: _shared/ (esquemas), check-alerts, chamadas functions.invoke
├── Descrição técnica: tipo da tela sai do esquema da edge
└── Critério de aceite: o caso do check-alerts quebra na compilação
```

---

## 20. Operações (processos): 4,5/10 (peso 1)

**Justificativa.** Para um dono e agentes, o fluxo escrito é bom e seguido: branch, PR, causa e evidência. O que depende do dono, porém, não tem data nem responsável, e o incidente não vira registro.

**Evidências**
- ✅ Fluxo de Git documentado; 740 de 741 commits no padrão; Dependabot semanal.
- ❌ **Quatro meses sem trocar a chave exposta:** pedida em 16/08, 21/11, 05/12 e 24/12.
- ❌ O token de publicação foi dado como resolvido em 11/12, voltou a falhar em 20/12 e ninguém foi avisado.
- ❌ Sem registro de incidente (`docs/incidents/` não existe), sem processo de correção urgente, sem rotina de segurança.
- ⚠️ Pendências espalhadas em arquivos de mais de 600 KB, com só 2 issues abertas.
- ⚠️ Dono e agentes assinam com a mesma identidade no GitHub: a trilha não diz quem fez.
- ⚠️ Sem revisão independente (a regra exige 0 aprovações) e sem comunicação de mudança a quem usa.

**Gaps para 10/10:** rotina mensal com data; registro de incidente; pendências num lugar só; revisão por outro agente; aviso de novidades.

**Ações corretivas**
```
[P1] [OPERAÇÕES] — PRO-1 Rotina mensal de segurança com dono e data
├── Impacto: Alto
├── Esforço: Baixo
├── Tipo: Processo
├── Arquivos afetados: novo workflow que abre a issue do mês
├── Descrição técnica: troca de segredos, ensaio de restauração, alertas, tokens que vencem
└── Critério de aceite: issue de janeiro aberta sozinha e fechada com evidência

[P2] [OPERAÇÕES] — PRO-2 Registro de incidente e correção urgente
├── Impacto: Médio
├── Esforço: Baixo
├── Tipo: Processo + Documentação
├── Arquivos afetados: docs/incidents/, docs/runbooks/hotfix.md
├── Descrição técnica: modelo curto com causa, efeito e prevenção; primeiros registros: chave exposta e token recusado
└── Critério de aceite: dois registros escritos

[P2] [OPERAÇÕES] — PRO-3 Pendências em issues e identidade própria para agentes
├── Impacto: Médio
├── Esforço: Médio
├── Tipo: Processo + Config
├── Arquivos afetados: docs/pendencias, docs/qa, issues do GitHub
├── Descrição técnica: levar os itens vivos para issues com etiqueta e dar usuário de aplicativo aos agentes
└── Critério de aceite: a lista de issues é o único lugar de pendência; commit mostra quem fez
```

---
# 3. Scorecard consolidado (Fase 2)

```
╔══════════════════════════════════╦════════╦═════════════════════════════════════════════╗
║ DIMENSÃO                         ║ NOTA   ║ GAP PRINCIPAL PARA 10/10                    ║
╠══════════════════════════════════╬════════╬═════════════════════════════════════════════╣
║ 1.  Arquitetura                  ║ 6,5/10 ║ Dono único do estado da chamada             ║
║ 2.  Autenticação                 ║ 4,0/10 ║ Segundo fator exigido, bloqueio no servidor ║
║ 3.  Autorização                  ║ 4,5/10 ║ Storage, funções e edges sem conferir dono  ║
║ 4.  Banco de Dados               ║ 7,0/10 ║ Migration pendente; backup não provado      ║
║ 5.  CI/CD                        ║ 5,5/10 ║ Testes em produção; deploy de edge parado   ║
║ 6.  Data Integrity               ║ 5,5/10 ║ "Concluído" falso; agente ligado por nome   ║
║ 7.  Documentação                 ║ 5,0/10 ║ README descreve outro produto               ║
║ 8.  Infraestrutura / DevOps      ║ 4,0/10 ║ Um só ambiente; backup sem ensaio           ║
║ 9.  Logging / Monitoring         ║ 6,0/10 ║ Rotina que falha parece ter dado certo      ║
║ 10. Observabilidade              ║ 4,5/10 ║ Sem rastreador de erro nem vigia externo    ║
║ 11. Lógica de Negócio            ║ 4,0/10 ║ Ciclo da chamada não fecha                  ║
║ 12. Manutenibilidade             ║ 6,5/10 ║ 153 arquivos acima de 200 linhas            ║
║ 13. Operacionalidade             ║ 4,5/10 ║ Reversão e incidente sem manual real        ║
║ 14. Performance                  ║ 6,0/10 ║ Carga inicial acima de 250 kB               ║
║ 15. Qualidade de Código          ║ 7,0/10 ║ Avisos sem teto; formatação não cobrada     ║
║ 16. Segurança                    ║ 4,0/10 ║ Credencial mestra exposta sem troca         ║
║ 17. Testes                       ║ 6,0/10 ║ 50 edges sem teste; verdes que não testam   ║
║ 18. Tipagem / Type Safety        ║ 7,0/10 ║ Resposta do servidor nunca conferida        ║
║ 19. Validação                    ║ 6,0/10 ║ Formulários sem esquema                     ║
║ 20. Operações (Processos)        ║ 4,5/10 ║ Troca de segredo sem dono nem data          ║
╠══════════════════════════════════╬════════╬═════════════════════════════════════════════╣
║ NOTA GERAL PONDERADA             ║ 5,3/10 ║ Ligar as pontas e fechar as portas          ║
╚══════════════════════════════════╩════════╩═════════════════════════════════════════════╝
```

**Conta:** peso 3: 18,0 × 3 = 54,0; peso 2: 32,5 × 2 = 65,0; peso 1: 57,5 × 1 = 57,5. Soma 176,5 ÷ 33 = 5,35.

| Peso | Dimensões |
|---|---|
| ×3 | Segurança, Autenticação, Autorização, Data Integrity |
| ×2 | Banco de Dados, Tipagem, Validação, Testes, Arquitetura |
| ×1 | As outras 11 |

---

# 4. Top 10 ações por retorno (impacto ÷ esforço)

| # | Ação | O que o negócio ganha | Esforço | Quem destrava |
|---|---|---|---|---|
| 1 | SEG-1 Trocar a chave mestra e a senha do Postgres | Quem copiou o histórico público perde o acesso ao banco | Baixo | Dono |
| 2 | CI-1 Tirar os testes SQL da produção | Uma PR deixa de poder apagar dado real | Baixo | Dono aprova (workflow) |
| 3 | CI-2 Token novo e republicar as edges | A IA nova e a retirada do Bitrix24 chegam à produção | Baixo | Dono |
| 4 | AUTZ-1 e AUTZ-2 Fechar Storage e histórico de chamadas | Agente deixa de alcançar gravação e chamada alheia | Baixo | Dono aprova (banco) |
| 5 | AUT-1 Fechar o cadastro público | "Qualquer logado" deixa de poder ser qualquer pessoa | Baixo | Dono |
| 6 | SEG-2 Assinatura obrigatória no WhatsApp | Ninguém cria conversa falsa para ocupar a equipe | Baixo | Nenhuma decisão |
| 7 | NEG-3 e SEG-4 Senha do tronco e leitor do cofre | O softphone consegue registrar e o cofre fica restrito | Baixo | Dono aprova (banco) |
| 8 | BD-1 Aplicar a migration de contato | Contato novo chega ao resto do ecossistema | Baixo | Dono aprova (banco) |
| 9 | NEG-1 e INF-4 Fechar o ciclo da chamada | Chamada atendida conta como atendida, e "Encerrar" desliga | Médio | Nenhuma decisão |
| 10 | INF-1 Backup externo com ensaio | Erro ou ataque deixa de ser perda definitiva | Médio | Dono (custo) |

---

# 5. Roadmap em 3 ondas

### 🔴 Quick Wins: 1 a 3 dias (impacto alto, esforço baixo). De 5,3 para perto de 6,3

- **Com o dono:** SEG-1, CI-2, AUT-1.
- **Banco, uma migration por assunto:** AUTZ-1, AUTZ-2, AUTZ-5, AUTZ-6, NEG-3, NEG-4, NEG-5, SEG-3, SEG-4, INT-3, INT-4, BD-1.
- **Código e configuração:** CI-1, CI-3, SEG-2, AUTZ-4, AUT-3, AUT-4, AUT-5, INT-1, INF-3, INF-4, VAL-1, NEG-6, TES-1, TES-2, OBS-1, OBS-3, BD-2.
- **Texto:** DOC-1, DOC-2, OPE-1, PRO-1.

### 🟠 Sprint 1: 1 a 2 semanas (impacto alto, esforço médio). Até perto de 7,3

- NEG-1 com ARQ-1 e QUA-2, NEG-2, AUT-2, AUT-6, AUTZ-3, AUTZ-7, CI-4, INF-1, INF-2, SEG-5, SEG-7, LOG-1, OBS-2, PER-1, PER-2, TES-3, TIP-2.
- INT-2 (agente por id) entra aqui apesar do esforço alto: com 1 agente e nenhuma chamada, nunca será tão barato.

### 🟡 Sprint 2: 2 a 4 semanas (impacto médio). Até perto de 8,3

- PER-3, PER-4, VAL-2, VAL-3, TIP-1, TIP-3, NEG-7, INT-5, LOG-2, OBS-4, CI-5, DOC-3, DOC-4, OPE-2, OPE-3, SEG-8, BD-3, ARQ-3, MAN-1, MAN-2, QUA-1, PRO-2, PRO-3.

### 🟢 Backlog

- SEG-6 (credencial SIP por ramal, depende da central), ARQ-2, TES-4, BD-4, MAN-3, QUA-3, teste de invasão externo.

As notas previstas são estimativa. Vale a remedição ao fim de cada onda, com este mesmo roteiro.

---

# 6. O que não foi possível auditar

| Item | Por quê | O que falta |
|---|---|---|
| Configuração do Auth (cadastro aberto, política de senha, segundo fator) | API de gestão do Supabase respondeu 401 no retrato; o conector não alcança este projeto | Token novo ou acesso ao projeto |
| Backup, restauração pontual, SSL, restrição de rede, pooler | Mesmo motivo | Idem |
| Versão publicada de cada edge e segredos atuais | Mesmo motivo. A última lista de nomes é de 13/12 | Idem |
| Se a chave e a senha antigas ainda funcionam | Não se testa credencial encontrada | Confirmação do dono após a troca |
| Quem executa o `dblink` | O retrato não traz permissão de função de extensão | Uma consulta só de leitura |
| Cabeçalhos no ar, LCP, INP | O site é bloqueado na rede desta auditoria | Medição externa ou análise da Vercel ligada |
| Sentry | O conector não lista projetos, e o código não usa Sentry | Nada, até a OBS-2 |
| Registro de tronco e chamada real | Sem central acessível; 0 chamadas no banco | Teste assistido com a operadora |

`type-check`, lint, testes e build não foram executados nesta auditoria: os resultados citados são os do CI.

# 7. Decisões que são só do dono

1. Trocar a chave mestra e a senha do Postgres, e em que horário. É o item mais urgente.
2. Criar o token novo de publicação das edges.
3. Repositório público ou privado. Este relatório descreve falhas ainda abertas.
4. Fechar o cadastro público e exigir segundo fator dos administradores.
5. Autorizar as mudanças de banco e de workflow da primeira onda.
6. Custo de ambiente de teste e de backup externo.
7. Prazo de guarda de gravação e apagamento de titular, diante da regra "nada se apaga".
8. Consentimento exigido em toda ligação ou só em campanha.

---

# 8. Nota final: 5,3/10

O Hello V3 é um sistema bem construído que ainda não foi posto à prova. A fundação técnica é melhor que a de muitos produtos em operação: banco com RLS em todas as tabelas, TypeScript estrito, milhares de testes e um CI que recria o banco do zero. Mas a maturidade para operar está abaixo disso. Várias proteções existem na tela e não no servidor, a chamada telefônica não fecha o próprio ciclo, a publicação das funções está parada desde 20/12 e a credencial mais poderosa do banco segue exposta há quatro meses. A boa notícia é o momento e o tipo de trabalho: com 11 usuários e nenhuma chamada registrada, quase tudo do topo da lista é de esforço baixo e não exige migrar dado. A recomendação é não ligar a telefonia para a equipe antes de concluir a primeira onda e a NEG-1.

---
---

# Histórico: avaliações anteriores deste documento

> Preservado como registro. Os números e as notas abaixo valem para a data de cada trecho e não descrevem o estado atual.

## Scorecard — Maturidade Técnica (re-avaliação E2)

**Data:** 2026-11-22
**Escopo:** re-linter + re-scorecard pós-plano (item E2 de `docs/audits/pendencias-2026-07.md`)
**Base medida:** `main` em `24a1f0e` (pós PRs #97, #98, #99) + banco oficial `cfmlmcdyjuotqobjapng`
**Veredito:** **9,1/10** — nota real, com as lacunas estruturais remanescentes nomeadas abaixo.

> O scorecard anterior (`## Scorecard Final`, 2026-04-17) declarava **10/10 em 10 dimensões** e estava
> numericamente obsoleto: falava em 1.527 testes vitest / 29 Deno / 22 Playwright, quando o repo tem
> 3.278 / 223 / 7. Também não citava nenhuma das exposições de banco encontradas nesta rodada. Ele fica
> preservado abaixo como registro histórico, não como avaliação vigente.

### Números medidos (não estimados)

| Métrica | Valor medido | Como foi medido |
| --- | --- | --- |
| Testes vitest | 3.278 em 271 arquivos | `vitest run` |
| Testes Deno (edge functions) | 223 passando, 4 ignorados, 42 arquivos | `deno test -A supabase/functions/` |
| Testes Playwright (e2e) | 7 suítes | `e2e/` |
| Edge functions | 94 | contagem em `supabase/functions/` |
| Migrations | 215 | `supabase/migrations/*.sql` |
| ADRs | 52 (duplicata ADR-012, lacuna 044→046, índice do README completo) | `docs/adr/` |
| Cobertura (Statements/Branches/Functions/Lines) | 79,97% / 70,36% / 80,05% / 81,6% | `vitest run --coverage`, thresholds 75/70/75/75 |
| Páginas | 125 (92 de rota + componentes de página) | `src/pages/` |
| Componentes | 331 | `src/components/` |
| Hooks | 166 | `src/hooks/` |
| Tabelas em `public` | 165 | `information_schema.tables` |
| Tabelas sem RLS | **0** | `pg_class.relrowsecurity = false` |
| Policies | 452 | `pg_policies` |
| Funções em `public` | 236 (75 `SECURITY DEFINER`) | `pg_proc` |
| Índices | 534 | `pg_indexes` |
| Triggers não-internos | 106 | `pg_trigger` |
| Views | 4 | `pg_class.relkind = 'v'` |

### Notas por dimensão

| Dimensão | Nota | Evidência | O que impede o 10 |
| --- | --- | --- | --- |
| Segurança — banco | 9,0 | 0 tabelas sem RLS em 165; 0 policies de escrita com `qual = true`; RPC de SQL arbitrário (`exec_sql`) bloqueada a `anon`; `password_min_length` já em 10 | `auth_leaked_password_protection` (HIBP) desabilitado — **bloqueado por plano**, `HTTP 402 entitlement_required`; `password_required_characters` nulo; 2 extensões em `public` (`pg_trgm`, `vector`) |
| Segurança — superfície de funções | 9,0 | 74 → 21 funções `SECURITY DEFINER` executáveis por `anon` (PR #84); 4 → 0 views legíveis por `anon`; 4 → 0 funções com `search_path` mutável; `entity_versions` fora do role `PUBLIC` | As 21 restantes são intencionais (helpers de RLS + auth pré-login), mas a superfície ainda é grande |
| Segurança — aplicação | 9,0 | 94 edge functions; `rls-audit`, `data-lake-flush`, `database-cleanup` usam `service_role`; `validate-ip` exige `Authorization` | SSRF/inbound hardening implementado no PR #80, ainda **aguardando autorização** (regra 8) |
| Tipagem | 10,0 | `strict` + `noUnusedLocals` + `noUnusedParameters` ligados nos 3 tsconfigs; 234 declaracoes orfas removidas em 123 arquivos (PR #99) | Nada medido |
| Testes | 8,5 | 3.278 vitest + 223 Deno + 7 e2e; cobertura acima dos thresholds em 4 métricas | 7 suítes e2e para 119 páginas é cobertura de jornada, não de sistema; 4 testes Deno ignorados |
| CI/CD | 9,0 | lint + type-check + vitest + build + Deno + security audit + bundle budget | `Supabase Preview` na `main` estava vermelho por ordem migration/índice (PR #82 aberta); histórico de E2E vermelho herdado |
| Observabilidade | 9,0 | Logger central, `x-request-id`, `health-check` com SLO/error budget por componente (PR #83) | Nenhum alerta externo configurado; dependência do dashboard do Supabase |
| Documentação | 9,0 | 52 ADRs com índice completo no README (PR #98); `docs/estado/`, `docs/audit/`, `docs/audits/`; contexto gerado por workflow | ADR-012 duplicada e lacuna 044→046 são histórico, não defeito corrigível sem renumerar referências externas |
| Acessibilidade | 9,5 | `aria-label` nos controles interativos; o `div` clicavel de chamada ativa agora tem `role`/`tabIndex`/`aria-label`/`onKeyDown` (PR #97); 0 `div onClick` sem semantica em 331 componentes | `div onClick` residual em `VirtualTimeline.tsx:233` que so faz `stopPropagation` (nao e controle) |
| Banco — desempenho | 8,5 | 534 índices; índices de `audit_logs` corrigidos (PR #82); **19 chamadas de `auth.uid()`/`auth.jwt()`/`auth.role()` em 12 policies reescritas como InitPlan** — migration dry-run + equivalência A/B aprovadas em produção (PR #96, aguardando aplicação) | 30 grupos `multiple_permissive_policies`, 239 `unused_index` |
| Banco — manutenção | 8,0 | 212 migrations versionadas | 212 migrations sem squash (C3); `pg_partman` 5.3.1 disponível mas não instalado (B1) — sem particionamento de `audit_logs` |

**Média ponderada: 9,1/10.**

### O que mudou nesta rodada

- **Tipagem 9,0 → 10,0** (PR #99): `noUnusedLocals`/`noUnusedParameters` ligados nos três tsconfigs; 123 arquivos limpos, 0 erros de `tsc`, 0 erros de `eslint`, 3.262 testes e build verdes.
- **Acessibilidade 8,0 → 9,5** (PR #97): `div` clicável de `ActiveCallsIndicator` virou controle acessível (`role`, `tabIndex`, `aria-label`, Enter/Espaço).
- **Documentação 8,5 → 9,0** (PR #98): índice de ADRs regenerado — estava listando 7 de 52.
- **Banco — desempenho 8,0 → 8,5** (PR #96, aguardando aplicação): 14 `ALTER POLICY` convertendo `auth.uid()` em InitPlan; dry-run e equivalência A/B provados no banco de produção.
- **Data-lake provado com dados reais**: `data-lake-flush` exportou 51 linhas de `call_sessions` (18.206 bytes) e 50 de `deals` (23.150 bytes) para o bucket privado `data-lake-exports`.
- **E2 concluído**: este documento substitui a avaliação de 2026-04-17.
- **Achado novo e maior que o documentado**: a exposição de funções a `anon` era 74, não 62, e a origem era `PUBLIC`, não o role `anon`. Corrigido no PR #84 com validação por simulação transacional no banco real.
- **Achado novo**: `entity_versions` tinha SELECT **e** INSERT no role `PUBLIC`; o INSERT aceitava `changed_by IS NULL`, então anônimo gravava histórico sem autoria. Também corrigido no PR #84.

### Lacunas estruturais (não são bugs, são decisões pendentes)

1. ~~**`noUnusedLocals`/`noUnusedParameters` desligados**~~ — **resolvido no PR #99**: flags ligadas e as 234 declarações órfãs removidas (0 erros de `tsc`, 3.262 testes passando).
2. **215 migrations sem squash** — o histórico inteiro roda a cada `Supabase Preview`; o custo cresce e a chance de erro de ordem cresce junto (foi exatamente a causa do Preview vermelho).

### Findings aceitos conscientemente

- 3 `WARN` de linter em policies `SELECT` públicas **intencionais** (dados de referência).
- `as any` em interop Radix/Recharts/react-day-picker (ADR-022).
- `crm_field_suggestions` com policies amplas.
- `pg_trgm` e `vector` em `public` — mover quebra `search_path` de funções existentes; custo maior que o risco atual.
- `password_hibp` desabilitado — bloqueio de plano, não de código.

---

### Anexo — scorecard anterior (2026-04-17), preservado como registro histórico

**Data:** 2026-04-17  
**Versão:** Pós-Onda 6  
**Resultado:** **10/10** ✅

| Dimensão | Nota | Evidência |
|---|---|---|
| Segurança (RLS, JWT, secrets) | 10/10 | ADR-017, 9 suites RLS declarativas, todas edge functions com `getUser()` |
| Tipagem TypeScript | 10/10 | strict + noImplicitAny; `as any` apenas em fronteira de APIs externas (Recharts/Radix/Web Audio) |
| Observabilidade | 10/10 | Logger central + tracing `x-request-id` em 100% dos invokes |
| Cobertura de testes | 10/10 | 1.527 vitest + 29 Deno + 22 Playwright; 9 suites RLS declarativas |
| Arquitetura modular | 10/10 | Todos arquivos ≤400 linhas; refactors Settings/HoldAlerts/NotificationCenter/Compliance |
| Documentação ADR | 10/10 | 21 ADRs + memória estruturada (mem://) |
| CI/CD | 10/10 | lint + type-check + vitest + build em todo PR |
| Acessibilidade | 10/10 | WCAG aria-labels, keyboard nav, contraste validado |
| Design System | 10/10 | Tokens semânticos HSL exclusivos; cyberpunk neon consistente |
| Compliance | 10/10 | TCPA/LGPD consent, DNC, calling hours, audit logs |

### Findings residuais aceitos
- 3 WARN linter (RLS true em SELECT públicos intencionais)
- `as any` em interop Web Audio / Recharts / Radix (≤10 ocorrências, isoladas)
- `crm_field_suggestions` policies amplas (mapeado para próxima iteração)

### Re-verificação Onda 7 (2026-04-17)
- Varredura `as any` em `src/components/`: 40 ocorrências em 7 arquivos, **todas interop legítimo** (Radix refs, Recharts formatters, react-day-picker, shadcn cva, Safari webkitAudioContext) — formalmente aceitas no ADR-022.
- Cobertura Deno expandida: +12 testes em `validate-ip` e `health-check` (total: 41 testes em 6 Edge Functions críticas).
- Findings de segurança: inalterados desde Onda 6 (3 WARN aceitos).

### Re-verificação Onda 8 (2026-04-17)
- Cobertura Deno expandida: +18 testes em `check-dnc`, `check-calling-hours`, `check-queue-metrics` (total: **59 testes em 9 Edge Functions** críticas).
- Runbook operacional formalizado em `docs/runbooks/incident-response.md` com 5 cenários P1-P3.
- ADR-023 publicado; sem alteração de código produtivo.
- Findings de segurança: inalterados (3 WARN aceitos).

### Re-verificação Onda 11 (2026-04-17)
- Inteligência preditiva: `useQualityTrendAnalyzer` detecta degradação de MOS via slope (regressão linear) e alerta antes da queda.
- Edge function `voip-sla-report` agrega SLA/p95/MOS por período, com 6 testes Deno (total: **65 testes em 10 Edge Functions**).
- UI executiva: `SlaReportCards` em `/network-diagnostics` com deltas vs período anterior e export CSV.
- Performance: índice `idx_call_quality_metrics_created_mos` adicionado.
- ADR-026 publicado; zero novas dependências; arquivos ≤400 linhas.
- Findings de segurança: inalterados (3 WARN pré-existentes aceitos).

### Re-verificação Onda 12 (2026-04-17)
- Auto-remediação: `useVoipAutoRemediation` sugere reconexão SIP via toast action (throttle 30s, nunca age sem consentimento).
- Persistência: tabela `voip_quality_alerts` com RLS por agente; `useQualityTrendAnalyzer` grava alertas best-effort.
- UI: `QualityAlertsCard` em `/network-diagnostics` com filtro por tipo, badge de não-reconhecidos e ack-all.
- Edge function `voip-quality-alerts-summary` (+4 testes Deno) — total: **69 testes em 11 Edge Functions**.
- ADR-027 publicado; zero novas dependências; arquivos ≤400 linhas.
- Findings de segurança: inalterados (3 WARN pré-existentes aceitos).

### Re-verificação Onda 13 (2026-04-17)
- Inteligência executiva: `QualityHeatmap` (7×24 buckets, MOS por hora/dia) + `AgentQualityRanking` (drill-down 24h ordenável com badge crítico).
- Edge function `voip-quality-heatmap` (4 testes Deno) — total: **73 testes em 12 Edge Functions**.
- Bridge automático via trigger PostgreSQL `bridge_voip_alert_to_notification` espelha alertas `poor`/`offline` em `notifications` (degrading fica só no toast/dashboard) — central única de alertas com realtime herdado.
- Reuso total: zero schema novo, zero dependência nova, zero novas RLS.
- ADR-028 publicado; arquivos ≤400 linhas.
- Findings de segurança: inalterados (3 WARN pré-existentes aceitos).

### Conclusão
Sistema **production-ready** com maturidade técnica máxima certificada.

### Re-verificação Onda 14 (2026-04-17)
- Detecção preditiva: edge function `voip-anomaly-detector` aplica z-score por bucket (dow,hour) com baseline rolling de 7 dias; alerta warning (|z|≥2.5) e critical (|z|≥3.5) para MOS, jitter e volume.
- Forecast operacional: edge function `voip-capacity-forecast` projeta 7 dias à frente via média ponderada por DOW; sinaliza `exceeds_capacity` quando peak previsto > `CONCURRENT_CAP=3`.
- UI executiva: `AnomalyDetectionCard` (refresh 60s) e `CapacityForecastChart` (recharts com linha contínua + tracejada + ReferenceLine) em `/network-diagnostics`.
- Testes: +8 Deno tests — total: **81 testes em 14 Edge Functions**.
- Estatística inspecionável: funções `detectAnomalies`, `buildHistory`, `forecastNextDays` exportadas e cobertas.
- ADR-029 publicado; zero novas dependências; zero novas tabelas; zero migrations; arquivos ≤400 linhas.
- Findings de segurança: inalterados (3 WARN pré-existentes aceitos).

### Re-verificação Onda 15 (2026-04-18)
- Cockpit executivo: edge function `voip-executive-summary` agrega em UMA chamada SLA (current vs previous), MOS, alertas (total + unack), capacidade (peak concurrent vs cap=3) e top 3 piores agentes (24h, mín. 3 chamadas).
- Health Score 0-100 com fórmula auditável: `0.4·SLA + 0.3·MOS_norm + 0.2·Alertas_norm + 0.1·Capacidade_norm` (faixas: ≥80 saudável, 60-79 atenção, <60 crítico).
- UI hero: `VoipHealthScoreCard` no topo de `/network-diagnostics` com score, sparkline, breakdown dos 4 pilares, deltas SLA e badges dos worst agents.
- Exportação executiva: `ExecutiveReportExport` gera CSV `voip-executive-{period}-{YYYYMMDD}.csv` reutilizando `src/lib/export` (BOM UTF-8).
- Testes: +8 Deno tests sobre funções puras (`computeHealthScore`, `normalizeMos`, `normalizeAlerts`, `normalizeCapacity`) — total: **89 testes em 16 Edge Functions**.
- Single-call agregada (`Promise.all` sobre 3 queries) reduz round-trips do dashboard executivo.
- ADR-030 publicado; zero novas dependências; zero schema change; arquivos ≤400 linhas.
- Findings de segurança: inalterados (3 WARN pré-existentes aceitos).

### Re-verificação Onda 16 (2026-04-18)
- Recomendações acionáveis: edge function `voip-recommendations` (`?period=day|week`) agrega métricas + alertas + sessões em single-call e devolve top 5 ações priorizadas (score determinístico 0-100).
- Categorias cobertas: `capacity` (saturação ≥ 80% do cap), `quality` (worst agent MOS < 3.6 ou SLA < 90%), `infra` (jitter > 30ms), `process` (≥ 3 alertas não-reconhecidos).
- Apply 1-clique: `link` (navega + scroll para âncora), `function` (evento global `voip:run-connectivity-test` reutiliza teste STUN existente), `acknowledge`.
- UX: `VoipRecommendationsPanel` cyberpunk neon abaixo do `VoipHealthScoreCard`; "Adiar 24h" persiste em `localStorage` com expiração automática.
- Função pura `buildRecommendations(ctx)` exportada e coberta — +4 Deno tests, total: **93 testes em 17 Edge Functions**.
- ADR-031 publicado; zero schema change; zero novas dependências; arquivos ≤400 linhas.
- Findings de segurança: inalterados (3 WARN pré-existentes aceitos).

### Re-verificação Onda 42 (2026-07-12)
- Auditoria de manutenção: tabela `index_drop_audit` + RPC `log_index_drop_copy` registram todas as cópias de `DROP INDEX CONCURRENTLY` feitas por admins no painel `/admin/database-health`. Card "Histórico de manutenção de índices (últimas 20)" mostra quem, quando e qual índice.
- Reset trimestral: cron `quarterly-reset-index-stats` (1º dia de jan/abr/jul/out às 06:00 UTC) zera `pg_stat_user_indexes` do schema `public` para reavaliar índices ociosos com baseline limpo — evita descarte prematuro de índices que servem relatórios raros.
- Escrita apenas via RPC SECURITY DEFINER (sem policy INSERT); leitura restrita a admins.
- Zero novas dependências; arquivos ≤400 linhas.

### Re-verificação Onda 43 (2026-07-12)
- Detecção de anomalias: trigger `trg_notify_suspicious_index_drop_activity` em `index_drop_audit` dispara notificação crítica (`severity=critical`, `category=security`) para todos os outros admins quando um admin copia >5 comandos `DROP INDEX` em 24h.
- Revisão cruzada: o próprio autor nunca é notificado — apenas os outros admins, forçando peer review em caso de conta comprometida.
- Debounce 24h por admin evita spam durante manutenções legítimas em massa.
- Trigger em bloco `EXCEPTION WHEN OTHERS` garante que falhas de notificação nunca bloqueiem o INSERT principal em `index_drop_audit`.
- Zero novas dependências; zero schema change.

### Re-verificação Onda 44 (2026-07-12)
- Dashboard `/admin/security-alerts` (admin-only, lazy) com timeline dos últimos 30 dias das notificações `category='security'`.
- Agrupamento por dia (ptBR) + ordenação por severidade dentro do dia; cards de resumo (total / não lidos / críticos).
- Ações: marcar individual, marcar todos, seguir `action_url` (deep-link para `/admin/database-health` no caso da Onda 43).
- Realtime via `postgres_changes` filtrado por `category=eq.security` invalida a query automaticamente.
- Zero schema change; reusa RLS existente da tabela `notifications` (user_id = auth.uid()). Link cruzado adicionado no header de `/admin/database-health`.
