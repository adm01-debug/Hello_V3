# Conciliação do banco: 30 mudanças da main fora do registro de produção

Leitura feita em 01/01/2027, só consulta (`consulta.py Hello_V3`), e ensaio em banco descartável novo (PostgreSQL do
Supabase, 412 migrations da main, porta descartada). Nada foi aplicado nem registrado em produção.

**Resumo:** das 30 versões, **27 já estão** (objeto por objeto, igual à main), **3 já estão só na parte de registro de
cron/permissão**, **0 faltam**, **0 estão pela metade**. Nenhuma precisa de SQL novo.

## Já está (27)

Cada uma foi conferida pelo hash `md5(pg_get_functiondef)` de cada função que declara, comparado entre produção e o
ensaio limpo (corpo inteiro), e pelas regras e gatilhos abaixo.

| Versão | Conferido em produção |
|---|---|
| 20261227010000_gravacoes_acesso_por_papel | 25 funções iguais (md5); view `gravacoes_lista` md5 `b640b98ba9be75b347649b7dcebba1df` igual ao ensaio |
| 20261227011000_carga_ligacoes_antigas | 8 funções iguais |
| 20261227012000_vinculo_login_ramal_pessoa | 1 função igual |
| 20261227020000_registros_nao_se_apagam | 6 funções iguais |
| 20261227030000_texto_segue_o_audio | 3 funções iguais |
| 20261227040000_historico_por_equipe | 5 funções iguais |
| 20261227050000_teto_diario_ia | 1 função igual |
| 20261227060000_avaliacao_nasce_rascunho | 1 função igual |
| 20261227070000_transcricao_automatica | 8 funções iguais |
| 20261227080000_texto_das_ligacoes_antigas | 5 funções iguais |
| 20261227090000_registro_travado | 2 funções iguais |
| 20261227100000_auditoria_recuperada | 2 funções iguais |
| 20261227120000_login_por_conta_e_endereco | 5 funções iguais |
| 20261228100000_historico_do_agendador_arquivado | 2 funções iguais (md5); view `agendador_historico_linhas` md5 `3a8a20b15161fc91065989691a547ba4` igual ao ensaio |
| 20261229100000_numeros_e_segredos | 1 função igual; 3 regras restritivas `numeros_por_equipe_insert/update/delete` em `agent_weekly_stats` iguais (expressão de `qual`/`with_check`); `webhook_secrets` com `USING`/`WITH CHECK (select public.is_admin())` |
| 20261229110000_pontos_medalhas_e_metas | 2 funções iguais |
| 20261229111000_atendente_por_codigo | 5 funções iguais |
| 20261229180000_porta_indicadores_360_hello | 1 função igual |
| 20261229200000_discagem_decidida_no_banco | 5 funções iguais |
| 20261230120000_lead_captado_do_hello | 1 função igual |
| 20261230130000_sessao_revogada_de_verdade | 1 função igual; execução de `encerrar_sessoes_do_token()`: `anon=false`, `authenticated=false`, `service_role=true`; gatilhos `z_sessao_encerrada_no_gotrue` e `z_sessao_apagada_no_gotrue` presentes em `active_sessions` |
| 20261230153000_lead_captado_numero_desconhecido | 1 função igual |
| 20261230230000_barramento_nao_derruba_gravacao | 2 funções iguais |
| 20261231033000_rh_espelho_so_gestao | 0 funções; regras de `rh_colaboradores_espelho` e `rh_colaboradores_espelho_estado`: só existem `Gestao ve o espelho de colaboradores` e `Gestao ve o estado do espelho de colaboradores`, `SELECT` para `authenticated` com `get_user_role() = ANY (ARRAY['supervisor','admin'])`; a regra antiga `Equipe ve...` não existe |
| 20261231163000_e424_dnc_confere_normalizado | 2 funções iguais |
| 20261231233000_e039_historico_de_ligacoes_por_equipe | 6 funções iguais, inclusive `get_call_history_with_summaries` |

