# Bloco A — FRONT-END (`src/`) · Hello V3 · main 69a8ab09 · 25/12/2026

> Anexo da [auditoria técnica de 25/12/2026](../scorecard-final.md), que traz as notas e o plano consolidado. Quando houver diferença, vale o documento principal.
> Só leitura. Os trechos de código e SQL são **propostas não executadas**: revisar e testar no banco descartável antes de aplicar. Sem valor de segredo e sem dado pessoal.

**Como foi medido.** Leitura direta + análise estática própria com o AST do TypeScript (sem instalar nada, sem build, sem execução). Os scripts de medição não foram versionados; cobrem importações e ciclos, complexidade, conversões de tipo, `catch`, consultas, consulta repetida, código morto, duplicação, `types.ts` × banco e gravações sem confirmação.
**Limites.** Os trechos de código e SQL são propostas **não executadas**. Não há `node_modules`: type-check, ESLint, Vitest, build e web vitals **não foram rodados aqui** (NÃO VERIFICADO; vale o CI). Contagens de linha do banco vêm de estimativas do retrato (`stats.json`); só trato como certo o que tem `heap_bytes = 0`.

**Números-base:** 1.206 arquivos em `src` (782 de produção, 424 de teste); 113.491 linhas de produção; 7.438 funções; 109 imports de página, todos `lazy`.


---

## 1. Arquitetura

**Justificativa.** A estrutura de pastas é previsível, não há ciclo de import em tempo de execução, as rotas são 100% sob demanda e há fronteiras de erro por rota. Perde nota porque a camada de dados não existe como camada (571 cadeias `supabase.from` espalhadas, 117 delas direto em componente/página), há dois padrões de estado de servidor convivendo, e — o mais caro — a chamada telefônica tem **dois donos de estado** (motor SIP e contexto de chamada) ligados por uma ponte incompleta, origem da maior parte dos defeitos da dimensão 11.

**Evidências**
- ✅ Ciclos: **0** com imports de valor e 0 somando os dinâmicos; 1 ciclo só de tipo (`useCallTransfer` ↔ `useCallTimers` ↔ `useMultiChannelCall`).
- ✅ `src/App.tsx:94-107`: `ErrorBoundary` por rota; `src/routes/protectedRoutes.tsx:109-215`: tabela única de rotas e papéis, da qual o menu lateral deriva o filtro (`:219-221`).
- ✅ Motor SIP único e carregado sob demanda: `src/components/layout/AppLayout.tsx:25-27`, `src/hooks/useSipCall.ts:22-23`.
- ❌ Ponte SIP↔chamada parcial: `src/contexts/SipContext.tsx:21-59` propaga mudo, espera e transferência; **não** propaga atendimento, fim remoto nem desligar.
- ❌ Acesso a dados: `hooks` 447, `components` 64, `pages` 53, `lib` 6, `main.tsx` 1.
- ⚠️ Dois padrões de estado de servidor: React Query (114 arquivos importam) e `useState+useEffect+setInterval` manual (`useDeals.ts`, `useAgentRanking.ts`, `useExecutiveDashboard.ts`, `useQueueMetrics.ts`).
- ⚠️ `useAuth()` (o hook com estado próprio) é instanciado fora do provider em **12 lugares** (ex.: `src/pages/CallQueues.tsx:31`, `src/hooks/useNotifications.ts:55`, `src/hooks/useTodayCallStats.ts:49`): cada um refaz a leitura de sessão/perfil/papéis e abre outro ouvinte, em vez de `useAuthContext()`.
- ⚠️ `CallProvider` e `useDNCCompliance` ficam acima do `ProtectedRoute` (`src/App.tsx:61`): rodam também em `/login` e nas páginas públicas.
- ⚠️ Pessoas são ligadas a dados **por nome em texto** (`agent_name`), não por id: `src/hooks/useMultiChannelCall.ts:226,283`.
- ⚠️ Inversões de camada: `hooks → components` 8 arestas (3 de valor: `useQueueMetrics.ts → DashboardGoalsSettings`, `useAlertsExport.ts` e `useSecurityAlertNotifications.ts → security-alerts/severity`).
- ⚠️ `docs/adr/` tem 52 ADRs, a maioria "onda N"; os de VoIP tratam de monitoramento e cockpit, e pelo título nenhum decide quem é dono do estado da chamada (motor SIP × contexto).

**Checklist**
- ⚠️ Camadas UI/lógica/dados/integração — existem por pasta; dados vaza para UI (117 consultas).
- ⚠️ Padrão arquitetural explícito — hooks por domínio, mas com dois padrões de estado de servidor.
- ✅ Pastas previsíveis · ✅ Dependências circulares · ✅ Boundaries de erro/rota
- ⚠️ Desacoplamento/inversão — `supabase` importado direto; injeção só pontual (`dialing-gate.ts:40-47`, `usePredictiveDialer.ts:215`).
- ❌ Comunicação entre módulos — SIP↔contexto incompleta.
- ⚠️ ADRs — existem, não cobrem o ciclo da chamada · ⚠️ Extensibilidade — canal novo exige `if` em `UnifiedSoftphone.tsx:150-199`.

**Gaps para 10/10:** fonte única do estado da chamada; camada de dados por domínio; um só padrão de estado de servidor; ligação por `agent_id`.

**Ações corretivas**
1. **Fonte única do estado da chamada** · P1 · impacto alto · esforço M · refatoração · `src/contexts/SipContext.tsx`, `UnifiedSoftphone.tsx`, `PhoneDialer.tsx`. Mover para o `SipProvider` todos os espelhamentos (atendida, encerrada, desligar, recebida). Trecho na ação 11.1. *Aceite:* nenhum componente fora do provider chama `updateCallStatus('active')`; teste cobre atender/desligar/fim remoto em qualquer rota.
2. **`useAuth()` só dentro do provider** · P2 · esforço P · trocar os 12 usos por `useAuthContext()` e barrar com `no-restricted-imports`. *Aceite:* `rg "useAuth\(\)" src` só em `AuthContext.tsx`.
3. **Repositório de dados por domínio** · P2 · esforço G, incremental · `src/data/<dominio>.ts`. *Aceite:* `components/` e `pages/` com 0 `supabase.from` (hoje 117).
4. **Mover `CallProvider` para dentro do `ProtectedRoute`** · P2 · esforço P · `src/App.tsx`. *Aceite:* `/login` não consulta `dnc_list`, `compliance_settings`, `calling_hours_config`.

---

## 2. Autenticação (parte cliente)

**Justificativa.** Há cuidado real (sessão expirada sem perder rascunho, saída sincronizada entre abas, senha checada contra vazamentos, passkey com assinatura verificada no servidor). Mas quatro controles que a tela promete **não protegem**: o segundo fator nunca é pedido no login, revogar sessão não derruba ninguém, o bloqueio geográfico não bloqueia e o bloqueio por tentativas vive no navegador.

