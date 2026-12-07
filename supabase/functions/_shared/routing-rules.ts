/**
 * Roteamento declarativo por `routing_rules`.
 *
 * A tabela e o painel "Regras de Roteamento" existiam desde a etapa 006, mas
 * nenhuma entrada usava as regras: WhatsApp, e-mail e chat sorteavam por
 * "agente com menos conversas". O formulario grava `conditions` e `actions`
 * como JSON livre; este modulo e o interpretador que da sentido a esse JSON.
 *
 * Condicoes sao AND: todas precisam bater para a regra valer. Vence a de menor
 * `priority` (100 = padrao). Campo desconhecido derruba a condicao - regra com
 * erro de digitacao nao pode casar com todo mundo.
 */

export type ConversationChannel = 'voice' | 'whatsapp' | 'email' | 'chat' | 'sms';
export type ConversationPriority = 'low' | 'normal' | 'high' | 'urgent';
export type ConversationStatus = 'open' | 'pending' | 'snoozed';

export interface RoutingRuleRow {
  id: string;
  name: string;
  channel: string | null;
  conditions: unknown;
  actions: unknown;
  priority?: number | null;
  is_active?: boolean | null;
  match_count?: number | null;
}

export interface RoutingContext {
  channel: ConversationChannel;
  subject?: string | null;
  message?: string | null;
  from?: string | null;
  contactName?: string | null;
  contactEmail?: string | null;
  contactPhone?: string | null;
  contactTags?: string[] | null;
  conversationTags?: string[] | null;
  priority?: string | null;
}

export interface RoutingDecision {
  ruleId: string | null;
  ruleName: string | null;
  ruleMatchCount: number;
  agentName: string | null;
  priority: ConversationPriority | null;
  tags: string[];
  status: ConversationStatus | null;
}

const PRIORITIES: ConversationPriority[] = ['low', 'normal', 'high', 'urgent'];
const STATUSES: ConversationStatus[] = ['open', 'pending', 'snoozed'];

const EMPTY: RoutingDecision = {
  ruleId: null,
  ruleName: null,
  ruleMatchCount: 0,
  agentName: null,
  priority: null,
  tags: [],
  status: null,
};

