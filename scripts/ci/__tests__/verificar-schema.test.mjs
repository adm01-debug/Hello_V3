import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { avaliar, montarRelatorio, migrationsForaDoManifesto } from '../verificar-schema.mjs';

const manifesto = JSON.parse(readFileSync('supabase/migrations/manifest.json', 'utf8'));

test('objeto existe -> presente', () => {
  assert.equal(avaliar({ tipo: 'funcao', nome: 'f' }, [{ existe: true }]), true);
  assert.equal(avaliar({ tipo: 'funcao', nome: 'f' }, [{ existe: false }]), false);
  assert.equal(avaliar({ tipo: 'funcao', nome: 'f' }, []), false);
});

test('constraint so vale se a definicao contem os valores exigidos', () => {
  const c = { tipo: 'constraint', tabela: 't', nome: 'c', exigeTexto: ['suggested'] };
  assert.equal(avaliar(c, [{ definicao: "CHECK (outcome = ANY (ARRAY['applied','suggested']))" }]), true);
  assert.equal(avaliar(c, [{ definicao: "CHECK (outcome = ANY (ARRAY['applied','auto_applied']))" }]), false);
  assert.equal(avaliar(c, [{ definicao: '' }]), false);
});

test('migration com objeto ausente vira veredito ausente e lista o objeto', () => {
  const m = { migrations: [{ arquivo: '20260101000000_x.sql', objetos: [{ tipo: 'tabela', nome: 'x' }] }] };
  const rel = montarRelatorio(m, { '20260101000000_x.sql': { 'tabela::x': [{ existe: false }] } });
  assert.equal(rel.migrations[0].veredito, 'ausente');
  assert.deepEqual(rel.migrations[0].objetos.map((o) => o.presente), [false]);
  assert.equal(rel.resumo.ausentes, 1);
});

test('migration sem objeto conferivel nao conta como falha', () => {
  const rel = montarRelatorio({ migrations: [{ arquivo: '20260101000000_y.sql', objetos: [] }] }, {});
  assert.equal(rel.migrations[0].veredito, 'sem-objeto');
  assert.equal(rel.resumo.ausentes, 0);
});

test('migration do repo sem entrada no manifesto e acusada', () => {
  const fora = migrationsForaDoManifesto(manifesto, ['20261128170000_hold_time_from_events.sql', '20990101000000_nova.sql']);
  assert.deepEqual(fora, ['20990101000000']);
  assert.deepEqual(migrationsForaDoManifesto(manifesto, ['20261128170000_hold_time_from_events.sql']), []);
});

test('indice e policy sao conferidos pelo `existe`, como os demais tipos', () => {
  assert.equal(avaliar({ tipo: 'indice', tabela: 't', nome: 'idx_t' }, [{ existe: true }]), true);
  assert.equal(avaliar({ tipo: 'indice', tabela: 't', nome: 'idx_t' }, [{ existe: false }]), false);
  assert.equal(avaliar({ tipo: 'policy', tabela: 't', nome: 'p' }, [{ existe: true }]), true);
  assert.equal(avaliar({ tipo: 'policy', tabela: 't', nome: 'p' }, [{ existe: false }]), false);
});

test('o manifesto so usa tipos que o script sabe conferir', () => {
  const aceitos = new Set(['funcao', 'tabela', 'coluna', 'trigger', 'constraint', 'cron', 'indice', 'policy']);
  for (const m of manifesto.migrations) {
    for (const o of m.objetos) {
      assert.ok(aceitos.has(o.tipo), `${m.arquivo}: tipo "${o.tipo}" nao conferivel`);
      assert.ok(o.nome && typeof o.nome === 'string', `${m.arquivo}: objeto sem nome`);
      if (['coluna', 'indice', 'policy', 'constraint'].includes(o.tipo)) {
        assert.ok(o.tabela, `${m.arquivo}: ${o.tipo} ${o.nome} sem tabela`);
      }
    }
  }
});

test('o manifesto cobre as 10 migrations recentes que a medicao listou', () => {
  const cobertos = new Set(manifesto.migrations.map((m) => m.arquivo.slice(0, 14)));
  for (const ts of manifesto.medicao20261204.recentesForaDoLedger) {
    assert.ok(cobertos.has(ts), `${ts} sem entrada no manifesto`);
  }
});