**Evidências**
- ❌ **2FA decorativo.** `rg "aal|getAuthenticatorAssuranceLevel" src supabase/functions` → 0 ocorrências; `policies.md` e funções do banco → 0 `aal`. `src/pages/Login.tsx:73-115` entra só com senha; `challenge` só aparece no cadastro do fator e na reautenticação (`useMFA.ts:123-137`, `ReauthContext.tsx:270-285`). Quem ativou TOTP continua entrando só com senha.
- ❌ **Códigos de backup sem uso.** Gerados no navegador (`useMFA.ts:161`) e gravados **em texto puro** em `user_mfa_settings.backup_codes` (`TwoFactorAuth.tsx:93`; coluna `text[]`), legíveis por admin (policy "Admins can view all MFA settings"). Nenhum código os aceita (só leitura/exibição em `src`; 0 uso em `supabase/functions`).
- ❌ **Revogar sessão não revoga.** `useSessionManager.ts:143-148` e `:169-181` só gravam `is_active=false` em `active_sessions` e mostram "Sessão revogada" (`:161`) e "Todas as outras sessões foram encerradas" (`:181`); nada no `src`, nas edges ou nas policies lê `is_active` para negar acesso. A sessão do outro dispositivo segue viva.
- ❌ **Identificador de sessão inválido.** `useSessionManager.ts:75` usa os 32 primeiros caracteres do JWT — o cabeçalho do token, igual para as sessões assinadas pela mesma chave — e grava com `onConflict: 'session_token'` numa coluna `UNIQUE`: a segunda pessoa colide com a linha da primeira.
- ❌ **Bloqueio geográfico sem efeito.** A edge responde `403 allowed:false` (`supabase/functions/validate-geo/index.ts:203-211`), mas o único chamador é `src/lib/geo.ts:21-34`, que descarta `allowed` e só devolve IP/país. A tela `GeoBlocking.tsx:44-48` promete restringir o acesso.
- ❌ **Lockout contornável e abusável.** O bloqueio é conferido no cliente antes do `signIn` (`Login.tsx:73-87`); o endpoint do Auth não o conhece. E a edge pública `login-attempt` (`verify_jwt=false`, `config.toml:190-191`) aceita `fail` e `success` para **qualquer e-mail** sem prova de tentativa (`login-attempt/index.ts:49-55`): um anônimo consegue travar a conta de um operador (5 registros; backoff até 30 min em `record_failed_login`) ou zerar o contador. O limite por IP só reduz a escala.
- ⚠️ **Bloqueio por IP só no cliente e com ramo morto.** `Login.tsx:91-108` valida depois que a sessão já existe; Google (`:179`) e passkey (`:185`) não passam por essa validação. Como a edge devolve 403 quando nega (`validate-ip/index.ts:99-103`), `useIPValidation.ts:16-19` cai sempre em `indeterminate:true`, então o ramo "Acesso bloqueado" (`Login.tsx:102-107`) e o aviso `notify-blocked-ip` nunca rodam para IP realmente negado.
- ⚠️ **Autocadastro aberto na interface.** `/register` pública (`publicRoutes.tsx:21`), link em `Login.tsx:187` e "Criar conta e testar" em `marketing/Landing.tsx:370`; Google cria conta sozinho. `handle_new_user` dá perfil `agent`. Se o Auth aceita cadastro em produção é **NÃO VERIFICADO** (retrato sem a config); indício: `docs/agentes/banco.md:404` registra 2 contas não confirmadas criadas por cadastro.
- ⚠️ **Rede lenta desloga.** `useAuthSession.ts:73-75,91-93`: se `getSession()` passar de 4 s, cai no `catch` e `clearSession()` apaga o token local (`:46-62`).
- ⚠️ **Logout difícil e sem limpar cache.** A única ação "Sair do sistema" é a paleta Ctrl+K (`CommandPalette.tsx:124-136`), cujo botão é `hidden md:flex` (`AppLayout.tsx:78`): no celular resta a tela de sessões. `rg "queryClient.clear" src` → 0; com `gcTime` de 30 min (`App.tsx:36-37`) e chaves sem id de usuário, quem entra a seguir no mesmo navegador pode ver dado em cache do anterior — há módulo de *hot desking*.
- ✅/⚠️ **`Math.random` (`ReauthContext.tsx:110`)**: só alcançado sem `crypto.getRandomValues`, inexistente em navegador com WebRTC. Mesmo assim, o "grant" é assinado com chave guardada ao lado dele (`:94-126`) — não é prova para o servidor. Risco baixo; o problema é a reautenticação ser só de interface.
- ⚠️ Reautenticação cobre 3 telas (`TwoFactorAuth.tsx:105`, `SessionManagement.tsx:71,78`, `PasskeyManager.tsx:66,76`); `admin_action`, `export_data` e `delete_account` existem no tipo (`ReauthContext.tsx:16-23`) e não são usados: trocar papel ou exportar dados não pede senha.
- ⚠️ `Register.tsx:51-53` diz "Você já pode fazer login" logo após o cadastro, mesmo havendo confirmação de e-mail.
- ✅ `SessionExpiryContext.tsx` + `ProtectedRoute.tsx:30-35` (renova em silêncio, mantém a tela); `useAuth.ts:43-55` (logout entre abas); `PasswordStrength.tsx:24-40` (vazamento por k-anonimato); `useWebAuthn.ts:167-208`.

**Checklist:** login ✅ · refresh ✅ · sessão expirada ✅ · MFA obrigatório para admin ❌ · MFA exigido de quem ativou ❌ · códigos de backup ❌ · passkey ✅ (sem checagem de IP) · logout ⚠️ · revogação remota ❌ · tempo de inatividade ❌ (não existe) · anti-força-bruta ❌ · autocadastro ⚠️ · política de senha ✅ · reset com aprovação ✅ (servidor fora deste bloco).

**Gaps para 10/10:** AAL2 no cliente **e** na RLS; revogação real; geo/IP/lockout no servidor; cadastro por convite; limpar estado ao sair.

**Ações corretivas**
1. **Exigir o segundo fator** · **P0** · impacto alto · esforço M · segurança · `useAuth.ts`, `ProtectedRoute.tsx`, nova `/mfa`, migration.
```ts
// useAuth.ts, após obter a sessão
const { data: aal } = await supabase.auth.mfa.getAuthenticatorAssuranceLevel();
const mfaPendente = aal?.nextLevel === 'aal2' && aal.currentLevel !== 'aal2';
// ProtectedRoute: if (mfaPendente) return <Navigate to="/mfa" replace />;
```
```sql
-- só no cliente não basta: negar também na RLS das tabelas sensíveis
create policy exige_aal2_admin on public.user_roles as restrictive for all to authenticated
using ( (select auth.jwt()->>'aal') = 'aal2'
        or not public.is_admin_user((select auth.uid())) );
```
   Repetir em `role_permissions`, `voip_trunks`, `audit_logs`. *Aceite:* admin com TOTP e sessão `aal1` não lê `user_roles` alheio pela API nem abre rota protegida. **Aplicar a RLS só depois de os admins terem fator cadastrado**, ou eles ficam trancados fora.
2. **Revogação de verdade** · P1 · esforço P · trocar por `supabase.auth.signOut({ scope: 'others' })`; para uma sessão específica, edge com `service_role`; usar o `session_id` do JWT como chave. *Aceite:* "encerrar outras" derruba o segundo navegador na próxima renovação.
3. **Lockout/geo/IP no servidor** · P1 · esforço M · *Password Verification Attempt Hook* do Supabase Auth, chamando a contagem no próprio Auth; `login-attempt` deixa de aceitar `fail`/`success` do cliente. Enquanto o geo não bloqueia, dizer isso na tela. *Aceite:* 6ª senha errada direto no Auth é recusada; chamada anônima não altera `account_lockouts`.
4. **Fechar autocadastro** · P1 · esforço P · desligar signup no Auth (config) **e** remover `/register` e os links; convite por admin. *Aceite:* signup devolve "Signups not allowed"; login Google só para conta existente.
5. **Logout limpo e visível** · P1 · esforço P · botão no rodapé do menu e no celular; `queryClient.clear()` no `SIGNED_OUT`. *Aceite:* trocar de usuário não mostra dado do anterior.
6. **Corrigir IP negado** · P2 · esforço P · edge devolver 200 com `allowed:false` (ou ler o corpo do 403). *Aceite:* `notify-blocked-ip` dispara para IP fora da lista.
7. **Códigos de backup** · P2 · guardar só hash e implementar a troca no servidor, ou remover a aba. *Aceite:* nenhum código em texto puro.
8. **Timeout de sessão não apaga token** · P2 · `useAuthSession.ts:91-93` mostra "tentar de novo" em vez de `clearSession()`.

---

## 3. Autorização (parte cliente)

**Justificativa.** O controle por papel nas rotas é completo, declarativo e refletido no menu lateral; a RLS é a barreira real e o front não tenta substituí-la. Perde nota pela tela de Permissões, que **não grava e pode dizer que gravou**, pela paleta de comandos sem filtro, pela permissão granular quase sem uso e pelas gravações que a RLS nega em silêncio com a tela confirmando.