function asArray(value: unknown): unknown[] {
  if (Array.isArray(value)) return value;
  if (typeof value === 'string') {
    try {
      const parsed = JSON.parse(value);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  }
  return [];
}

function text(value: unknown): string {
  if (value === null || value === undefined) return '';
  return String(value).trim().toLowerCase();
}

function fieldValue(field: string, ctx: RoutingContext): { known: boolean; value: unknown } {
  switch (text(field)) {
    case 'channel':
      return { known: true, value: ctx.channel };
    case 'subject':
      return { known: true, value: ctx.subject };
    case 'message':
    case 'body':
      return { known: true, value: ctx.message };
    case 'from':
      return { known: true, value: ctx.from };
    case 'contact_name':
      return { known: true, value: ctx.contactName };
    case 'contact_email':
    case 'email':
      return { known: true, value: ctx.contactEmail };
    case 'contact_phone':
    case 'phone':
      return { known: true, value: ctx.contactPhone };
    case 'contact_tags':
    case 'tags':
      return { known: true, value: ctx.contactTags ?? [] };
    case 'conversation_tags':
      return { known: true, value: ctx.conversationTags ?? [] };
    case 'priority':
      return { known: true, value: ctx.priority };
    default:
      return { known: false, value: null };
  }
}

function listOf(value: unknown): string[] {
  if (Array.isArray(value)) return value.map((v) => text(v));
  const single = text(value);
  return single ? [single] : [];
}

function conditionMatches(condition: unknown, ctx: RoutingContext): boolean {
  if (!condition || typeof condition !== 'object') return false;
  const c = condition as { field?: unknown; op?: unknown; value?: unknown };
  const op = text(c.op) || 'equals';
  const { known, value } = fieldValue(String(c.field ?? ''), ctx);
  if (!known) return false;

  const actualList = Array.isArray(value) ? value.map((v) => text(v)) : [];
  const actual = Array.isArray(value) ? actualList.join(' ') : text(value);
  const expected = text(c.value);

  switch (op) {
    case 'exists':
      return Array.isArray(value) ? value.length > 0 : actual.length > 0;
    case 'equals':
      return Array.isArray(value) ? actualList.includes(expected) : actual === expected;
    case 'not_equals':
      return Array.isArray(value) ? !actualList.includes(expected) : actual !== expected;
    case 'contains':
      return Array.isArray(value) ? actualList.some((v) => v.includes(expected)) : actual.includes(expected);
    case 'not_contains':
      return Array.isArray(value) ? !actualList.some((v) => v.includes(expected)) : !actual.includes(expected);
    case 'starts_with':
      return actual.startsWith(expected);
    case 'ends_with':
      return actual.endsWith(expected);
    case 'in': {
      const options = listOf(c.value);
      return Array.isArray(value) ? actualList.some((v) => options.includes(v)) : options.includes(actual);
    }
    case 'regex': {
      if (!c.value) return false;
      try {
        return new RegExp(String(c.value), 'i').test(Array.isArray(value) ? actualList.join(' ') : String(value ?? ''));
      } catch {
        return false;
      }
    }
    case 'gt':
    case 'lt': {
      const left = Number(actual);
      const right = Number(expected);
      if (!Number.isFinite(left) || !Number.isFinite(right)) return false;
      return op === 'gt' ? left > right : left < right;
    }
    default:
      return false;
  }
}

export function ruleChannelMatches(rule: RoutingRuleRow, channel: ConversationChannel): boolean {
  const ruleChannel = text(rule.channel);
  if (!ruleChannel || ruleChannel === 'all') return true;
  return ruleChannel === channel;
}

export function ruleMatches(rule: RoutingRuleRow, ctx: RoutingContext): boolean {
  if (rule.is_active === false) return false;
  if (!ruleChannelMatches(rule, ctx.channel)) return false;
  const conditions = asArray(rule.conditions);
  if (conditions.length === 0) return true;
  return conditions.every((condition) => conditionMatches(condition, ctx));
}

function applyActions(actions: unknown, decision: RoutingDecision): RoutingDecision {
  for (const raw of asArray(actions)) {
    if (!raw || typeof raw !== 'object') continue;
    const action = raw as { action?: unknown; value?: unknown };
    const value = typeof action.value === 'string' ? action.value.trim() : action.value;
    switch (text(action.action)) {
      case 'assign': {
        const agent = typeof value === 'string' ? value : '';
        if (agent) decision.agentName = agent;
        break;
      }
      case 'set_priority': {
        const priority = text(value) as ConversationPriority;
        if (PRIORITIES.includes(priority)) decision.priority = priority;
        break;
      }
      case 'add_tag': {
        const tag = text(value);
        if (tag && !decision.tags.includes(tag)) decision.tags.push(tag);
        break;
      }
      case 'set_status': {
        const status = text(value) as ConversationStatus;
        if (STATUSES.includes(status)) decision.status = status;
        break;
      }
      default:
        break;
    }
  }
  return decision;
}

/** Primeira regra que casa (menor `priority` vence) com as acoes ja aplicadas. */
export function matchRoutingRules(rules: RoutingRuleRow[], ctx: RoutingContext): RoutingDecision {
  const ordered = [...(rules ?? [])]
    .filter((rule) => rule && typeof rule === 'object' && rule.id)
    .sort((a, b) => {
      const pa = typeof a.priority === 'number' ? a.priority : 100;
      const pb = typeof b.priority === 'number' ? b.priority : 100;
      if (pa !== pb) return pa - pb;
      return String(a.name ?? '').localeCompare(String(b.name ?? ''));
    });

  for (const rule of ordered) {
    if (!ruleMatches(rule, ctx)) continue;
    const decision = applyActions(rule.actions, {
      ...EMPTY,
      tags: [],
      ruleId: rule.id,
      ruleName: rule.name ?? null,
      ruleMatchCount: typeof rule.match_count === 'number' ? rule.match_count : 0,
    });
    return decision;
  }

  return { ...EMPTY, tags: [] };
}

interface MatchRecorderClient {
  from(table: string): {
    update(values: Record<string, unknown>): {
      eq(column: string, value: string): PromiseLike<{ error: { message?: string } | null }>;
    };
  };
}

/**
 * Contador do painel ("Matches") e best-effort: falhar aqui nunca pode impedir a
 * conversa de nascer.
 */
export async function recordRuleMatch(
  client: MatchRecorderClient,
  decision: RoutingDecision,
): Promise<void> {
  if (!decision.ruleId) return;
  try {
    const { error } = await client
      .from('routing_rules')
      .update({ match_count: decision.ruleMatchCount + 1, last_matched_at: new Date().toISOString() })
      .eq('id', decision.ruleId);
    if (error) console.error('routing-rules: falha ao registrar match', error.message);
  } catch (err) {
    console.error('routing-rules: excecao ao registrar match', err);
  }
}
