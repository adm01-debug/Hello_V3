// Supabase falso SO em memoria: login devolve sessao com JWT sintatico (nao assina nada de verdade),
// tabelas respondem vazio com o formato do PostgREST. Nenhum dado real, nenhuma rede externa.
import { createServer } from 'node:http';
const PORTA = Number(process.argv[2] || 54398);
const id = (n) => `00000000-0000-4000-8000-${String(n).padStart(12, '0')}`;
const USUARIO = { id: id(1), aud: 'authenticated', role: 'authenticated', email: 'admin@ficticio.invalid', app_metadata: {}, user_metadata: { full_name: 'Admin Ficticio' }, created_at: new Date().toISOString() };
const b64 = (o) => Buffer.from(JSON.stringify(o)).toString('base64url');
const TOKEN = `${b64({ alg: 'HS256', typ: 'JWT' })}.${b64({ sub: USUARIO.id, email: USUARIO.email, role: 'authenticated', aud: 'authenticated', exp: Math.floor(Date.now() / 1000) + 7200 })}.ficticio`;
const SESS = { access_token: TOKEN, token_type: 'bearer', expires_in: 7200, expires_at: Math.floor(Date.now() / 1000) + 7200, refresh_token: 'ficticio-refresh', user: USUARIO };
const CAB = (extra = {}) => ({ 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS', 'Content-Type': 'application/json', ...extra });
let seq = 100;
const FILAS = [{ id: id(50), name: 'Fila Ficticia Geral', description: 'Fila de teste sem dado real', is_active: true, priority: 1, max_wait_time_seconds: 300, overflow_queue_id: null, created_at: new Date().toISOString() }];
createServer(async (req, res) => {
  const u = new URL(req.url, 'http://x');
  if (req.method === 'OPTIONS') { res.writeHead(204, CAB()); return res.end(); }
  const send = (code, body) => { res.writeHead(code, CAB()); res.end(body === undefined ? '' : JSON.stringify(body)); };
  try {
    if (u.pathname === '/saude') return send(200, { ok: true });
    if (u.pathname.startsWith('/auth/v1/token')) return send(200, SESS);
    if (u.pathname.startsWith('/auth/v1/user')) return send(200, USUARIO);
    if (u.pathname.startsWith('/auth/v1/logout')) return send(204);
    if (u.pathname.startsWith('/rest/v1/rpc/')) return send(200, null);
    if (u.pathname.startsWith('/rest/v1/')) {
      const t = u.pathname.split('/')[3];
      if (req.method === 'POST') { const b = await new Promise(r => { let d = ''; req.on('data', c => d += c); req.on('end', () => r(d)); }); try { const j = JSON.parse(b || '{}'); return send(201, Array.isArray(j) ? j : { ...j, id: j.id || id(++seq) }); } catch { return send(201, []); } }
      if (t === 'call_queues') return send(200, FILAS);
      if (t === 'queue_audio_prompts') return send(200, [{ id: id(51), name: 'Musica Ficticia de Espera', description: null, kind: 'moh', storage_path: 'moh/ficticia.mp3', mime_type: 'audio/mpeg', file_size_bytes: 12345, duration_seconds: 42, is_active: true, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }, { id: id(52), name: 'Saudacao Ficticia', description: null, kind: 'greeting', storage_path: 'greeting/ficticia.mp3', mime_type: 'audio/mpeg', file_size_bytes: 12345, duration_seconds: 15, is_active: false, created_at: new Date().toISOString(), updated_at: new Date().toISOString() }]);
      if (t === 'queue_skill_requirements') return send(200, [{ id: id(53), queue_name: 'Fila Ficticia Geral', skill_id: id(54), min_proficiency: 3, weight: 1 }, { id: id(55), queue_name: 'Fila Ficticia Geral', skill_id: id(56), min_proficiency: 2, weight: 2 }]);
      if (t === 'skills') return send(200, [{ id: id(54), name: 'Ingles Ficticio', category: 'Idioma' }, { id: id(56), name: 'Atendimento Ficticio', category: 'Suporte' }]);
      if (t === 'user_roles') return send(200, [{ id: id(2), user_id: USUARIO.id, role: 'admin', is_active: true, expires_at: null }]);
      if (t === 'user_profiles') return send(200, [{ id: USUARIO.id, full_name: 'Admin Ficticio', email: USUARIO.email, role: 'admin', avatar_url: null }]);
      return send(200, []);
    }
    if (u.pathname.startsWith('/storage/')) return send(200, []);
    if (u.pathname.startsWith('/functions/')) return send(200, {});
    return send(200, {});
  } catch (e) { return send(500, { message: 'falha do falso: ' + String(e && e.message) }); }
}).listen(PORTA, '127.0.0.1', () => console.log('ficticio em', PORTA));
