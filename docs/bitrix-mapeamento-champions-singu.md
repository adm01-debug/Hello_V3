# Hello_V3 — Mapeamento Bitrix24 → Champions + Singu

**Objetivo:** documentar exaustivamente tudo o que o Hello_V3 ainda faz contra o Bitrix24 e o
substituto de cada dependência no ecossistema próprio (veredito do coordenador, mural
`~/projetos/_registros/mural-agentes.md` L1966):

| Domínio | Sistema dono |
|---|---|
| CRM / pedido / negócio | **Champions** (`usyxfpqlsspldubptrdl.supabase.co`) |
| Empresa / contato (cadastro mestre) | **Singu** (`pgxfvjmuubtbowutlide.supabase.co`) |
| Telefonia / chamadas | **Hello** (este repositório) |

Regra de desligamento: **nenhuma** integração Bitrix é removida antes do substituto estar
implementado, testado e funcionando, e antes dos dados migrados e conferidos. Este documento é o
inventário + prova de estado; não desliga nada.

---

## 1. Veredito e regras de arquitetura

- CRM próprio não nasce nos satélites: o Hello não vira CRM. Ele **publica eventos** e o
  **Champions** consome.
- O cadastro de empresa/contato é do **Singu**; o Hello referencia por id, não duplica.
- O barramento comum é o **promo-tarefas** (outbox transacional + despachante + inbox assinada por
  HMAC). Nenhum sistema novo deve criar webhook direto contra outro sistema.
- Regra do dono: nenhuma funcionalidade nova pode depender do Bitrix24.

---

## 2. Inventário de dependências Bitrix no Hello_V3

### 2.1 Edge Function `supabase/functions/bitrix-api/index.ts`

Ponte HTTP única para a API REST do Bitrix. Fonte: `supabase/functions/bitrix-api/index.ts`.

| Item | Linha | O que faz |
|---|---|---|
| Lista de ações aceitas | `index.ts:14` | `get_contacts, get_leads, create_lead, update_lead, get_deals, create_call, register_call, finish_call, get_user, get_users, get_departments` |
| Segredo de acesso | `index.ts:113` | `Deno.env.get('BITRIX_WEBHOOK_URL')` — sem ele a função não consegue falar com o Bitrix |
| Despacho das ações | `index.ts:132-160` | `switch` que monta o método/`params` REST por ação |
| `get_user` | `index.ts:224` | Busca usuário do Bitrix (hoje alimenta `bitrix_users`) |
| Proteção SSRF | `assertSafeOutboundUrl` | Recusa URL de webhook fora da faixa esperada |

Contrato de payload exposto ao cliente: `supabase/functions/_shared/external-payload-schemas.ts`
L22-117, com `switch` por ação em L103-117. Toda validação é por schema (Zod), com
`additionalProperties` fechado.

> **Não verificado:** se o secret `BITRIX_WEBHOOK_URL` está de fato cadastrado no projeto — não foi
> possível listar segredos de edge function com as credenciais disponíveis (`api/.../secrets` retorna
> 403). Consequência: chamadas atuais podem falhar com erro de configuração; não há evidência em
> logs de sucesso recente.

### 2.2 Hook `src/hooks/useBitrix.ts`

| Item | Linha | O que faz |
|---|---|---|
| `invoke('bitrix-api')` | `useBitrix.ts:83` | Chama a edge function |
| Log de falha | `useBitrix.ts:138` | `console.warn` — falha do Bitrix não derruba a UI |
| Upsert `bitrix_users` | `useBitrix.ts:155` | Grava espelho local de usuários do Bitrix |
| Upsert `bitrix_departments` | `useBitrix.ts:198` | Grava espelho local de departamentos |
| `findContactByPhone` | `useBitrix.ts:334-358` | Busca contato por telefone — hoje é o "cadastro mestre" de fato |

### 2.3 Resiliência `src/lib/bitrix/*`

- `circuit-breaker.ts` — abre após N falhas consecutivas para não martelar o Bitrix.
- `retry.ts` — retry com backoff.
- `sync-log.ts` — registra cada tentativa de sincronização.
- Testes: `src/lib/bitrix/__tests__/*`, `BitrixIntegration.preservaConfig.test.tsx`,
  `useBitrix.coverage.test.tsx`, `supabase/functions/bitrix-api/*.test.ts`, `upstream-falha.test.ts`.

