import { assertEquals, assert } from 'https://deno.land/std@0.224.0/assert/mod.ts';
import {
  loadAgentSkills,
  matchRoutingRules,
  pickAgent,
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
    requiredSkills: [],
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
    requiredSkills: [],
  });
});

Deno.test('require_skill aceita texto, texto com nota e objeto', () => {
  const d = matchRoutingRules(
    [rule({
      actions: [
        { action: 'require_skill', value: 'Orcamentos' },
        { action: 'require_skill', value: 'Grafica:4' },
        { action: 'require_skill', value: { skill: 'Logistica', min_proficiency: 2 } },
        { action: 'require_skill', value: '   ' },
      ],
    })],
    ctx(),
  );
  assertEquals(d.requiredSkills, [
    { name: 'Orcamentos', minProficiency: 1 },
    { name: 'Grafica', minProficiency: 4 },
    { name: 'Logistica', minProficiency: 2 },
  ]);
});

Deno.test('nota de skill fora da faixa e presa entre 1 e 5', () => {
  const d = matchRoutingRules(
    [rule({ actions: [{ action: 'require_skill', value: 'Grafica:9' }, { action: 'require_skill', value: 'Laser:0' }] })],
    ctx(),
  );
  assertEquals(d.requiredSkills.map((s) => s.minProficiency), [5, 1]);
});

Deno.test('pickAgent: sem exigencias escolhe quem tem menos conversas', () => {
  const r = pickAgent(
    [{ name: 'Ana', activeConversations: 4 }, { name: 'Bruno', activeConversations: 1 }],
    [],
    [],
  );
  assertEquals(r.agentName, 'Bruno');
  assertEquals(r.qualifiedCount, 2);
});

Deno.test('pickAgent: agente sem a skill fica de fora', () => {
  const r = pickAgent(
    [{ name: 'Ana', activeConversations: 0 }, { name: 'Bruno', activeConversations: 5 }],
    [{ name: 'Grafica', minProficiency: 3 }],
    [{ agentName: 'Bruno', skillName: 'grafica', proficiency: 3 }],
  );
  assertEquals(r.agentName, 'Bruno');
  assertEquals(r.qualifiedCount, 1);
});

Deno.test('pickAgent: nota abaixo do minimo nao habilita; varias skills sao AND', () => {
  const skills = [
    { agentName: 'Ana', skillName: 'Grafica', proficiency: 5 },
    { agentName: 'Ana', skillName: 'Laser', proficiency: 2 },
    { agentName: 'Bruno', skillName: 'Grafica', proficiency: 4 },
  ];
  const exigencia = [{ name: 'Grafica', minProficiency: 3 }, { name: 'Laser', minProficiency: 3 }];
  assertEquals(pickAgent([{ name: 'Ana', activeConversations: 0 }], exigencia, skills).agentName, null);
  assertEquals(pickAgent([{ name: 'Bruno', activeConversations: 0 }], exigencia, skills).agentName, null);
  const r = pickAgent(
    [{ name: 'Ana', activeConversations: 0 }, { name: 'Bruno', activeConversations: 0 }],
    exigencia,
    skills,
  );
  assertEquals(r.agentName, null);
  assertEquals(r.qualifiedCount, 0);
});

Deno.test('pickAgent: ninguem habilitado devolve nulo para o chamador cair no fallback', () => {
  const r = pickAgent([{ name: 'Ana', activeConversations: 0 }], [{ name: 'Grafica', minProficiency: 3 }], []);
  assertEquals(r.agentName, null);
  assertEquals(r.qualifiedCount, 0);
});

Deno.test('pickAgent: lista vazia de candidatos nao quebra', () => {
  assertEquals(pickAgent([], [{ name: 'X', minProficiency: 1 }], []).agentName, null);
});

Deno.test('loadAgentSkills junta nome da skill com a nota do agente', async () => {
  const client = {
    from(table: string) {
      const rows = table === 'skills'
        ? [{ id: 's1', name: 'Grafica' }]
        : [{ agent_name: 'Ana', skill_id: 's1', proficiency: 4 }, { agent_name: 'Bet', skill_id: 'desconhecida', proficiency: 5 }];
      return { select: () => Promise.resolve({ data: rows, error: null }) };
    },
  };
  const skills = await loadAgentSkills(client);
  assertEquals(skills.length, 1);
  assertEquals(skills[0], { agentName: 'Ana', skillName: 'Grafica', proficiency: 4 });
});

Deno.test('loadAgentSkills devolve lista vazia em erro ou excecao', async () => {
  const falha = {
    from() {
      return { select: () => Promise.resolve({ data: null, error: { message: 'sem permissao' } }) };
    },
  };
  assertEquals(await loadAgentSkills(falha), []);
  const quebra = { from() { throw new Error('banco fora'); } };
  assertEquals(await loadAgentSkills(quebra as never), []);
});