**Evidências**
- ✅ Todas as rotas protegidas declaram `roles` (`protectedRoutes.tsx:109-215`), inclusive `*` (`:214`); guarda em `ProtectedRoute.tsx:37-49`.
- ✅ Menu lateral filtra pelo papel da rota (`AppSidebar.tsx:283-290`, `:302-308`).
- ❌ **Tela de Permissões quebrada.** `Permissions.tsx:93,100` monta a chave como `` `${role}-${permissionId}` `` e `:107` faz `key.split('-')` — mas `permissions.id` é `uuid` (`tables/public/permissions.md:19`), com hífens. Marcar: envia só o primeiro bloco do uuid → erro. Desmarcar: não acha a linha, não apaga nada e mostra **"Permissões salvas com sucesso!"** (`Permissions.tsx:136`). Não há teste dessa página em `src/pages/__tests__`.
- ❌ Permissão granular quase decorativa: `PermissionGate` em 2 telas (`ExtensionsAdmin.tsx:104`, `CoachingAssignmentsPanel.tsx:38`); `has_permission()` em **0** policies e 0 edges.
- ⚠️ Paleta Ctrl+K lista todas as rotas a qualquer papel (`CommandPalette.tsx:19,151-152`, sem `routeRoles`); navegação móvel mostra "Config" a todos, rota só de admin (`MobileBottomNav.tsx:11` × `protectedRoutes.tsx:133`). A rota barra; é falha de produto.
- ❌ **148 `update`/`delete` sem `.select()`** contra 15 com. No PostgREST, RLS que nega devolve 0 linhas e `error: null`. Caso real: `useAgentStatus.ts:87` — `agents` só tem policy de escrita para admin/supervisor (`policies.md:42-44`), então o agente que muda para "Disponível/Ocupado" não grava nada e a função devolve `true`.
- ⚠️ Papel vencido: `useAuthProfile.ts:20-31,47` cai em `user_profiles.role` quando nenhum papel está ativo. O banco faz igual em `get_user_role()`, usada em 11 policies (`audit_logs`, `ip_whitelist`, `security_alerts`, `user_ip_restrictions`…): admin com `expires_at` vencido segue admin nelas, pois o gatilho de sincronia só roda em escrita. Atenuante: a tela de papéis não oferece `expires_at` (`useRoles.ts:65-70`).
- ⚠️ `viewer` alcança `/` = discador (`protectedRoutes.tsx:111`).
- ⚠️ `/settings` é só admin (`:133`) e abriga preferências pessoais (notificações, eco, microfone — `Settings.tsx:56-68,105,347-363`): o agente não consegue ajustar o próprio áudio ali.
- ⚠️ Conta recém-criada sem agente lê 44 tabelas com policy de leitura "qualquer autenticado", incluindo `rh_colaboradores_espelho` (nome, cargo, e-mail, matrícula, admissão/desligamento), `dnc_list` e `agents`. Combina mal com autocadastro.
- ❌ `sip-config` (chamada por `useSipCall.ts:144`) não confere papel nem vínculo: sem tronco atribuído, devolve a credencial SIP "legada" a **qualquer autenticado** (`supabase/functions/sip-config/index.ts:100-123`). Depende de os secrets `SIP_*` existirem em produção — **NÃO VERIFICADO**.

**Checklist:** rotas por papel ✅ · menu lateral ✅ · outros menus ❌ · papel vem de `user_roles` ✅ (com ressalva) · permissão granular ❌ · administração de permissões ❌ · negação visível ⚠️ (rota sim, gravação não) · servidor como barreira ✅ em geral.

**Gaps para 10/10:** tela de Permissões que grava; `sip-config` com checagem de vínculo; gravação negada pela RLS vira erro visível; permissão granular valendo no servidor ou removida; paleta e barra móvel filtradas.

**Ações corretivas**
1. **Consertar Permissões** · P1 · esforço P · bug · `src/pages/Permissions.tsx`.
```ts
const SEP = '|';
const chave = (role: string, id: string) => `${role}${SEP}${id}`;
const [role, permissionId] = key.split(SEP);
// delete: .select('id') e comparar data.length === toRemove.length antes do toast
```
   *Aceite:* teste com uuid real marca, desmarca, recarrega e confere.
2. **Fechar o `sip-config`** · **P0** se os `SIP_*` existirem · esforço P · exigir `agent_id` com tronco ativo; remover o caminho legado ou restringir a admin. *Aceite:* conta sem agente recebe 403.
3. **Gravação que a RLS nega vira erro** · P1 · esforço M · util `exigirLinha()` + guard no CI (já existe `scripts/guard-supabase-error.mjs` como base).
```ts
export async function exigirLinha<T>(q: PromiseLike<{ data: T[] | null; error: unknown }>) {
  const { data, error } = await q;
  if (error) throw error;
  if (!data?.length) throw new Error('Sem permissão ou registro inexistente');
  return data;
}
```
   *Aceite:* 0 `update/delete` sem `.select()`, com lista de exceções comentada.
4. **Agente altera o próprio status** · P1 · RPC `set_meu_status(p_status)` `SECURITY DEFINER` limitada a `get_user_agent_id()`. *Aceite:* agente muda e a linha muda.
5. **Filtrar paleta e barra móvel por `routeRoles`** · P2 · esforço P.
6. **Papel vencido não cai no perfil** · P2 · em `useAuthProfile.ts` e `get_user_role()`, só usar o perfil se não existir **nenhuma** linha em `user_roles`; senão `viewer`.
7. **Restringir leitura de RH/DNC** · P2 · trocar `true`/"autenticado" por "tem agente ativo ou é gestor".

---

## 11. Lógica de Negócio

**Justificativa.** As regras isoladas são boas: puras, testadas, em linguagem do negócio, *fail-closed*. O problema é a ligação. O ciclo da chamada — razão de existir do sistema — não fecha: a chamada de saída nunca é marcada como atendida, desligar pela barra não desliga o áudio, e a exigência de consentimento consulta uma tabela que ninguém preenche, o que impede discar. Oportunidade ganha nunca vira receita.