### 2.4 Chamadas — `src/hooks/useMultiChannelCall.ts`

Ponto mais acoplado do sistema: o provedor SIP **é** o Bitrix.

| Item | Linha | O que faz |
|---|---|---|
| `bitrixCallId` | `useMultiChannelCall.ts:45-46` | Estado do id de chamada do Bitrix |
| Provider exibido | `useMultiChannelCall.ts:125` | Rótulo "próprio (Bitrix)" na UI de telefonia |
| `extrairCallIdBitrix` | `useMultiChannelCall.ts:129-133` | Extrai o `CALL_ID` da resposta do Bitrix |
| `registerCall` / `finishCall` | `useMultiChannelCall.ts:154` | Aciona a edge function |
| `origemSistema` | `useMultiChannelCall.ts:52, 218` | Origem da ligação (enum do barramento) |
| `registrarChamadaNoBitrix` | `useMultiChannelCall.ts:232-263` | Orquestra registro da chamada; grava `call_sessions.bitrix_call_id` em `:259` |
| Encerramento | `useMultiChannelCall.ts:326-330` | `finishCall` só é chamado se existir `bitrixCallId` |
| Fallback | `useMultiChannelCall.ts:282, 287, 351` | Falha do Bitrix cai na fila `crm_sync_queue` |

### 2.5 Fila de retentativa — `supabase/functions/sync-crm-queue/index.ts`

`sync-crm-queue/index.ts:62-73` — drena `crm_sync_queue` e reenvia ao Bitrix. Cron
`crm-sync-queue` ativo em produção (`*/5 * * * *`), **mesmo com a fila vazia** (`crm_sync_queue = 0`).

### 2.6 UI de contatos — `src/components/contacts/useBitrixSync.ts` + `src/pages/Contacts.tsx`

| Item | Linha | O que faz |
|---|---|---|
| Aba `'bitrix'` | `Contacts.tsx:62, 271, 295-300` | Aba de contatos "do Bitrix" |
| Filtro de origem | `Contacts.tsx:136-141` | `source === 'bitrix24'` |
| Botão "Sincronizar Bitrix" | `Contacts.tsx:222-230` | Dispara `useBitrixSync` |
| Empty state | `Contacts.tsx:318-322, 345` | Texto/explicação quando não há contato espelhado |

### 2.7 Configuração — `src/components/settings/BitrixIntegration.tsx`

| Item | Linha | O que faz |
|---|---|---|
| Gravação da config | `BitrixIntegration.tsx:39-63` | Upsert em `system_settings.bitrix_config` **preservando as outras chaves** (há teste dedicado a isso) |
| Segredo | `BitrixIntegration.tsx:113` | Instrui o cadastro de `BITRIX_WEBHOOK_URL` como secret |

Formato real da config em produção (verificado no banco):

```json
{"sync_enabled":true,"log_destination":"crm_timeline"}
```

Atenção: `system_settings.value` é JSON **string**, não `jsonb` — quem for ler, faça cast.
A semente vem da migration `20260515171135_134e605d-*.sql` L11 (sem webhook e sem segredo).

### 2.8 Schema espelho do Bitrix

Tabelas criadas só para espelhar o Bitrix (`pg_tables` em `public`):

- `bitrix_users`
- `bitrix_departments`

Coluna residual: `call_sessions.bitrix_call_id` (`text`) — é o único campo `%bitrix%` fora dessas
duas tabelas.

### 2.9 Docs afetadas

`docs/agentes/telefonia-voip.md`, `docs/agentes/banco.md`, `docs/agentes/mapa-repo.md`,
`docs/agentes/edge-functions.md` citam o Bitrix. Devem ser atualizados **depois** do desligamento,
não antes.

---

## 3. Estado real em produção (conferido no banco do Hello)

Leitura read-only no projeto Hello (`SUPABASE HELLO V3`):

| Item | Valor |
|---|---|
| `bitrix_users` | **0 linhas** |
| `bitrix_departments` | **0 linhas** |
| contatos com `source = 'bitrix24'` | **0** (total de contatos: 1) |
| `crm_sync_queue` | **0 linhas** |
| `call_sessions` | **0 linhas** |
| `outbox` com `tipo='ligacao.registrada'` | **0** |
| `evento_publicacao_falha` | **0 linhas** |

