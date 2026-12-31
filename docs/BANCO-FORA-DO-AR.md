# Banco fora do ar — as 26 migrations recentes da main, medidas pelo objeto

> **HISTÓRICO, não estado.** A medição abaixo é de 30/12/2026. Em **31/12/2026, 15:20 UTC**, nada mais falta: o modo
> `pendentes` do `migrations.yml` (run 52988024742) devolveu `pendentes: 0`, e o modo `verificar` (run 52987693686) passou
> nos 34 testes de leitura. As cinco migrations da tabela "O que falta" foram aplicadas, e também `20261227012000`,
> `20261228100000`, `20261230120000` e `20261230230000`, todas em 31/12/2026. Para saber o estado de
> hoje, rode o modo `pendentes`: ele só lê.
>
> Ainda desligado de propósito: o destino `singu` do barramento (etapas E075 e E076) e a chave do Promo 360 em
> `indicadores_360_chaves`.

Pedido do coordenador (`claude/joaquim-x`, mural 17:32 e 18:51): medir as mudancas de banco
da main que **nao** aparecem no registro da producao, uma linha por arquivo, com o estado
medido **pelo objeto** (`pg_proc`, `pg_tables`, `pg_indexes`, `pg_policies`, `pg_trigger`,
`cron.job`) e nao pelo ledger `schema_migrations`.

**Medicao feita em:** 2026-12-30, via Management API no projeto `cfmlmcdyjuotqobjapng`.
**Escopo:** as 26 migrations mais recentes de `supabase/migrations/` na `origin/main`.
**Metodo:** extraidos 69 funcoes, 5 tabelas, 8 indices e as policies/triggers de cada migration;
cada nome consultado direto no catalogo da producao.

## Resumo

| Situacao | Quantos |
| --- | --- |
| Migrations medidas | 26 |
| Objetos esperados | 82 (69 funcoes + 5 tabelas + 8 indices) |
| **Existem na producao** | **76** |
| **Faltam** | **6** |
| Migrations sem objeto proprio (pausa/ajuste) e pausa confirmada | 3 |
| Policies conferidas | 2 |

**6 objetos faltam de verdade.** Nenhum dos 26 arquivos esta ausente so por falta de
registro — o que falta, falta no banco.

## O que falta, por arquivo

| # | Migration | O que cria | Situacao |
| --- | --- | --- | --- |
| 1 | `20261230153000_lead_captado_numero_desconhecido` | funcao `public.publica_lead_captado` | **FALTA** |
| 1 | idem | gatilho `z_lead_captado_publica` | **FALTA** |
| 2 | `20261229200000_discagem_decidida_no_banco` | funcao `public.telefone_normalizado` | **FALTA** |
| 2 | idem | funcao `public.pode_discar` | **FALTA** |
| 3 | `20261229180000_porta_indicadores_360_hello` | tabela `public.indicadores_360_chaves` | **FALTA** |
| 3 | idem | funcao `public.indicadores_360_hello` | **FALTA** |
| 4 | `20261230130000_sessao_revogada_de_verdade` | funcao `public.encerrar_sessoes_do_token` | **FALTA** |
| 4 | idem | gatilhos `z_sessao_encerrada_no_gotrue`, `z_sessao_apagada_no_gotrue` | **FALTA** |
| 5 | `20261231033000_rh_espelho_so_gestao` | 2 policies `Gestao ve o espelho...` | **PARCIAL** (existe so "Equipe ve o espelho...") |

> O `20261229200000` tem 4 funcoes na producao (`check_calling_hours`, `check_dnc`,
> `claim_next_dialer_contact` e a variante duplicada) — so `telefone_normalizado` e
> `pode_discar` faltam.

## O que ja esta na producao (medido)

