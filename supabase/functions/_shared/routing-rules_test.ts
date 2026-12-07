import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  matchRoutingRules,
  recordRuleMatch,
  ruleChannelMatches,
  ruleMatches,
  type RoutingContext,
  type RoutingRuleRow,
} from './routing-rules.ts';

function ctx(overrides: Partial<RoutingContext> = {}): RoutingContext {
  return { channel: 'whatsapp', subject: 'Pedido 123', message: 'Quero brindes', ...overrides };
}

function rule(overrides: Partial<RoutingRuleRow> = {}): RoutingRuleRow {
  return {
    id: 'r1',
    name: 'Regra',
    channel: 'all',
    conditions: [],
    actions: [{ action: 'assign', value: 'Ana' }],
    priority: 100,
    is_active: true,
    match_count: 0,
    ...overrides,
  };
}

Deno.test('regra sem condicao casa com o canal e aplica a acao', () => {
  const d = matchRoutingRules([rule()], ctx());
  assertEquals(d.ruleId, 'r1');
  assertEquals(d.agentName, 'Ana');
});

Deno.test('canal da regra filtra: e-mail nao pega regra de whatsapp', () => {
  const r = rule({ channel: 'whatsapp' });
  assert(ruleChannelMatches(r, 'whatsapp'));
  assertEquals(ruleChannelMatches(r, 'email'), false);
  assertEquals(ruleMatches(r, ctx({ channel: 'email' })), false);
  assertEquals(matchRoutingRules([r], ctx({ channel: 'email' })).ruleId, null);
});

Deno.test('canal nulo ou "all" vale para todos', () => {
  assert(ruleChannelMatches(rule({ channel: null }), 'sms'));
  assert(ruleChannelMatches(rule({ channel: 'all' }), 'voice'));
});

Deno.test('condicao contains em tags do contato (caso do placeholder do painel)', () => {
  const r = rule({ conditions: [{ field: 'tags', op: 'contains', value: 'vip' }] });
  assertEquals(ruleMatches(r, ctx({ contactTags: ['VIP', 'atacado'] })), true);
  assertEquals(ruleMatches(r, ctx({ contactTags: ['atacado'] })), false);
  assertEquals(ruleMatches(r, ctx({ contactTags: null })), false);
});

Deno.test('condicoes sao AND: uma que falha derruba a regra', () => {
  const r = rule({
    conditions: [
      { field: 'contact_email', op: 'ends_with', value: '@promo.com.br' },
      { field: 'subject', op: 'contains', value: 'pedido' },
    ],
  });
  assertEquals(ruleMatches(r, ctx({ contactEmail: 'comprador@promo.com.br' })), true);
  assertEquals(ruleMatches(r, ctx({ contactEmail: 'comprador@gmail.com' })), false);
});

Deno.test('campo desconhecido nao casa com todo mundo', () => {
  const r = rule({ conditions: [{ field: 'campo_que_nao_existe', op: 'contains', value: 'x' }] });
  assertEquals(ruleMatches(r, ctx()), false);
});

Deno.test('JSON em texto (o painel grava string antes de salvar) e interpretado', () => {
  const r = rule({
    conditions: '[{"field":"subject","op":"contains","value":"pedido"}]' as unknown as unknown[],
    actions: '[{"action":"set_priority","value":"high"}]' as unknown as unknown[],
  });
  const d = matchRoutingRules([r], ctx());
  assertEquals(d.ruleId, 'r1');
  assertEquals(d.priority, 'high');
});

Deno.test('prioridade menor vence', () => {
  const d = matchRoutingRules(
    [
      rule({ id: 'baixa', priority: 200, actions: [{ action: 'assign', value: 'Bruno' }] }),
      rule({ id: 'alta', priority: 10, actions: [{ action: 'assign', value: 'Ana' }] }),
    ],
    ctx(),
  );
  assertEquals(d.ruleId, 'alta');
  assertEquals(d.agentName, 'Ana');
});

Deno.test('regra inativa e ignorada e o fallback volta nulo', () => {
  const d = matchRoutingRules([rule({ is_active: false })], ctx());
  assertEquals(d.ruleId, null);
  assertEquals(d.agentName, null);
  assertEquals(d.tags, []);
});

Deno.test('acoes aplicam prioridade, tag e status; valor invalido e descartado', () => {
  const d = matchRoutingRules(
    [
      rule({
        actions: [
          { action: 'assign', value: 'Ana' },
          { action: 'set_priority', value: 'URGENTE' },
          { action: 'add_tag', value: 'VIP' },
          { action: 'add_tag', value: 'vip' },
          { action: 'set_status', value: 'pending' },
        ],
      }),
    ],
    ctx(),
  );
  assertEquals(d.priority, null);
  assertEquals(d.tags, ['vip']);
  assertEquals(d.status, 'pending');
});

Deno.test('matchRoutingRules nao muta a lista recebida', () => {
  const rules = [rule({ priority: 200 }), rule({ id: 'r2', priority: 10 })];
  matchRoutingRules(rules, ctx());
  assertEquals(rules[0].id, 'r1');
  assertEquals(rules[1].priority, 10);
});

Deno.test('recordRuleMatch incrementa o contador e nunca lanca', async () => {
  const calls: Record<string, unknown>[] = [];
  const client = {
    from(table: string) {
      assertEquals(table, 'routing_rules');
      return {
        update(values: Record<string, unknown>) {
          calls.push(values);
          return {
            eq(column: string, value: string) {
              assertEquals(column, 'id');
              assertEquals(value, 'r1');
              return Promise.resolve({ error: null });
            },
          };
        },
      };
    },
  };
  await recordRuleMatch(client, {
    ruleId: 'r1',
    ruleName: 'Regra',
    ruleMatchCount: 7,
    agentName: 'Ana',
    priority: null,
    tags: [],
    status: null,
  });
  assertEquals(calls[0].match_count, 8);

  const broken = {
    from() {
      throw new Error('banco fora');
    },
  };
  await recordRuleMatch(broken as never, {
    ruleId: 'r1',
    ruleName: 'Regra',
    ruleMatchCount: 0,
    agentName: null,
    priority: null,
    tags: [],
    status: null,
  });
});