Notas de leitura:

- A 20261231033000 está em produção: o estado final das duas tabelas coincide com o que a migration cria. O ensaio
  que roda a main inteira em ordem falha nela porque as migrations antigas (20261206210000) recriam a regra `Equipe ve...`
  antes; não é divergência de produção.
- A 20261230130000 e a 20261230230000 sem funções novas não são só dado: têm gatilhos/permissões, conferidos na linha da
  tabela acima.

## O que a migração só muda em rotina agendada (3, já está)

As três pausam uma rotina de `cron.job` e, numa delas, tiram a execução de uma função. Já estão como a main manda:

| Versão | Leitura em produção (`cron.job` / privilégio) |
|---|---|
| 20261227085000_limpeza_diaria_pausada | `daily-cleanup-old-logs` ativa = **false** |
| 20261227113000_retencao_parada | `retencao_logs_diaria` ativa = **false**; `cleanup_old_logs()` executável por `anon`/`authenticated`/`service_role` = **false** |
| 20261229120000_exportacao_diaria_parada | `data-lake-flush-daily` ativa = **false** |

SELECT que mostra o estado sem alterar nada:

```sql
select jobname, schedule, active from cron.job
where jobname in ('daily-cleanup-old-logs','retencao_logs_diaria','data-lake-flush-daily')
order by 1;
select has_function_privilege('authenticated','public.cleanup_old_logs()','execute') as executa;
```

A 20261227110000_registro_guarda_anterior (variam 7 tabelas: `login_attempts`, `account_lockouts`, `audit_logs`,
`call_control_audit_logs`, `security_alerts`, `password_reset_requests`, `rate_limit_logs`): gatilho
`registro_guarda_anterior` (`AFTER UPDATE`, ligado `ALWAYS`) presente nas 7, e a regra `trilha_de_registro_so_admin` de
`call_control_audit_logs` existe com a expressão da main:

```sql
select tablename, policyname, permissive, cmd, qual from pg_policies
where policyname = 'trilha_de_registro_so_admin';
select tgrelid::regclass, tgname, tgenabled from pg_trigger
where tgname = 'registro_guarda_anterior' order by 1;
```

## Falta (0)

Nenhuma versão ficou de fora: todas as funções, regras, gatilhos, privilégios e rotinas das 30 estão em produção
como a main as define.

## Pela metade (0)

Nenhuma.

## Método do ensaio

1. Banco descartável novo (`pg-descartavel`) com PostgreSQL do Supabase.
2. `scripts/ci/apply-migrations.sh` com `PGPASSWORD` e `DATABASE_URL_SENHA` exportados (sem as duas variáveis o
   bootstrap de `storage`/`auth.jwt()` não roda e metade das migrations falha por cascata).
3. Resultado da 2.ª passagem: 412 migrations, 400 aplicadas; 12 falhas só por a publicação `supabase_realtime` já ter
   o membro ou não o ter (antigas, sem efeito nas 30) e a 20261231033000 pelo motivo explicado acima (regra antiga
   recriada pelas migrations iniciais do ensaio). No estado final, as regras das duas tabelas ficam iguais às de produção.
4. Comparação produção × ensaio por hash de `pg_get_functiondef` e `pg_get_viewdef`, regras (`pg_policies`),
   gatilhos (`pg_trigger`), privilégios (`has_function_privilege`) e `cron.job`.

Não houve versão no grupo «falta»; por isso não há SQL novo nem desfazer a testar neste lote. Os arquivos de volta das
30 já existem em `supabase/voltas/` para uso futuro.

## Registro fora da main (para o dono)

O registro de produção (`supabase_migrations.schema_migrations`) vai até 20261128150000. As 30 da main estão no banco
de verdade, mas não no registro. Isso é decisão de registro em produção (fora desta tarefa; nada foi aplicado nem
registrado aqui). Até a regularização, qualquer comparação «main × registro» acusa estas 30.