**Conclusão:** não há dado Bitrix a migrar no Hello. A "migração de dados" exigida pela regra de
desligamento é **vazia por medição**, não por suposição. Isso não dispensa o substituto funcional —
o que falta é o caminho novo, não o backfill.

---

## 4. Substituto implementado: evento `ligacao.registrada`

O caminho novo **já existe no código** e já roda como trigger de banco.

### 4.1 Produtor (SQL) — `supabase/migrations/20261219234500_barramento_kit_01922_eventos.sql` §6

- Função `public.publica_ligacao_registrada()` em **L591-638**.
- Trigger `z_ligacao_registrada_publica` em `public.call_sessions`, **L640-648**:
  `after insert or update of status`, com `when (new.origem_sistema is not null and new.status in
  ('completed','missed','abandoned'))`.
- Chave de negócio publicada: `'ligacao:' || new.id::text` (**L631**) — idempotência por sessão.
- `origem_sistema` validado contra enum (`singu, champions, supply, finance, dp, ...`) em **L601-602**.
- Sessão já encerrada no insert também é publicada.
- Guardas de contrato em **L582-588** (não publica payload inválido).
- Sem destino ativo para o tipo, cada evento vai para `public.evento_publicacao_falha` com
  `motivo='sem_destino'` (L26-33, L247). Reenvio:
  `select public.eventos_republicar_sem_destino('ligacao.registrada', 500);` (L33).

### 4.2 Contrato do evento — `supabase/functions/_shared/promo-tarefas/contratos.gerado.ts`

Metadados em **L204-212**, schema v1 completo em **L792**:

- `ids` (obrigatório, `additionalProperties:false`): `hello_call_session_id` (uuid, obrigatório),
  `origem_registro_id`, `singu_contato_id`, `singu_empresa_id`, `hello_contact_id` (opcionais).
- `dados` (obrigatórios): `telefone` (≥8 dígitos), `origem_sistema`
  (`singu|champions|supply|finance|dp|loggi|lalamove|estoki|zapp|gifts`), `status`
  (`completed|missed|abandoned`). Opcionais: `direcao` (`inbound|outbound`), `duracao_segundos`,
  `agente`, `iniciada_em`, `encerrada_em`. `additionalProperties:true`.
- `ligacao.registrada v1` também aparece na lista de 63 tipos em `contrato.test.ts:20`.

### 4.3 Transporte — `supabase/functions/eventos-despachante` + `_shared/promo-tarefas/eventos.ts`

- `eventos.ts:101-102` — `nome_chave` do destino (padrão `ativa`).
- `eventos.ts:151-156` — resolução do segredo HMAC no Vault.
- `eventos.ts:284-298` — chamada ao `eventos-inbox` do destino.
- Modelo das tabelas (outbox/entregas, RPCs, retry, RLS) em
  `supabase/promo-tarefas/promo_eventos_modelo.sql` L50-114, `eventos_reenfileirar` L354-379,
  RLS L572-573.
- Cron do despachante: `hello-eventos-despachante-1min` (`* * * * *`) — **ativo** em produção.
  Helper de URL: `20261220121500_barramento_cron_url_helper.sql` L30.

### 4.4 Validação

- `supabase/tests/barramento_eventos_rls_test.sql` L83-142: prova que uma ligação publica na outbox
  e que ramal/sessão de teste **não** publica.
- `_shared/promo-tarefas/contrato.test.ts:259`: outbox vazia em ambiente de teste.

### 4.5 Cliente — `src/hooks/useDeepLinkTelefone.ts`

- L24-37: whitelist `ORIGENS` — mesmo enum do contrato (`singu, champions, supply, finance, dp,
  loggi, lalamove, estoki, zapp, gifts`).
- L65: validação da origem recebida no deep link.

> ⚠️ Divergência anotada: o contrato de `conversa.aberta@1` do **Zapp** usa `hello` no lugar de
> `zapp` na origem. Não é bug do Hello, mas é inconsistência de enum entre contratos. Fica registrado
> para o dono do barramento.

---

## 5. Pendências para o substituto ficar de pé em produção

### P-1 (bloqueante) — cadastrar o destino `champions` ativo

Estado atual de `evento_destinos` no Hello:

