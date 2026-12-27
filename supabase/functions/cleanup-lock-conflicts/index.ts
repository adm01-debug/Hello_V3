// Desativada de proposito: conflito de edicao e registro e nao se apaga (regra do dono, 12/2026).
//
// Apagava os conflitos com mais de 90 dias. O agendamento foi pausado em
// 20261227020000_registros_nao_se_apagam.sql; com esta versao, nenhuma chamada apaga.
// A function continua publicada so para responder isto a quem ainda a chame.
import { buildCorsHeaders } from '../_shared/cors.ts';
import { createErrorResponse } from '../_shared/validator.ts';

export function handler(req: Request): Response {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  return createErrorResponse('Registro de conflito não se apaga (regra do dono)', 'DESATIVADA', undefined, 410, cors);
}

if (import.meta.main) Deno.serve(handler);