**Evidências — ciclo da chamada**
- ❌ **Saída nunca vira "ativa".** `UnifiedSoftphone.tsx:193-196` lê `sipCall.status` dentro de um `setInterval`, mas `sipCall` é a fotografia do render em que a discagem começou (objeto novo a cada render, `useSipCall.ts:474-486`). No 1º tique o valor ainda é o de antes de discar (`registered`) e `UnifiedSoftphone.tsx:195` limpa o intervalo. `PhoneDialer.tsx:178-183` e `usePredictiveDialer.ts:207-213` param em `ringing`. Nenhum outro ponto marca SIP de saída como `active` (lista completa: `rg "updateCallStatus\(" src`). Consequências: sem `call_sessions` ao atender (`useMultiChannelCall.ts:218-243`), cronômetro parado em 0, sem espera, transcrição, assistente ou resumo; ao encerrar, a chamada **atendida é gravada como `missed`** com duração 0 (`useMultiChannelCall.ts:269-291`).
- ❌ **"Encerrar" da barra não desliga.** `ActiveCallBar.tsx:114-212` chama só o `endCall` do contexto; quem encerra o SIP é o `endCall` de `useSipCall.ts:410-418`, usado apenas em `UnifiedSoftphone.tsx:205`, `PhoneDialer.tsx:213,260` e `usePredictiveDialer.ts:289`. Fora dessas telas a barra some e o cliente continua na linha. Igual em `ActiveCallsIndicator` (`onEndCall={endCall}`, `UnifiedSoftphone.tsx:316`).
- ❌ **Cliente desliga e o painel não percebe.** `useSipCall.ts:327-330` e `:372-386` limpam o estado do motor; nada chama `endCall` do contexto. Em chamada recebida, a duração segue contando até alguém clicar.
- ❌ **Chamada recebida só é atendível em `/`.** `sip.incomingCall` é lido só em `PhoneDialer.tsx:73`; o registro SIP só acontece em `/calls` (`UnifiedSoftphone.tsx:88-99`) ou ao discar. Em `/contacts` aparece um aviso sem botão; quem fica em `/` sem passar por `/calls` nem registra.
- ❌ **Várias chamadas ao mesmo tempo quebram.** Sem agente vinculado o limite é 3 (`useMultiChannelCall.ts:72,86`), mas o motor tem uma sessão só: `useSipCall.ts:313` sobrescreve `sessionRef` e a primeira ligação fica sem controle. No banco, `closeCallSessionInDb` (`useMultiChannelCall.ts:256-268`) encerra `currentSession` (a última), não `ended.dbSessionId`: encerrar a chamada A fecha a B.
- ⚠️ **Conferência é só estado de tela** (`useMultiChannelCall.ts:394-402`): nada chega ao PABX nem mistura áudio.
- ❌ **Gravação manual não registra.** `UnifiedSoftphone.tsx:234,245` envia `currentCall.id` (`call-<epoch>-…`) para `call_recordings.call_session_id`, que é `uuid`: o insert falha, a tela avisa erro e o arquivo fica órfão no storage (`useCallRecording.ts:97-113`). `UnifiedSoftphone.tsx:182` injeta o mesmo id sintético como se fosse o do banco.
- ⚠️ `agent_name` gravado = `user_profiles.full_name` (`useMultiChannelCall.ts:226,283`); a RLS compara com `agents.name` (`is_active_agent`, `get_user_agent_name`). Nomes diferentes → INSERT negado para o agente.
- ❌ **CSP bloqueia o softphone.** `useSipCall.ts:177` abre `wss://<servidor>:8089/ws`; o `connect-src` bloqueante de `vercel.json` só libera `'self'`, `*.supabase.co`, fontes e pwnedpasswords. Vale para o que a Vercel serve: `docs/agentes/lovable-deploy.md:81-97` registra `hello-v3.vercel.app` no ar com a `main` em 11/12 (relato do repo; não acessei o site). `scripts/ci/check-csp.mjs` não confere `connect-src`. O próprio `docs/agentes/telefonia-voip.md:223-226` registra que a porta 8089 do provedor também não responde.

**Evidências — conformidade (DNC, horário, LGPD)**
- ✅ Regras no banco com fuso e feriado (`check_calling_hours`) e checagem *fail-closed* (`dialing-gate.ts:53-81`, `useDNCCompliance.ts:298-411`), testadas.
- ❌ **Ninguém consegue ligar com a regra LGPD ligada (o padrão).** `preDialCheck` exige registro vigente em `consent_history` (`useDNCCompliance.ts:339,361`), mas: (a) a tela e a edge gravam em **`consent_records`** (`useConsent.ts:56`; `record-consent/index.ts:80`); (b) nenhuma migration, função ou tela insere em `consent_history`, cujo `heap_bytes` é **0** em produção; (c) a leitura é só de supervisor/admin (`policies.md:161`), então para o agente a consulta volta vazia sem erro. Resultado: "Sem consentimento LGPD registrado" para todo número. O valor atual da chave em produção é NÃO VERIFICADO; padrão no código e no seed (`20261122310000_seed_compliance_baseline.sql:10`) é `true`.
- ❌ **DNC falha por formato.** `check_dnc` compara dígitos exatos com `phone_normalized` e `add_to_dnc` só remove máscara: cadastrar com 55 e discar sem (ou o inverso) **não bloqueia**. O front já tem a forma canônica (`phone-normalization.ts:23`; equivalente em `dnc/reconcile.ts:19-23`), mas não na checagem.
- ❌ **Emergência barrada.** `dialing-gate.ts:24,55` libera 190/191/192/193, mas `initiateCall` roda antes o `preDialCheck`, sem essa exceção (`useMultiChannelCall.ts:173-193`): 192 num domingo é recusado.
- ⚠️ **Só no navegador.** O servidor não recusa a chamada; a senha do tronco chega ao cliente (`sip-config/index.ts:156`). A garantia real precisa estar no PABX.
- ⚠️ Limite de tentativas incompleto: a RLS mostra ao agente só as próprias chamadas (`policies.md:121`), então tentativas de colegas não contam; o `ilike '%dígitos%'` (`useDNCCompliance.ts:346-355`) não encontra número gravado com máscara, ao contrário do comentário.
- ⚠️ "Dia de Brasília" (`useDNCCompliance.ts:17-22`) usa o fuso do computador.
- ⚠️ Mesma checagem até 3 vezes por discagem (`PhoneDialer.tsx:164`, `useMultiChannelCall.ts:178`, `useSipCall.ts:282`); `dialSip` ignora o `skipComplianceCheck` recebido (`usePredictiveDialer.ts:205,257`).
- ⚠️ Configurações lidas em `/login` voltam vazias (RLS) e ficam 5 min em cache (`App.tsx:36`): logo após entrar valem os padrões do código, não os do admin. `updateSetting` (`useDNCCompliance.ts:235-248`) é `update` sem conferir linhas: sem a linha, diz "salva" e não salva.

**Evidências — vendas, metas, SLA, dinheiro, datas**
- ❌ **Venda ganha não vira receita.** A tela só muda `stage` (`useDeals.ts:131`, `Deals.tsx:79,149`); `status` nasce `open` e nada o muda (sem gatilho em `triggers.md:53-54`; `rg "'won'"` em `src`/edges só acha renovações). `financial_impact_daily` soma `status='won'` → receita, CAC e ROI sempre 0; `forecast-deals/index.ts:43` e `snapshot_deals_daily` seguem contando ganhas e perdidas como pipeline aberto.
- ❌ **SLA "cumprido" sem o cliente receber.** `useConversations.ts:222-225` grava `first_response_at` mesmo quando a mensagem foi marcada `nao_entregue` (`:204-205`); o aviso ainda diz "O histórico e o SLA ficam corretos" (`:253`).
- ⚠️ E-mail aparece como enviado: `CANAIS_SEM_PROVEDOR_DE_ENVIO` só tem WhatsApp, SMS e voz (`:55`); não achei edge que envie e-mail a partir de `conversation_messages`, mas a tela diz "Mensagem enviada".
- ⚠️ Totais de oportunidade usam só a página carregada (`Deals.tsx:49-56`) — a tela avisa (`:175`); a releitura de 30 s volta à página 1 e desfaz o "carregar mais" (`useDeals.ts:74-82,97`).
- ⚠️ "Hoje" diverge: `get_dashboard_stats`/`get_queue_stats` usam `CURRENT_DATE` do banco (sem fuso declarado; padrão Supabase é UTC), o front usa a meia-noite local (`useTodayCallStats.ts:88-95`). Das 21h à 0h de Brasília os dois discordam.
- ⚠️ Escala com dia trocado: `Scheduling.tsx:52,172-177` cria a data em UTC, exibe dia/semana locais e filtra pelo ISO; em Brasília, o turno do dia 20 aparece na coluna "Sáb 19" (reproduzido em Node com `TZ=America/Sao_Paulo`). `:42` vira amanhã após as 21h.
- ⚠️ "Meta atingida" grava notificação nova a cada visita ao ranking (`useAgentRanking.ts:95-145`; o controle vive em estado local).
- ✅ Dinheiro em centavos inteiros em oportunidades (`value_cents bigint`; arredonda em `Deals.tsx:77`). ⚠️ Contas e renovações usam `numeric(12,2)` somado como `number` (`Accounts.tsx:42`, `Renewals.tsx:38,83-85`): duas convenções.
- ✅ Máquinas de estado explícitas em conversas (`conversations/transitions.ts:24-30,44-64`) e avaliações (`scorecardTransitions.ts`); divisão por zero e amostra vazia tratadas (`metrics/queue.ts:46-79`). ❌ Chamada e oportunidade não têm: qualquer estágio vai para qualquer outro.

