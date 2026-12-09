import { test } from 'node:test';
import assert from 'node:assert/strict';
import { blocosDeTabela, encontrarOrfaos } from '../vigia-schema-producao.mjs';

const MIGRACOES = `
create table if not exists public.hold_events (
  id uuid primary key,
  call_session_id uuid,
  kind text,
  constraint hold_events_kind_check check (kind in ('a', 'b'))
);
alter table public.hold_events add constraint hold_events_outro_check check (id is not null);
create table public.tabela_sem_check (id uuid primary key);
alter table public.tabela_sem_check add constraint tabela_sem_check_manual check (id is not null);
create table public.outra (id uuid primary key, x text check (x <> ''));
create policy "p_leitura" on public.outra for select using (true);
create trigger t_audita after insert on public.outra for each row execute function public.registra();
create function public.registra() returns trigger language plpgsql as $$ begin return new; end $$;
create function helpers.limpa() returns void language sql as $$ select 1 $$;
`;

test('objeto citado no texto nao e orfao', () => {
  const objetos = [
    { tipo: 'tabela', nome: 'hold_events', tabela: null },
    { tipo: 'funcao', nome: 'public.registra', tabela: null },
    { tipo: 'funcao', nome: 'helpers.limpa', tabela: null },
    { tipo: 'policy', nome: 'p_leitura', tabela: 'outra' },
    { tipo: 'trigger', nome: 't_audita', tabela: 'outra' },
  ];
  assert.deepEqual(encontrarOrfaos(objetos, MIGRACOES), []);
});

test('objeto que nenhuma migration cria e orfao, com motivo', () => {
  const objetos = [
    { tipo: 'tabela', nome: 'nunca_criada', tabela: null },
    { tipo: 'funcao', nome: 'public.nunca_criada', tabela: null },
    { tipo: 'policy', nome: 'p_fantasma', tabela: 'outra' },
    { tipo: 'trigger', nome: 't_fantasma', tabela: 'outra' },
  ];
  const orfaos = encontrarOrfaos(objetos, MIGRACOES);
  assert.deepEqual(orfaos.map((o) => o.nome), ['nunca_criada', 'public.nunca_criada', 'p_fantasma', 't_fantasma']);
  assert.ok(orfaos.every((o) => o.motivo.startsWith('o nome nao aparece')));
});

test('CHECK inline so e orfao quando a tabela nao declara CHECK nenhum', () => {
  const objetos = [
    { tipo: 'check', nome: 'hold_events_kind_check', tabela: 'hold_events' },
    { tipo: 'check', nome: 'hold_events_outro_check', tabela: 'hold_events' },
    { tipo: 'check', nome: 'outra_x_check', tabela: 'outra' },
    // tabela sem CHECK inline no CREATE TABLE e nome do CHECK auto-gerado: orfao
    { tipo: 'check', nome: 'tabela_sem_check_id_check', tabela: 'tabela_sem_check' },
    // tabela que nao existe em nenhuma migration
    { tipo: 'check', nome: 'fantasma_x_check', tabela: 'fantasma' },
  ];
  const orfaos = encontrarOrfaos(objetos, MIGRACOES);
  assert.deepEqual(orfaos.map((o) => o.nome), ['tabela_sem_check_id_check', 'fantasma_x_check']);
  assert.match(orfaos[0].motivo, /nao declara CHECK/);
  assert.match(orfaos[1].motivo, /nao aparecem em nenhuma migration/);
});

test('CHECK de tabela com CHECK inline nunca vira orfao, mesmo com nome gerado', () => {
  // este era o falso positivo que obrigava a regra do bloco: 65 CHECKs inline no repo
  const objetos = [{ tipo: 'check', nome: 'qualquer_nome_gerado_check', tabela: 'outra' }];
  assert.deepEqual(encontrarOrfaos(objetos, MIGRACOES), []);
});

test('bloco de tabela acompanha parenteses internos', () => {
  const blocos = blocosDeTabela('create table public.t (x numeric(10,2), check (x > 0));');
  assert.match(blocos.get('t'), /check \(x > 0\)/);
});
test('policy com nome em portugues e espacos e provada por texto, nao por token', () => {
  const texto = 'create policy "Admin le execucoes de retencao" on public.retencao_execucoes for select using (true);';
  assert.deepEqual(encontrarOrfaos([{ tipo: 'policy', nome: 'Admin le execucoes de retencao', tabela: 'retencao_execucoes' }], texto), []);
  assert.equal(encontrarOrfaos([{ tipo: 'policy', nome: 'Admin apaga tudo', tabela: 'retencao_execucoes' }], texto).length, 1);
});