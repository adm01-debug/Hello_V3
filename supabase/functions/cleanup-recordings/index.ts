// Desativada de proposito.
//
// Ate 14/12/2026 esta edge apagava a gravacao (arquivo e linha) 180 dias depois da ligacao, por
// cron ou por um administrador. A regra do dono mudou: nenhuma gravacao se apaga, nunca. O cron
// saiu em 20261215160000_auditoria_guardada_para_sempre.sql; faltava a chamada manual, que ainda
// funcionava. As ligacoes antigas trazidas do sistema anterior ja nascem com mais de 180 dias:
// uma unica chamada levaria todas.
//
// A function continua publicada so para responder isto a quem ainda a chame.
import { buildCorsHeaders } from '../_shared/cors.ts';
import { createErrorResponse } from '../_shared/validator.ts';

export function handler(req: Request): Response {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response('ok', { headers: cors });
  return createErrorResponse(
    'Gravação de ligação não se apaga (regra do dono)',
    'DESATIVADA',
    undefined,
    410,
    cors,
  );
}

if (import.meta.main) Deno.serve(handler);
