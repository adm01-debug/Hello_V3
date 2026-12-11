import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { ApprovePasswordResetBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { decidirPedido, marcarExpirado, resolverSiteUrl, urlResetSenha } from "./regra.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!;
    const supabaseAnon = Deno.env.get('SUPABASE_ANON_KEY')!;
    // Destino do link de recuperacao. Derivar de SUPABASE_URL produzia
    // `*.lovable.app` (dominio da plataforma de origem), que nao e a producao:
    // o usuario caia em pagina inexistente e nao trocava a senha.
    const siteUrl = resolverSiteUrl(() => Deno.env.get('APP_SITE_URL'));
    
    // Get the authorization header to identify the admin
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) {
      return new Response(
        JSON.stringify({ code: "UNAUTHORIZED", error: 'Authorization required' }),
        { status: 401, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // SEC-002 FIX: Use user client for auth AND admin check (not service role)
    const userClient = createClient(supabaseUrl, supabaseAnon, {
      global: { headers: { Authorization: authHeader } }
    });

    const { data: { user: adminUser }, error: userError } = await userClient.auth.getUser();
    if (userError || !adminUser) {
      return new Response(
        JSON.stringify({ code: "UNAUTHORIZED", error: 'Invalid user session' }),
        { status: 401, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Create service client for admin operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // SEC-002 FIX: checa o papel pela fonte de verdade (user_roles), com
    // precedencia e respeitando is_active/expires_at via is_admin_user().
    const { data: isAdmin } = await supabase.rpc('is_admin_user', { _user_id: adminUser.id });

    if (!isAdmin) {
      return new Response(
        JSON.stringify({ code: "FORBIDDEN", error: 'Admin privileges required' }),
        { status: 403, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    const validation = await validateBody(req, ApprovePasswordResetBodySchema, buildCorsHeaders(req), { endpoint: 'approve-password-reset' });
    if (validation.errorResponse) return validation.errorResponse;
    const body = validation.data!;
    const { requestId, action } = body;

    if (!requestId || action !== 'approve') {
      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: 'Invalid request' }),
        { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Get the reset request
    const { data: resetRequest, error: fetchError } = await supabase
      .from('password_reset_requests')
      .select('*')
      .eq('id', requestId)
      .single();

    const acao = decidirPedido(fetchError ? null : resetRequest);

    if (acao === 'nao_encontrado') {
      return new Response(
        JSON.stringify({ code: "NOT_FOUND", error: 'Reset request not found' }),
        { status: 404, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (acao === 'ja_processado') {
      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: 'Request already processed' }),
        { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (marcarExpirado(acao)) {
      const { error: expireErr } = await supabase
        .from('password_reset_requests')
        .update({ status: 'expired' })
        .eq('id', requestId);
      if (expireErr) console.error('approve-password-reset: falha ao marcar pedido como expirado', expireErr);

      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: 'Request has expired' }),
        { status: 400, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Generate password reset link
    const { data: linkData, error: linkError } = await supabase.auth.admin.generateLink({
      type: 'recovery',
      email: resetRequest.user_email,
      options: {
        redirectTo: urlResetSenha(siteUrl)
      }
    });

    if (linkError) {
      console.error('Error generating reset link:', linkError);
      return internalErrorResponse(linkError, getCorrelationId(req), buildCorsHeaders(req), { edge: 'approve-password-reset' });
    }

    // Update request status
    const { error: approveErr } = await supabase
      .from('password_reset_requests')
      .update({
        status: 'approved',
        reviewed_at: new Date().toISOString(),
        reviewed_by: adminUser.id,
        reviewer_email: adminUser.email
      })
      .eq('id', requestId);
    if (approveErr) {
      // Essencial: sem isso o pedido continua pendente e o painel mente sobre a aprovacao.
      console.error('approve-password-reset: falha ao aprovar o pedido', approveErr);
      return internalErrorResponse(approveErr, getCorrelationId(req), buildCorsHeaders(req), { edge: 'approve-password-reset' });
    }

    // Log audit event
    const { error: auditErr } = await supabase.from('audit_logs').insert({
      user_id: adminUser.id,
      user_email: adminUser.email,
      action: 'password_reset_approved',
      resource_type: 'password_reset_request',
      resource_id: requestId,
      details: {
        target_user_email: resetRequest.user_email,
        target_user_id: resetRequest.user_id
      }
    });
    if (auditErr) console.error('approve-password-reset: falha ao auditar aprovacao', auditErr);
    return new Response(
      JSON.stringify({
        success: true,
        message: 'Pedido aprovado e link de redefinição gerado'
      }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in approve-password-reset:', error);
    return internalErrorResponse(error, getCorrelationId(req), buildCorsHeaders(req), { fn: 'approve-password-reset' });
  }
});
