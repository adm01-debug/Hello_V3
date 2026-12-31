import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { clientIpFromHeaders } from "../_shared/client-ip.ts";
import { checkRateLimitDB } from "../_shared/rate-limit.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { invalidJsonResponse, parseContract } from '../_shared/contract.ts';
import { RESPOSTA_GENERICA } from './email.ts';
import { RequestPasswordResetBodySchema } from './schema.ts';
import { chaveServico } from "../_shared/chaves.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = chaveServico()!;
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Endpoint publico (usuario deslogado precisa resetar). Sem rate limit, o
    // auth.admin.listUsers() abaixo podia ser martelado por anonimos.
    const rl = await checkRateLimitDB(clientIpFromHeaders(req.headers) ?? "0.0.0.0", "request-password-reset");
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({ code: "RATE_LIMITED", error: "Limite excedido, tente novamente em instantes." }),
        { status: 429, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } },
      );
    }

    // Corpo ausente, vazio ou que nao seja JSON precisa chegar no erro de contrato:
    // `req.json()` sem protecao jogava o pedido publico anonimo no catch generico (500).
    let payload: unknown;
    try {
      payload = await req.json();
    } catch {
      return invalidJsonResponse(buildCorsHeaders(req));
    }

    // Formato unico de falha de validacao (422 VALIDATION_ERROR) no lugar do
    // `{ code: "BAD_REQUEST" }` que esta edge falava. O formato antigo NAO era
    // exclusivo dela: medido em 25/12/2026,
    // `grep -rln 'code:\s*.BAD_REQUEST.' supabase/functions --include=index.ts`
    // devolve 49 arquivos — 48 outras edges ainda respondem assim
    // (approve-password-reset/index.ts:65, send-notification/index.ts:57,
    // enroll-voice/index.ts:46 e mais 45), e o 49o e este proprio comentario.
    // Esta e so a primeira migrada; a divida segue em aberto.
    const validado = parseContract(RequestPasswordResetBodySchema, payload, buildCorsHeaders(req));
    if (!validado.ok) return validado.response;
    const sanitizedEmail = validado.data.email;

    // Get IP address (validado como literal antes de gravar em auditoria)
    const clientIp = clientIpFromHeaders(req.headers);

    // Find user by email — `listUsers()` sem paginacao devolve 50 por pagina:
    // numa base maior o usuario existente nao era achado e o reset silenciava.
    let user: { id: string; email?: string } | undefined;
    const PER_PAGE = 1000;
    for (let page = 1; page <= 20 && !user; page++) {
      const { data: pageUsers, error: userError } = await supabase.auth.admin.listUsers({ page, perPage: PER_PAGE });

      if (userError) {
        console.error('Error listing users:', userError);
        return new Response(
          JSON.stringify(RESPOSTA_GENERICA),
          { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
        );
      }

      const lista = pageUsers?.users ?? [];
      const achado = lista.find(u => u.email?.toLowerCase() === sanitizedEmail);
      if (achado) user = achado;
      if (lista.length < PER_PAGE) break;
    }

    if (!user) {
      return new Response(
        JSON.stringify(RESPOSTA_GENERICA),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Check for existing pending request
    const { data: existingRequest } = await supabase
      .from('password_reset_requests')
      .select('*')
      .eq('user_email', sanitizedEmail)
      .eq('status', 'pending')
      .gt('expires_at', new Date().toISOString())
      .maybeSingle();

    if (existingRequest) {
      return new Response(
        JSON.stringify(RESPOSTA_GENERICA),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Create reset request
    const { error: insertError } = await supabase
      .from('password_reset_requests')
      .insert({
        user_id: user.id,
        user_email: sanitizedEmail,
        status: 'pending',
        ip_address: clientIp,
        user_agent: req.headers.get('user-agent'),
        expires_at: new Date(Date.now() + 24 * 60 * 60 * 1000).toISOString()
      });

    if (insertError) {
      console.error('Error creating reset request:', insertError);
      return new Response(
        JSON.stringify({ code: "INTERNAL_ERROR", error: 'Failed to create reset request' }),
        { status: 500, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Create security alert for admins
    const { error: alertError } = await supabase.from('security_alerts').insert({
      alert_type: 'password_reset_request',
      severity: 'info',
      title: 'Nova Solicitação de Reset de Senha',
      description: `Solicitação de redefinição de senha recebida. Aguardando aprovação.`,
      source_user_email: sanitizedEmail,
      source_user_id: user.id,
      trigger_data: {
        ip_address: clientIp,
        user_agent: req.headers.get('user-agent')
      }
    });
    // Best-effort: o pedido de reset ja existe; o alerta e aviso ao admin.
    if (alertError) console.error('request-password-reset: falha ao criar alerta de seguranca', alertError);

    return new Response(
      JSON.stringify(RESPOSTA_GENERICA),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in request-password-reset:', error);
    return internalErrorResponse(error, getCorrelationId(req), buildCorsHeaders(req), { fn: 'request-password-reset' });
  }
});