**Checklist:** regras isoladas/testadas ✅ · bordas (zero, negativo, divisão) ✅ · configuráveis ⚠️ (configura, mas não garante que gravou) · linguagem do negócio ✅ · máquinas de estado ⚠️ · datas/fuso/feriado ⚠️ (banco ✅, front ❌) · dinheiro sem float ⚠️ · fonte única no backend ⚠️ (fórmula de fila duplicada; DNC no cliente) · aprovações ⚠️ (reset de senha tem; venda ganha não).

**Gaps para 10/10:** ciclo da chamada fechado de ponta a ponta com teste; decisão de discar no servidor (DNC, horário, consentimento, tentativas); `stage` e `status` de oportunidade coerentes; SLA só com entrega; um único "hoje" (Brasília).

**Ações corretivas**
1. **Espelhar o ciclo SIP num lugar só** · **P0** (bloqueia virar telefonia oficial) · impacto alto · esforço M · bug · `SipContext.tsx`; remover o `setInterval` de `UnifiedSoftphone.tsx:193-197`.
```tsx
const anterior = useRef(sip.status);
useEffect(() => {
  const antes = anterior.current; anterior.current = sip.status;
  if (!isSip || !callId) return;
  if (sip.status === 'active' && antes !== 'active') updateCallStatus('active', callId);
  const caiu = ['registered', 'disconnected', 'error'].includes(sip.status);
  if (caiu && ['calling', 'ringing', 'active'].includes(antes)) endCall(callId);
}, [sip.status, isSip, callId, updateCallStatus, endCall]);

// "Encerrar" em qualquer tela remove a chamada do contexto: derrubar o SIP junto
const viva = useRef<string | null>(null);
useEffect(() => {
  const id = isSip ? callId : null;
  if (viva.current && viva.current !== id) sip.endCall();
  viva.current = id;
}, [isSip, callId, sip.endCall]);
```
   Atender/recusar passa a componente global no `AppLayout`; registro SIP ao entrar. Até haver multilinha no motor, `MAX_SIMULTANEOUS_CALLS = 1` para SIP — condição para o segundo efeito, que com duas chamadas derrubaria a linha ao alternar entre elas. *Aceite:* testes com motor falso — atender grava `active`; fim remoto grava `completed` com duração > 0; "Encerrar" em `/contacts` chama `terminate()`; recebida é atendível em `/contacts`.
2. **Encerrar a sessão certa** · P1 · esforço P · `endSession(dbSessionId, …)` recebe o id da chamada. *Aceite:* A e B abertas, encerrar A atualiza só A.
3. **Consentimento: uma tabela só** · **P0** · impacto alto · esforço P/M · RPC única `pode_discar(p_phone)` no banco (DNC + horário + consentimento + tentativas de **todos**), lendo `consent_records`, sem expor a tabela ao agente. *Aceite:* consentimento dado na tela libera; revogado bloqueia; agente e supervisor recebem a mesma resposta. *Decisão do dono:* se o consentimento é exigido em toda ligação ou só em campanha de marketing — a própria tela diz "campanhas de marketing" (`ComplianceSettings.tsx`).
4. **DNC canônico** · P1 · esforço P · migration.
```sql
create or replace function public.telefone_canonico(p text) returns text
language sql immutable set search_path = '' as $$
  select case when d ~ '^55[0-9]{10,11}$' then d
              when d ~ '^[0-9]{10,11}$'   then '55'||d
              else d end
  from (select regexp_replace(coalesce(p,''),'[^0-9]','','g') d) x $$;
-- usar em check_dnc e add_to_dnc; reprocessar dnc_list tratando colisões do UNIQUE
```
   *Aceite:* cadastrar com 55 bloqueia discagem sem 55 e com máscara.
5. **Emergência antes de tudo** · P1 · esforço P · `if (isEmergencyNumber(phone)) return { canDial: true, reasons: [] }` no início do `preDialCheck`.
6. **`stage` → `status`** · P1 · esforço P · gatilho `BEFORE INSERT OR UPDATE OF stage`: `closed_won→won`, `closed_lost→lost`, demais `open`; gravar `won_at` e usá-lo em `financial_impact_daily` no lugar de `updated_at`. *Aceite:* mover para "Ganha" soma na receita do dia e sai do forecast.
7. **SLA só com entrega** · P1 · esforço P · só gravar `first_response_at` se `entregue`; tirar e-mail da lista de entregues até haver provedor.
8. **CSP do SIP** · P1 · incluir o host WSS em `connect-src` e conferir no `check-csp.mjs`; melhor: proxy WSS próprio, que também tira a senha do navegador.
9. **Dia de Brasília** · P2 · RPC com `(now() at time zone 'America/Sao_Paulo')::date`; no front, util `dataLocalISO()` no lugar de `toISOString().slice(0,10)` em `Scheduling.tsx`, `WeeklyRanking.tsx:31`, `useAdherence.ts:22`, `useFinancialImpact.ts:72-73`.
10. **Gravação com id real** · P1 · usar `currentCall.dbSessionId`; sem ele, avisar antes de gravar.

---

## 12. Manutenibilidade

**Justificativa.** Duplicação de 0,91%, quase nenhum código morto e débito comentado com data e motivo. O custo está no tamanho: 153 arquivos acima de 200 linhas e componentes de 300 a 600 linhas justamente na telefonia.

**Evidências**
- ⚠️ Fora `types.ts`: **153** arquivos >200 linhas, 62 >300, **14** >400 (maiores: `ui/sidebar.tsx` 640, `VoiceAssistantDialog.tsx` 631, `AICallAnalysis.tsx` 533, `Cadences.tsx` 522).
- ⚠️ Complexidade >15: **72** de 7.438 funções (1,0%); >25: 12. Piores: `ActiveCallDisplay` 54 (`softphone/ActiveCallDisplay.tsx:47`), `ActiveCallBar` 46, `VoiceAssistantDialog` 42, `buildLampBoard` 41 (`blf.ts:205`), `UnifiedSoftphone` 34. Funções com mais de 150 linhas: 153. Nenhuma regra de ESLint cobra isso (`eslint.config.js`).
- ✅ Duplicação: 691 de 76.290 linhas (janela de 12 linhas normalizadas). Maior: `RoutingRules` × `SLAPolicies`; `SmsCard` × `TotpCard`.
- ✅ Código morto: **9 módulos/715 linhas** sem caminho a partir de `main.tsx`: `data/mockData.ts` (312, com números fictícios), `hooks/auth/index.ts`, `lib/audit`, `lib/dialer/predictive-pace.ts`, `lib/mfa`, `lib/notifications`, `lib/password`, `lib/session`, `lib/validation/index.ts` — sete só têm teste como importador, o que infla a cobertura. Mais 14 exports sem uso e 61 usados só em teste, incluindo `useVoipQualityForecast` e `abandonmentRate`, cuja fórmula foi reescrita à mão em `useQueueMetrics.ts:179-186`.
- ⚠️ Comentários vencidos que justificam código: 14 arquivos citam "Canal inerte pela publicação vazia", mas o retrato mostra **33 tabelas** publicadas no Realtime (`realtime.md`).
- ✅ Débito com motivo ao lado; `TODO/FIXME/HACK` em produção: 0.
- ⚠️ `vite`, `tailwindcss`, `postcss`, `autoprefixer`, `lovable-tagger` e `plugin-react-swc` em `dependencies` (`package.json`), embora `vite.config.ts:41` afirme que o tagger é devDependency; `tsconfig.tsbuildinfo` (51 kB) versionado.

**Checklist:** complexidade ≤15 ⚠️ 99% · arquivos <200 linhas ❌ 153 · duplicação ✅ · nomes ✅ (PT/EN misturados) · código morto ✅ pouco · números mágicos ⚠️ (maioria nomeada; `UnifiedSoftphone.tsx:188,196`, `useSipCall.ts:292` não) · débito registrado ✅ · dependências ⚠️.

**Gaps para 10/10:** limite de tamanho e complexidade cobrado no CI; componentes de telefonia quebrados; nenhum módulo órfão; comentários coerentes com o banco atual.

