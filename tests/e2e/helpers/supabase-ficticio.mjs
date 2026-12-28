#!/usr/bin/env node
/**
 * Supabase de mentira para os testes de navegador: responde login, tabelas e funções com dados inventados.
 *
 * Existe para que nenhum teste alcance o projeto real. O repositório é público, e o que o teste vê sai em log e em
 * foto. Não prova regra de acesso nem banco: isso é dos testes em supabase/tests.
 *
 * O que não estiver semeado volta vazio, com o formato do PostgREST.
 */
import { createServer } from 'node:http';

const PORTA = Number(process.argv[2]);
const DOMINIO = '@ficticio.invalid';
const AGORA = Date.now();
const ha = (min) => new Date(AGORA - min * 60_000).toISOString();
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;

const USUARIO = {
  id: id(1), aud: 'authenticated', role: 'authenticated', email: `admin${DOMINIO}`,
  app_metadata: {}, user_metadata: { full_name: 'Admin Fictício' }, created_at: ha(10_000),
};
// Nomes longos de propósito: é com eles que a tela transborda no celular.
const CLIENTES = ['Cliente Fictício', 'Maria Aparecida Fictícia dos Santos Albuquerque', 'Comércio Fictício de Embalagens Personalizadas Ltda.'];
const ATENDENTES = ['Ana Fictícia', 'Bernardo Fictício de Vasconcelos'];
const LIGACOES = Array.from({ length: 12 }, (_, n) => ({
  id: id(100 + n), caller_name: CLIENTES[n % 3], caller_phone: `+55 11 90000-${String(n).padStart(4, '0')}`,
  agent_name: ATENDENTES[n % 2], status: ['completed', 'missed', 'completed', 'active'][n % 4], direction: n % 2 ? 'inbound' : 'outbound',
  started_at: ha(n * 47 + 3), ended_at: n % 4 === 3 ? null : ha(n * 47), duration_seconds: n * 61, created_at: ha(n * 47 + 3), tags: [],
}));

const TABELAS = {
  user_roles: [{ id: id(2), user_id: USUARIO.id, role: 'admin', is_active: true, expires_at: null }],
  user_profiles: [{ id: USUARIO.id, agent_id: id(10), full_name: 'Admin Fictício', role: 'admin', email: USUARIO.email, avatar_url: null }],
  agents: ATENDENTES.map((name, n) => ({
    id: id(10 + n), name, extension: String(901 + n), status: n ? 'offline' : 'available', department: 'Atendimento', email: null, avatar_url: null,
    colaborador_origem_id: null, created_at: ha(9_000), updated_at: ha(5),
  })),
  call_sessions: LIGACOES,
  contacts: CLIENTES.map((name, n) => ({ id: id(20 + n), name, phone: `+55 11 90000-${String(n).padStart(4, '0')}`, email: null, company: null, created_at: ha(8_000), updated_at: ha(5) })),
};
const FUNCOES = {
  get_call_history_with_summaries: LIGACOES,
  get_dashboard_stats: { totalCallsToday: 128, totalCallsChange: 12, avgCallDuration: 187, durationChange: -4, answeredRate: 86, rateChange: 3, activeAgents: 1, totalAgents: 2 },
  get_agents_with_active_calls: TABELAS.agents,
  get_call_volume_stats: Array.from({ length: 12 }, (_, n) => ({ hour: `${String(8 + n).padStart(2, '0')}:00`, incoming: (n * 7) % 13, outgoing: (n * 5) % 11 })),
  get_queue_stats: { waiting: 3, avgWaitTime: 42, longestWait: 118, abandoned: 1, serviceLevelPercent: 91 },
  is_admin: true,
  is_admin_or_supervisor: true,
  check_login_lockout: { locked: false, attempts: 0 },
  record_failed_login: { locked: false, attempts: 1 },
};