`atendente_do_ramal`, `atendente_nome`, `auditoria_recuperar`, `auditoria_recuperar_linhas`,
`bitrix_usuarios_vincular`, `call_scorecards_valida_transicao`, `carga_bitrix_*` (5),
`check_calling_hours`, `check_dnc`, `claim_next_dialer_contact`, `cleanup_old_data`,
`cleanup_old_logs`, `gestor_desligado_perde_papel`, `get_agent_financial_leaderboard`,
`get_agent_performance`, `get_agents_with_active_calls`, `gravacao_*` (11),
`guard_identidade_atendente`, `ia_reservar`, `increment_weekly_stats`,
`ligacao_define_atendente`, `ligacoes_com_texto`, `login_*` (5), `logins_visiveis`,
`medalha_pontos`, `minha_equipe`, `pessoa_visivel`, `preenche_atendente_ref`,
`preenche_criada_por`, `primeiro_nome_normalizado`, `publica_contato_registrado`,
`publica_ligacao_registrada`, `purgar_logs_por_classe`, `purge_webhook_inbox`,
`record_successful_login`, `registro_define_atendente`, `registro_recusa_apagar`,
`retencao_apagar_lote`, `transcricao_*` (8).

Tabelas: `ia_uso_diario`, `transcricao_gastos`, `transcricao_meses`, `transcricoes_antigas`.

Indices: os 8 (`call_recordings_file_path_uk`, `call_sessions_bitrix_ref_uk`,
`idx_call_recordings_atendente`, `idx_call_sessions_atendente`,
`idx_login_attempts_rede_created`, `idx_rh_colaboradores_espelho_supervisor`,
`idx_transcricao_gastos_gravacao`, `idx_transcricao_gastos_mes`).

## Pausas e ajustes (sem objeto proprio)

| Migration | O que faz | Medido |
| --- | --- | --- |
| `20261227085000_limpeza_diaria_pausada` | pausa `daily-cleanup-old-logs` | **`active = false`** |
| `20261227113000_retencao_parada` | pausa `retencao_logs_diaria` | **`active = false`** |
| `20261229120000_exportacao_diaria_parada` | pausa `data-lake-flush-daily` | **`active = false`** |

Aplicadas corretamente. `retencao-logs-diaria` (nome com hifen) tambem `active = false`.

## Ordem segura para aplicar, em blocos de ate 10

Somente **4 migrations** precisam de acao (as faltantes), entao cabe em 1 bloco.

### Bloco 1 — 4 migrations, sem dependencia entre si

1. `20261230130000_sessao_revogada_de_verdade` (funcao + 2 gatilhos no `auth`)
2. `20261229200000_discagem_decidida_no_banco` (so as 2 funcoes que faltam)
3. `20261229180000_porta_indicadores_360_hello` (tabela + funcao)
4. `20261230153000_lead_captado_numero_desconhecido` (funcao + gatilho) — **depende da #1014**
5. `20261231033000_rh_espelho_so_gestao` (2 policies) — **depende da #1016**

**Desfazer do bloco 1** (na ordem inversa):

```sql
drop policy if exists "Gestao ve o espelho de colaboradores" on public.rh_colaboradores_espelho;
drop policy if exists "Gestao ve o estado do espelho de colaboradores" on public.rh_colaboradores_espelho_estado;
drop trigger if exists z_lead_captado_publica on public.call_sessions;
drop function if exists public.publica_lead_captado();
drop function if exists public.indicadores_360_hello(text, text);
drop table if exists public.indicadores_360_chaves;
drop function if exists public.pode_discar(text);
drop function if exists public.telefone_normalizado(text);
drop trigger if exists z_sessao_encerrada_no_gotrue on auth.sessions;
drop trigger if exists z_sessao_apagada_no_gotrue on auth.sessions;
drop function if exists public.encerrar_sessoes_do_token();
```

## Impacto no negocio, em uma frase por falta

- **`pode_discar` + `telefone_normalizado`**: a decisao de discagem (bloqueio, consentimento,
  horario) **nao existe no banco**. Toda ligacao sai sem passar por essa trava.
- **`publica_lead_captado`**: ligacao de numero desconhecido **nao vira lead no Singu**.
- **`indicadores_360_hello`**: o Promo 360 **nao le os numeros da telefonia** do Hello.
- **`encerrar_sessoes_do_token`**: revogar sessao **nao encerra o login no servidor**.
- **policies de gestao do RH**: gestor **nao ve o espelho de colaboradores**.

## Decisao que isso libera

Uma decisao so: **autorizar o bloco 1** (4 migrations + as 2 que dependem das PRs #1014 e
#1016, quando entrarem). Nada acima apaga dado; o desfazer esta escrito.