**Ações corretivas**
1. **Travar o tamanho e reduzir** · P2 · esforço P para travar · ESLint `complexity: ['warn', 15]` e `max-lines: ['warn', 300]`, com contagem máxima que só pode cair. *Aceite:* CI falha se 72/153 subirem.
2. **Quebrar os 5 da telefonia** junto da ação 11.1 · P2 · esforço M. *Aceite:* nenhum >25.
3. **Apagar os 9 módulos órfãos e seus testes; usar `abandonmentRate`** · P2 · esforço P. *Aceite:* nenhum módulo sem caminho a partir de `main.tsx`.
4. **Revisar os 14 comentários "publicação vazia"** e escolher canal ou polling · P2 (ver 14).

---

## 14. Performance

**Justificativa.** Boas bases: rotas sob demanda, vendors separados, pré-carga no hover, polling que pausa com a aba oculta, busca com atraso, virtualização onde importa. Porém o carregamento inicial soma ~329 kB (acima da meta de 250), as telas de gestão baixam tabelas inteiras e o Supabase corta em 1.000 linhas por padrão — aí o número fica **errado**, não só lento.

**Evidências**
- ❌ **Peso inicial ≈ 329 kB gzip de JS** + até 25 kB de CSS. Somando `scripts/bundle-budget.json → _meta.medido` (12/12): index 103,8 + supabase 58,8 + radix 58,3 + react 44,8 + query 22,7 + icons 17,4 + router 13,9 + date 9,4 = 329,1. No CI de 23/12 os quatro maiores (index 86,7, query 62,8, radix 55,4, supabase 54,9) já somam 259,8. São os pacotes que o núcleo importa de forma estática (127 módulos próprios). O guard mede **cada arquivo** (≤200 kB), não a soma: dividir em vendors o deixou verde sem reduzir o que o usuário baixa. Medição nova: NÃO VERIFICADO (exige build).
- ⚠️ No núcleo sem necessidade: `ActiveCallBar`, transcrição, gamificação e `useContacts` (pela lista de importações).
- ❌ **Agregação no navegador sem teto**: 170 leituras sem `limit/range/single`. As que dão número errado acima do teto do PostgREST (`max_rows` do projeto NÃO VERIFICADO; padrão 1.000): `useAgentRanking.ts:175,193,194,262`; `useExecutiveDashboard.ts:115-123` (`select('*')`); `useDashboardData.ts:216-219`; `ConversationIntelligenceCard.tsx:33-62`; `AgentGoalsProgress.tsx:53-54`. Várias telas já foram corrigidas com RPC (`useSLA.ts:92`, `Status.tsx:78-84`) — falta terminar.
- ❌ **Contatos baixados em toda página**: `ActiveCallBar` (no layout) usa `useContacts()` sem `paginar`, que busca em sequência até 2.000 registros `select('*')` (`ActiveCallBar.tsx:62`; `useContacts.ts:70,111-145,418-420`) para usar só duas funções.
- ❌ **Polling global**: `GlobalServices.tsx:9-10` põe toda pessoa logada consultando `call_quality_metrics` **a cada 5 s** (`useQualityMetrics.ts:45`) e troncos a cada 60 s — inclusive agentes, sem leitura em `voip_trunks` (`policies.md:457-461`). No banco: ~38,9 mil varreduras completas em `call_quality_metrics`, hoje vazia (`heap_bytes = 0`); parte pode vir de testes de carga, então a contagem é indício, não prova.
- ⚠️ 53 `setInterval`, 33 `refetchInterval` e 42 canais Realtime (ocorrências); os 14 arquivos da nota sobre "publicação vazia" fazem polling **e** assinam o mesmo dado, agora publicado: leitura em dobro.
- ❌ **Telemetria multiplica**: `useTelemetry.ts:9-47` registra 5 observadores a cada mudança do objeto `user`, sem cancelar os antigos, e a renovação do token troca esse objeto (`useAuth.ts:60-83`). Sem amostragem: `performance_metrics` é a maior tabela do banco (~96,8 mil linhas, 35,6 MB) com ~10 usuários. Ainda grava `window.location.href` inteiro (`:25`), e o link externo traz `?tel=&nome=`: dado pessoal pode ir para a telemetria.
- ⚠️ 196 `select('*')`. N+1 importante: não encontrei; laços só em importação (DNC um a um, `useDNCCompliance.ts:263-283`) e reordenação (`useCadences.ts:213-215`).
- ⚠️ `src/index.css:1`: 4 famílias de fonte por `@import` do Google (cadeia que atrasa a pintura; sem `preconnect` em `index.html`).
- ✅ `usePageVisibility`, `useDebouncedSearchParam`, `react-virtual` (2 telas), `jssip`/`jspdf` sob demanda, `staleTime` 5 min.

**Checklist:** LCP/web vitals NÃO AUDITÁVEL aqui (coleta existe) · N+1 ✅ · paginação no servidor ⚠️ · cache ✅ · lazy ✅ · imagens ✅ (quase não há) · bundle <250 kB ❌ · debounce ✅ · realtime sem polling duplo ❌.

**Gaps para 10/10:** carga inicial ≤250 kB medida pela soma; agregações no banco; polling só para quem usa; telemetria amostrada; web vitals com meta por rota.

**Ações corretivas**
1. **Orçamento da soma inicial** · P1 · esforço P · em `check-bundle-budget.mjs`, ler `dist/index.html`, somar script + `modulepreload` + CSS e falhar acima de 300 kB, descendo a 250. *Aceite:* CI imprime "carga inicial: X kB".
2. **Tirar `useContacts` da barra** · P1 · esforço P · extrair `findOrCreateContact`/`addContactInteraction` para funções puras. *Aceite:* abrir `/dashboard` não consulta `contacts`.
3. **RPC agregadas para ranking e executivo** · P1 · esforço M · `agent_ranking(p_inicio, p_fim)` e `executive_metrics(...)` com `GROUP BY`. *Aceite:* 1.500 chamadas de teste → total 1.500.
4. **Polling por papel e por necessidade** · P1 · esforço P · `useQualityAlerts` só para supervisor/admin, a cada 60 s ou via Realtime; monitor de troncos só para admin. *Aceite:* agente parado faz menos de 5 consultas/min.
5. **Telemetria** · P1 · esforço P · registrar uma vez por carga, dependência `user?.id`, amostra de 10%, gravar `location.pathname`. *Aceite:* 1 linha por métrica por carga; nenhuma `url` com `?`.
6. **Fontes locais** com `font-display: swap`, 2 famílias · P3.

---

## 15. Qualidade de Código

**Justificativa.** Disciplina acima da média: 0 `TODO`, 0 `dangerouslySetInnerHTML`, `console` restrito, guards próprios no CI, erros com causa escrita ao lado. Faltam barreira antes do commit, formatação garantida e parar de confirmar sucesso sem conferir.

**Evidências**
- ✅ ESLint com `react-hooks`, `jsx-a11y` (erro) e proibição de `parseInt/parseFloat` (`eslint.config.js:27-44,68-70`); CI roda lint, type-check, testes e 10 guards antes do build (`.github/workflows/ci.yml:35-94`).
- ⚠️ `no-explicit-any`, `no-unused-vars`, `no-console` são só `warn` e `bun run lint` não limita avisos (`package.json: "lint": "eslint ."`). 6 regras novas do React desligadas, com 174 ocorrências declaradas no comentário (`eslint.config.js:75-85`).
- ⚠️ 32 `exhaustive-deps` desligados linha a linha (alguns com motivo).
- ❌ Sem hook de pre-commit (não há `.husky`; `AGENTS.md` confirma) e nenhum passo de Prettier no CI. O `.prettierrc` pede aspas simples; 214 arquivos têm `from "` contra 603 com `from '`; 41 têm `import` com espaço à esquerda (ex.: `AppLayout.tsx:1`).
- ⚠️ 68 `catch` vazios de 444 (15%): a maioria legítima (localStorage/áudio). O que merece correção: `useCallRecording.ts:77-80` descarta a causa ao falhar a gravação.
- ⚠️ Efeito colateral dentro de atualizador de estado: `useMultiChannelCall.ts:219-243` (INSERT dentro de `setActiveCalls`) e `:357-368` — o React pode executar o atualizador mais de uma vez.
- ⚠️ `peerconnection` registrado duas vezes (`useSipCall.ts:206-211`); "esperar 2 s" no lugar do evento de registro (`:292`; 3 s em `UnifiedSoftphone.tsx:188`).
- ⚠️ Segredo HMAC de webhook em `localStorage` (`security-alerts-webhook.ts:5,101,112`).
- ✅ Segredos no código: nenhum em `src/`/`public/` (busca por padrões de chave/JWT; os 2 acertos são manifesto em base64 e texto de tela). Log mascara PII (`logger.ts:20-35`).

