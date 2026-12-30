// Desativada de proposito: gravacao de ligacao nao se apaga (regra do dono, 12/2026).
//
// Aplicava a antiga retencao de 180 dias. O cron ja tinha saido em
// 20261215160000_auditoria_guardada_para_sempre.sql; com esta versao, nenhuma chamada apaga.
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
