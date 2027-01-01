import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { ApprovePasswordResetBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { decidirPedido, marcarExpirado, resolverSiteUrl, urlResetSenha } from "./regra.ts";
import { requireRole } from "../_shared/auth.ts";
import { chaveServico } from "../_shared/chaves.ts";

// Corpo separado de `index.ts` so para ser testavel: `index.ts` chama
// `Deno.serve` no topo do modulo, entao importa-lo em teste subiria uma porta.
export async function handler(req: Request): Promise<Response> {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = chaveServico()!;
    // Destino do link de recuperacao. Derivar de SUPABASE_URL produzia
    // `*.lovable.app` (dominio da plataforma de origem), que nao e a producao:
    // o usuario caia em pagina inexistente e nao trocava a senha.
    const siteUrl = resolverSiteUrl(() => Deno.env.get('APP_SITE_URL'));
    
    // E196: so administradores aprovam a troca de senha, pela fonte unica de
    // papel (get_user_role honra is_active/expires_at).
    const acesso = await requireRole(req, ['admin']);
    if (acesso instanceof Response) return acesso;

    // Create service client for admin operations
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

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

    // AUT-4: gerar o link com `generateLink` nao ENTREGA nada — o `action_link`
    // voltava na resposta HTTP e o pedido era marcado como aprovado sem e-mail
    // sair. `resetPasswordForEmail` entrega por e-mail (o Auth usa o template
    // de recuperacao); o link nunca volta no corpo da resposta.
    const { error: envioError } = await supabase.auth.resetPasswordForEmail(
      resetRequest.user_email,
      { redirectTo: urlResetSenha(siteUrl) }
    );

    if (envioError) {
      // O pedido continua `pending`: a tela mostra o erro e o admin tenta de
      // novo. Marcar como aprovado aqui faria o painel mentir sobre a entrega.
      // 502 com mensagem propria (o `errors.internal` do supabase-js tambem tem
      // `.message`, entao a tela saberia exibir), sem expor o detalhe do Auth.
      console.error('approve-password-reset: falha ao enviar o e-mail de redefinicao', envioError);
      const correlationId = getCorrelationId(req);
      return new Response(
        JSON.stringify({
          code: 'EMAIL_NAO_ENVIADO',
          message: 'Nao foi possivel enviar o e-mail de redefinicao. O pedido continua pendente; tente de novo.',
          correlation_id: correlationId,
        }),
        { status: 502, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json', 'x-correlation-id': correlationId } }
      );
    }

    // Update request status
    const { error: approveErr } = await supabase
      .from('password_reset_requests')
      .update({
        status: 'approved',
        reviewed_at: new Date().toISOString(),
        reviewed_by: acesso.user.id,
        reviewer_email: acesso.user.email
      })
      .eq('id', requestId);
    if (approveErr) {
      // Essencial: sem isso o pedido continua pendente e o painel mente sobre a aprovacao.
      console.error('approve-password-reset: falha ao aprovar o pedido', approveErr);
      return internalErrorResponse(approveErr, getCorrelationId(req), buildCorsHeaders(req), { edge: 'approve-password-reset' });
    }

    // Log audit event
    const { error: auditErr } = await supabase.from('audit_logs').insert({
      user_id: acesso.user.id,
      user_email: acesso.user.email,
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
        message: 'Pedido aprovado e e-mail de redefinição enviado'
      }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Error in approve-password-reset:', error);
    return internalErrorResponse(error, getCorrelationId(req), buildCorsHeaders(req), { fn: 'approve-password-reset' });
  }
}
Deno.serve(handler);
