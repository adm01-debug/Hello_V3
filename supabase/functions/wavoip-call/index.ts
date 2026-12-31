// edge-stub-ok: NÃO implementa a API Wavoip — e não finge que implementa.
//
// Até 09/12/2026 os quatro `case` devolviam objetos fabricados (`connected: true`,
// `callId: wavoip-<timestamp>`, `status: 'ready'`) sem nenhum fetch. O softphone então
// pintava "conectado/chamando" sem chamada nenhuma existir: todo indicador de
// WhatsApp-Voz na tela era ficção. Achado do audit-edge-functions R9.
//
// O contrato da API externa não tem documentação no repositório e `WAVOIP_TOKEN` não
// existe em produção, então implementar exigiria inventar o protocolo. O que esta edge
// faz agora é responder a verdade: 501 NOT_IMPLEMENTED e a instrução de usar o
// softphone SIP, que é real. Quando houver provedor integrado, é aqui que ele é chamado.
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { chavePublica } from "../_shared/chaves.ts";

const NAO_IMPLEMENTADO =
  'Chamada por WhatsApp-Voz não está implementada neste sistema: nenhum provedor foi integrado. Use o softphone SIP.';


serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Verify authentication
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseAnonKey = chavePublica()!;
    const supabase = createClient(supabaseUrl, supabaseAnonKey, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user }, error: authError } = await supabase.auth.getUser();
    if (authError || !user) {
      return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'Não autorizado' }), {
        status: 401,
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
      });
    }

    // Não há provedor integrado: responder 501 é o contrato honesto, com ou sem
    // `WAVOIP_TOKEN` configurado. Antes esta checagem devolvia 503 e, quando o token
    // existia, caía num switch que fabricava `connected: true` — o pior dos dois mundos.
    return new Response(
      JSON.stringify({ success: false, code: 'NOT_IMPLEMENTED', error: NAO_IMPLEMENTADO }),
      { status: 501, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error) {
    console.error('Wavoip error:', error);
    return new Response(
      JSON.stringify({ success: false, error: 'Erro interno' }),
      { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