| nome | url | ativo | nome_chave | max_tentativas |
|---|---|---|---|---|
| `singu` | `https://pgxfvjmuubtbowutlide.supabase.co/functions/v1/eventos-inbox` | **false** | `ativa` | 7 |

**Não existe destino `champions`.** Com isso, todo `ligacao.registrada` gerado hoje cairia em
`evento_publicacao_falha` com `motivo='sem_destino'`.

Valores corretos para o novo destino (conferidos no Vault e no contrato):

- `nome`: `champions`
- `url`: `https://usyxfpqlsspldubptrdl.supabase.co/functions/v1/eventos-inbox`
- `nome_chave`: `ativa`
- segredo: já existe no Vault do Hello — **`promo_eventos_hmac_champions`** (junto com
  `promo_eventos_cron_secret`)
- `ativo`: `true`

Depois de ativar, rodar o reenvio:
`select public.eventos_republicar_sem_destino('ligacao.registrada', 500);`

> Isso é **escrita em produção** → fica aberto ao dono (regra §8 do fluxo). O SQL está pronto em
> `docs/pendencias` quando ele autorizar.

### P-2 — decidir o destino `singu` (contatos/empresas)

O destino `singu` está cadastrado mas **inativo**. Enquanto estiver inativo, eventos endereçados ao
Singu (ex.: contato criado) não saem. Precisa: (a) confirmar que o contrato consumido pelo Singu está
deployado no lado dele, e (b) ativar. Não foi ativado porque exige coordenação com o dono do Singu.

### P-3 — desligar a escrita no Bitrix depois de P-1 verde

Só depois que P-1 estiver provado (evento saindo e sendo aceito pelo Champions) é que se remove:

1. `supabase/functions/bitrix-api` + `sync-crm-queue` + entradas em `supabase/config.toml`.
2. `src/hooks/useBitrix.ts`, `src/lib/bitrix/*` e testes correspondentes.
3. `src/hooks/useMultiChannelCall.ts` — trocar o provedor "próprio (Bitrix)" pelo caminho nativo e
   remover `registrarChamadaNoBitrix` / `extrairCallIdBitrix`.
4. `src/components/settings/BitrixIntegration.tsx`, linha `bitrix_config` em `system_settings`, secret
   `BITRIX_WEBHOOK_URL`.
5. `bitrix_users`, `bitrix_departments`, `call_sessions.bitrix_call_id` (drop de coluna = migration).
6. Aba `'bitrix'` em `src/pages/Contacts.tsx` + `useBitrixSync.ts` — substituída por busca no
   **Singu** (fonte única de contato).
7. Crons `crm-sync-queue` (apagar) — junto com a função.

Cada passo é um PR próprio, com a prova de que o equivalente já está no ar.

### P-4 — atualizar docs de agentes

`docs/agentes/telefonia-voip.md`, `banco.md`, `mapa-repo.md`, `edge-functions.md` após P-3.

---

## 6. Ordem segura de desligamento (alinhada ao plano do ecossistema)

1. Cadastros (empresa/contato) vivendo no **Singu**.
2. Leads/negócios vivendo no **Singu** (origem) e no **Champions** (CRM).
3. Desligar cada ponte Bitrix, uma por vez, com prova.
4. Bitrix vira **somente leitura** (portal de consulta).
5. Um acesso de leitura da TI por 12 meses.
6. Decisão sobre a licença do Bitrix em 12 meses.

---

## 7. Resumo executivo

- O Hello tem **4 pontos** de acoplamento com Bitrix: edge `bitrix-api`, hooks de UI
  (`useBitrix`, `useMultiChannelCall`, `BitrixIntegration`), fila `sync-crm-queue` e schema espelho
  (`bitrix_users`, `bitrix_departments`, `call_sessions.bitrix_call_id`).
- **Nenhum dado** Bitrix existe em produção no Hello (tudo 0) → sem backfill a fazer.
- O substituto de chamadas **já está implementado** no banco (trigger → outbox → despachante).
- Falta **um** passo operacional para funcionar: cadastrar/ativar o destino `champions`
  (segredo `promo_eventos_hmac_champions` já existe no Vault) e rodar o reenvio.
- Só depois disso o Bitrix pode ser removido do Hello, em PRs pequenos por área.