const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const sessao = () => {
  const exp = Math.floor(Date.now() / 1000) + 3600;
  return {
    access_token: `${b64({ alg: 'none', typ: 'JWT' })}.${b64({ sub: USUARIO.id, role: 'authenticated', aud: 'authenticated', email: USUARIO.email, aal: 'aal1', session_id: id(3), exp })}.ficticia`,
    refresh_token: 'ficticio', token_type: 'bearer', expires_in: 3600, expires_at: exp, user: USUARIO,
  };
};

function autenticacao(caminho, corpo) {
  if (caminho === '/auth/v1/token') {
    const valido = corpo.refresh_token || corpo.email?.endsWith(DOMINIO);
    return valido ? [200, sessao()] : [400, { code: 400, error_code: 'invalid_credentials', msg: 'Invalid login credentials' }];
  }
  if (caminho === '/auth/v1/user') return [200, USUARIO];
  return [200, {}];
}

/** O login entra pela função: mesma regra do Auth fictício, no formato de `login-attempt`. */
function login(corpo) {
  if (corpo.action !== 'login') return [200, { locked: false, attempts: 0 }];
  if (!corpo.email?.endsWith(DOMINIO)) return [401, { code: 'INVALID_CREDENTIALS', error: 'Email ou senha incorretos', locked: false, attempts: 1, remaining_attempts: 4 }];
  const { access_token, refresh_token } = sessao();
  return [200, { access_token, refresh_token }];
}

function tabela(nome, url, req) {
  if (req.method !== 'GET' && req.method !== 'HEAD') return [req.method === 'POST' ? 201 : 200, []];
  // Só o filtro de igualdade, que é o que as telas usam para achar a própria linha.
  const filtros = [...url.searchParams].filter(([, v]) => v.startsWith('eq.'));
  const linhas = (TABELAS[nome] ?? []).filter((l) => filtros.every(([c, v]) => !(c in l) || String(l[c]) === v.slice(3)));
  if (!req.headers.accept?.includes('vnd.pgrst.object')) return [200, linhas, `${linhas.length ? `0-${linhas.length - 1}` : '*'}/${linhas.length}`];
  return linhas.length === 1 ? [200, linhas[0]] : [406, { code: 'PGRST116', message: 'JSON object requested, multiple (or no) rows returned', details: null, hint: null }];
}

createServer(async (req, res) => {
  const url = new URL(req.url, 'http://localhost');
  const cors = {
    'access-control-allow-origin': '*', 'access-control-expose-headers': 'content-range',
    'access-control-allow-methods': 'GET,HEAD,POST,PATCH,PUT,DELETE,OPTIONS',
    'access-control-allow-headers': req.headers['access-control-request-headers'] ?? '*',
  };
  if (req.method === 'OPTIONS') return res.writeHead(204, cors).end();

  let texto = '';
  for await (const parte of req) texto += parte;
  let corpo = {};
  try { corpo = JSON.parse(texto || '{}'); } catch { /* envio que não é JSON (arquivo) */ }

  const [, familia, , nome, funcao] = url.pathname.split('/');
  const [status, saida, faixa] =
    familia === 'auth' ? autenticacao(url.pathname, corpo)
    : familia === 'rest' && nome === 'rpc' ? [200, FUNCOES[funcao] ?? null]
    : familia === 'rest' && nome ? tabela(nome, url, req)
    : familia === 'functions' && nome === 'login-attempt' ? login(corpo)
    : familia === 'functions' && nome === 'validate-ip' ? [200, { allowed: true }]
    : familia === 'functions' ? (req.headers.authorization ? [503, { code: 'UPSTREAM_UNAVAILABLE', error: 'Função fictícia' }] : [401, { code: 'UNAUTHORIZED', error: 'Não autorizado' }])
    : familia === 'storage' ? [200, []]
    : [200, {}];
  res.writeHead(status, { ...cors, 'content-type': 'application/json', ...(faixa ? { 'content-range': faixa } : {}) });
  res.end(req.method === 'HEAD' ? undefined : JSON.stringify(saida));
}).listen(PORTA, '127.0.0.1');