**Checklist:** linter ✅ · avisos sob controle ⚠️ · formatter ❌ · pre-commit ❌ · guia ✅ (`AGENTS.md`) · code smells ⚠️ · erro silencioso ⚠️ · console ✅ (9 usos) · TODO ✅ · segredos ✅.

**Gaps para 10/10:** avisos com teto decrescente; formatação garantida; regras do React Compiler religadas aos poucos; nenhum efeito dentro de atualizador de estado.

**Ações corretivas**
1. **Teto de avisos** · P2 · esforço P · `eslint . --max-warnings <contagem atual>`, reduzindo por PR.
2. **Formatar uma vez + `prettier --check` no CI** · P2 · esforço P · PR só de formatação, com `.git-blame-ignore-revs`. *Aceite:* check verde.
3. **Pre-commit** (`lint-staged`) · P3 — ajuda pouco quem escreve via API; o CI é a barreira que conta aqui.
4. **Tirar efeitos dos atualizadores** · P1 · junto da 11.1.
5. **Segredo de webhook fora do navegador** · P2 · assinar na edge.

---

## 18. Tipagem

**Justificativa.** `strict` ligado, **zero `any`** em produção e tipos do banco quase em dia: raro num projeto deste tamanho. Falta tratar a borda: o que chega do servidor é convertido por *cast*, nunca conferido.

**Evidências**
- ✅ `tsconfig.json`: `strict`, `noUnusedLocals/Parameters`, `noFallthroughCasesInSwitch`. `any`: **0** (AST). Non-null `!`: 22. `@ts-ignore`: 0.
- ⚠️ 823 asserções `as` (fora `as const`), **94** `as unknown as`, 37 `as never` — este último desliga a checagem de escrita (`useConversations.ts:210,230`, `useSLA.ts:144`).
- ❌ **4 `@ts-expect-error` escondem defeito** (os outros 3 dos 7 estão em testes): `useVoipExecutiveSummary.ts:52`, `useVoipRecommendations.ts:53`, `useVoipRecommendationHistory.ts:52`, `useVoipRecommendationInsights.ts:38` passam `query: { period }` a `functions.invoke`, dizendo "supabase-js aceita query". O tipo não tem esse campo (se tivesse, o próprio `expect-error` quebraria o type-check); a edge lê `url.searchParams.get('period') ?? 'week'` (`voip-recommendations/index.ts:229`). Efeito provável: **o seletor de período não muda nada — sempre semana**. Confirmar em execução (NÃO VERIFICADO: sem `node_modules` não li a biblioteca).
- ⚠️ `types.ts` × produção: 173 tabelas no tipo, 178 no banco. Faltam 5 tabelas (`evento_destinos`, `evento_inbox`, `evento_publicacao_falha`, `outbox`, `outbox_entregas`; o front não usa) e 5 colunas: `agents.max_concurrent_calls`, `crm_sync_queue.requested_by`, `user_profiles.avatar_url`, `user_profiles.colaborador_origem_id`, `voip_trunks.vault_secret_name`. 1 nulidade divergente (`contact_engagement_patterns.timezone`). Nenhuma tabela ou RPC usada pelo front falta no banco.
- ❌ Validação em runtime: 12 schemas de entidade em `schemas.ts:14-190`, mas `safeParse` só é usado em formulários (5 arquivos). Nenhuma resposta de banco, RPC ou edge é validada; 24 `JSON.parse` sem schema.
- ⚠️ Retorno explícito: 651 de 1.062 funções exportadas sem tipo de retorno.
- ⚠️ `UserRole` em 4 lugares (`AuthContext.tsx:6`, `useAuthState.ts:4`, `ProtectedRoute.tsx:7`, `schemas.ts:22`); `CallSession` com 3 formas.
- ⚠️ Sem `noUncheckedIndexedAccess` nem `noImplicitReturns`.

**Checklist:** strict ✅ · any ✅ · tipos compartilhados ⚠️ · unions ✅ · retorno explícito ❌ (39%) · null safety ✅ · validação de resposta ❌ · tipos do banco ✅ quase · casts ⚠️ · ts-ignore ⚠️.

**Gaps para 10/10:** resposta do servidor validada nas bordas que decidem; 0 `as never`; 0 `@ts-expect-error` cobrindo defeito; `types.ts` conferido no CI.

**Ações corretivas**
1. **Período nas 4 telas de VoIP** · P1 · esforço P · bug: `supabase.functions.invoke(`voip-recommendations?period=${period}`, { method: 'GET' })` (ou POST com corpo). Remover os `@ts-expect-error`. *Aceite:* trocar o período muda a resposta; teste confere a URL.
2. **Validar as bordas que decidem** · P2 · esforço M · Zod em perfil/papel, `sip-config`, `pode_discar`, `get_dashboard_stats` e itens de `localStorage`. *Aceite:* resposta fora do formato mostra erro, não tela quebrada.
3. **Regenerar `types.ts` e falhar no CI se divergir** · P2 · esforço P.
4. **Proibir `as never`** via ESLint e zerar os 37 · P2.
5. **`noUncheckedIndexedAccess`** · P3 · esforço M.

---

## 19. Validação (front)

**Justificativa.** Onde há schema é bem feito (contatos, senha, tronco, região de horário), com mensagens em português e erros do banco traduzidos. Mas é a exceção: 5 arquivos validam com Zod num front com 115 arquivos que contêm campos de entrada (`<Input`, `<Textarea`, `<input`).

**Evidências**
- ✅ `contact-schema.ts:18-59` usado no formulário e no hook; `mapContactError` (`:64`). Senha forte em `validation/auth.ts:10-27`. `safe-number.ts` com limites.
- ⚠️ Zod fora de testes: `CreateContactDialog`, `VoipTrunkFormDrawer`, `RegionFormDialog`, `ResetPassword`, `ForgotPassword` (+ `useContacts`). `react-hook-form` em 1 tela.
- ❌ Sem schema: oportunidade (`Deals.tsx:77`: campo vazio vira R$ 0,00 sem avisar — `fallback: 0`), escala (`Scheduling.tsx:153-159`: agente em texto livre; `:77-80` só confere nome e data, então fim antes do início e intervalo negativo passam), campanhas, renovações, políticas de SLA.
- ⚠️ Cadastro usa regra própria (`Register.tsx:35-43`) enquanto `registerFormSchema` (`schemas.ts:181-189`) existe sem uso e é mais fraco (só 8 caracteres).
- ⚠️ Telefone: aceita qualquer coisa com 8+ dígitos (`contact-schema.ts:36`); DDD não é conferido.
- ⚠️ Busca de contatos interpola texto em `.or()` (`useContacts.ts:98`): vírgula ou parêntese quebram o filtro. É erro de uso; a RLS continua valendo.
- ⚠️ Upload: avatar e áudio checam tipo e tamanho (`useAvatar.ts:73-77`, `queue-audio.ts:152-170`), mas pelo `file.type` do navegador; **sem conferir os bytes**. No storage, `avatars` limita tipo e 2 MB; `call-recordings` e `queue-audio` **não têm limite nem tipo** (`storage.md`).
- ✅ Markdown de IA com `react-markdown` sem HTML bruto; nenhum `innerHTML`. Deep link validado por lista (`useDeepLinkTelefone.ts:61-66`).
- CPF/CNPJ/CEP: não se aplica — nenhum formulário coleta. Schema compartilhado com as edges: ❌ não há (as edges têm os próprios em `_shared/numeric-body-schemas.ts`).

