import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { join } from 'node:path';
import { test } from 'node:test';
import { LISTA, lerLista, motivosDeRecusa, PASTA } from '../testes-em-producao.mjs';

const nomes = lerLista(readFileSync(LISTA, 'utf8'));
const ler = (nome) => readFileSync(join(PASTA, nome), 'utf8');

test('todo teste da lista existe, sem repetir, e nao escreve', () => {
  assert.equal(new Set(nomes).size, nomes.length);
  for (const nome of nomes) {
    assert.ok(existsSync(join(PASTA, nome)), nome);
    assert.deepEqual(motivosDeRecusa(ler(nome)), [], nome);
  }
});

test('nenhum teste que apaga, troca estrutura ou abre conexao esta na lista', () => {
  for (const nome of [
    'etapa_243_indices_trigram_rls_test.sql', 'etapa_242_indices_uso_real_rls_test.sql', 'user_roles_ultimo_admin_rls_test.sql',
    'etapa_224_concorrencia_claim_rls_test.sql', 'etapa_225_lock_otimista_rls_test.sql', 'hold_time_from_events_rls_test.sql',
    'holiday_region_leak_rls_test.sql', 'recurring_holidays_rls_test.sql', 'cron_watchdog_rls_test.sql',
  ]) {
    assert.ok(!nomes.includes(nome), nome);
    assert.notDeepEqual(motivosDeRecusa(ler(nome)), [], `${nome} deveria ser recusado pelo texto`);
  }
});

test('recusa cada tipo de comando perigoso, em qualquer caixa e com transacao revertida', () => {
  for (const sql of [
    'begin; DROP TABLE public.x CASCADE; rollback;', 'delete from public.x', 'Insert Into x values (1)', 'update public.x set a = 1',
    'update only public.x y set a = 1', 'truncate x', 'alter table x disable trigger all', 'create temp table t(a int)',
    'lock table x in access exclusive mode', "select dblink_exec('...', 'x')", "execute 'select dblink(1)'", 'set transaction read write',
    "perform set_config('default_transaction_read_only','off',false)", 'reset all', '\\! ls', '\\ir ../migrations/x.sql', '\\c outro',
    'select pg_terminate_backend(1)', 'grant select on x to anon', 'refresh materialized view x',
  ]) assert.notDeepEqual(motivosDeRecusa(sql), [], sql);
});

test('aceita leitura, comentario e mensagem que so citam os comandos', () => {
  for (const sql of [
    "select has_table_privilege('anon','x','delete')", '-- drop table x\nselect 1', "raise notice 'insert into e delete from recusados'",
    '\\set ON_ERROR_STOP on\nselect 1;', '/* truncate x */ select 1', "foreach v in array array['select','insert','update','delete'] loop",
  ]) assert.deepEqual(motivosDeRecusa(sql), [], sql);
});

test('a producao so roda por este caminho', () => {
  const fluxo = readFileSync(join(PASTA, '../../.github/workflows/migrations.yml'), 'utf8');
  assert.ok(fluxo.includes('node scripts/ci/testes-em-producao.mjs'));
  assert.ok(!/tests\/\S*\.sql|_rls_test/.test(fluxo.replace(/^\s*#.*$/gm, '')), 'migrations.yml voltou a rodar a pasta inteira');
  assert.ok(readdirSync(PASTA).length > nomes.length);
});