**Checklist:** feedback ⚠️ · schema compartilhado ❌ · mensagens ✅ · upload MIME ✅ / magic bytes ❌ · telefone ⚠️ · CPF/CNPJ/CEP N/A · limites ⚠️ · sanitização HTML/markdown ✅ · faixas ⚠️ · relações entre campos ⚠️ (senha sim, datas não) · validadores próprios ✅.

**Gaps para 10/10:** schema em todo formulário que grava, compartilhado com as edges; limite e tipo em todos os buckets; relações entre datas/horas validadas.

**Ações corretivas**
1. **Schema em todo formulário que grava** · P2 · esforço M · começar por oportunidade, escala, retorno de ligação, campanha, renovação. Ex.: `z.object({...}).refine(d => d.end_time > d.start_time, { path: ['end_time'], message: 'Fim deve ser depois do início' })`. *Aceite:* valor vazio e fim<início são recusados com mensagem no campo.
2. **Limite e tipo nos buckets** · P1 · esforço P · SQL.
```sql
update storage.buckets set file_size_limit = 20971520,
  allowed_mime_types = array['audio/mpeg','audio/wav','audio/ogg','audio/aac','audio/mp4']
where id = 'queue-audio';
update storage.buckets set file_size_limit = 209715200,
  allowed_mime_types = array['audio/webm','audio/ogg','audio/mpeg','audio/wav'] where id = 'call-recordings';
```
   Antes, conferir os tipos já gravados e os que as edges enviam. *Aceite:* upload de `.html` recusado pelo servidor.
3. **Conferir assinatura do arquivo** nos 2 uploads (primeiros bytes) · P3.
4. **Escapar a busca** · P2 · remover `,()%` antes do `.or()` ou usar RPC.
5. **Usar `resetPasswordSchema` no cadastro e apagar o schema fraco** · P3.

---

## Estado atual dos achados antigos

| Achado (ago/2026) | Hoje | Onde |
|---|---|---|
| PerformanceNarrative fabricado | **Corrigido** (removido) | 0 ocorrências em `src` |
| SystemIntegrityDashboard fixo | **Corrigido** | `SystemIntegrityDashboard.tsx:66-99` lê `health-check` e RPC de RLS; sem dado → "Sem medição" |
| SecurityAuditCard "10/10" | **Corrigido** (removido) | 0 ocorrências |
| QueueTrendChart com `Math.random` | **Corrigido** | `QueueTrendChart.tsx:4` usa `useQueueMetrics` |
| SecurityReport hardcoded | **Corrigido em parte** | RLS medida (`SecurityReport.tsx:49-60`); o catálogo ainda afirma "Todas as tabelas possuem políticas RLS ativas" em texto fixo (`security-report-data.ts:22`), e o retrato lista 8 tabelas com RLS e sem policy |
| Status público "tudo operacional" sem amostra | **Corrigido** | `Status.tsx:130-132` trata "sem medição" |
| `useAgentRanking` grava fictício | **Corrigido em produção** | `useAgentRanking.ts:305` e `AgentRanking.tsx:49` só em DEV — mas `bun run dev` aponta para produção (`AGENTS.md`), então ainda contamina se clicado em desenvolvimento |
| "Criar Testes" em alertas | **Corrigido em produção** | `CallAlertsList.tsx:62` (DEV + papel); `useAlerts.ts:241` **sem** trava própria |
| ActiveCallBar nunca renderiza | **Corrigido, com defeito novo** | deriva do contexto (`ActiveCallBar.tsx:60`); "Encerrar" não derruba o SIP e as funções de IA não abrem em chamada de saída (dim. 11) |
| hold_events com sessão nula | **Corrigido** | `useMultiChannelCall.ts:326-331`; mas, sem `active` na saída, a espera não é gravada |
| Inbox não envia | **Ainda presente, agora declarado** | WhatsApp/SMS/voz avisam (`useConversations.ts:249-254`); e-mail ainda diz "enviada"; SLA contado como respondido |
| Gravação só do microfone | **Corrigido** | mixa o remoto (`useCallRecording.ts:53-70`); registro falha pelo id sintético |
| WAVoIP simulado | **Corrigido** (não finge) | edge responde 501; comentário em `useWavoipCall.ts:136`; canal desligado (`useMultiChannelCall.ts:120-121`) |
| ElevenLabs stub "Conectado" | **Corrigido** (não finge) | `elevenlabs-stub.ts:15-26` devolve erro claro; segue sem função |
| LDAP fachada | **Corrigido no código** | `ldap-sync/index.ts:3,123` usa `ldapts`; uso real NÃO VERIFICADO |
| Menu sem filtro de papel | **Corrigido no menu lateral** | `AppSidebar.tsx:283-290`; paleta Ctrl+K e barra móvel **ainda sem filtro** |

**Números ainda não medidos, encontrados agora:** "0% vs ontem" em duração e atendimento é constante (`get_dashboard_stats`: `durationChange` e `rateChange` = 0; exibido em `Index.tsx:128-129`); nível de serviço aparece **100%** sem nenhuma chamada (`get_queue_stats`, `ELSE 100`; `QueueStatus.tsx:42`); a página pública `/landing` traz "Uptime 99,95%", "< 45 s" de suporte e depoimentos com resultado ("38%") sem fonte (`marketing/Landing.tsx:93-112,137`) — e o sistema não tem operação própria que os sustente. P1 para a landing (risco de publicidade enganosa): remover ou comprovar.

---

## Achados mais graves

1. **Segundo fator não é exigido no login** (dim. 2). *Condição:* quem tiver a senha entra mesmo com 2FA ativo. *Refutação tentada:* busquei `aal` em `src`, edges, policies e funções do banco (0); li Login, `useAuth` e `ProtectedRoute`. O Supabase emite sessão `aal1` só com a senha e não bloqueia sozinho.
2. **Chamada de saída atendida é registrada como perdida, e "Encerrar" na barra não desliga** (dim. 11). *Refutação:* listei todos os `updateCallStatus` e todos os `sip.endCall`; li `SipContext` inteiro e seus testes (cobrem mudo, espera, transferência). Atenuante: a porta WSS do provedor está fechada hoje, então ainda não apareceu em uso.
3. **Consentimento LGPD consulta tabela que ninguém preenche** → com a regra ligada, ninguém disca (dim. 11). *Refutação:* procurei escritor de `consent_history` em `src`, edges e migrations (nenhum); `heap_bytes=0` em produção. Só a chave desligada em produção mudaria o efeito (NÃO VERIFICADO).
4. **`sip-config` pode entregar a credencial SIP legada a qualquer conta autenticada** (dim. 3) — uso indevido da linha, com custo. *Refutação:* `verify_jwt=true` exige login, mas não há checagem de papel ou agente antes do caminho legado. Depende de os secrets existirem (NÃO VERIFICADO); agrava se o cadastro estiver aberto no Auth.
5. **"Sessão revogada" não revoga; bloqueio geográfico não bloqueia** (dim. 2) — falsa sensação de controle num incidente. *Refutação:* nenhum leitor de `active_sessions.is_active`; único chamador de `validate-geo` descarta `allowed`.
6. **Bloqueio de conta acionável por anônimo e contornável** (dim. 2). *Refutação:* a migration `20261126101000` revogou as RPCs, mas a edge pública que as substituiu aceita a ação do corpo; o limite por IP existe e só atenua.
7. **Lista de não-perturbe não casa número com e sem 55** (dim. 11) — ligação a quem pediu para não receber. *Refutação:* li `check_dnc`, `add_to_dnc` e a edge `check-dnc`; nenhum normaliza DDI. Atenuante: a lista está estimada em 0 linhas hoje.
8. **Tela de Permissões não grava e pode confirmar sucesso** (dim. 3) **e venda ganha nunca vira receita** (dim. 11). *Refutação:* `permissions.id` é `uuid`; não há gatilho em `deals` que altere `status`.
