// edge-public-ok — webhook do provedor de WhatsApp; autenticidade provada por HMAC
// (etapa 013), não por JWT de usuário.
import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { validateBody, createErrorResponse } from '../_shared/validator.ts';
import { type ContractVersion, descontinuacaoHeaders } from '../_shared/contract.ts';
import { verifyHmac } from '../_shared/webhook-signature.ts';

const assinaturaObrigatoria = () => Deno.env.get('WEBHOOK_ENFORCE_WAVOIP_SIGNATURE') === 'true';
import { WhatsAppInboundV1Schema, WhatsAppInboundV2Schema } from './schema.ts';
import { detectReplay, normalizePhone, isDuplicateMessageError } from './idempotency.ts';
import { loadAgentSkills, matchRoutingRules, pickAgent, recordRuleMatch } from '../_shared/routing-rules.ts';
import { GENERIC_INTERNAL_MESSAGE, getCorrelationId } from '../_shared/errors.ts';

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    if (req.method !== 'POST') {
      return createErrorResponse('Método não permitido', 'METHOD_NOT_ALLOWED', undefined, 405, cors);
    }

    const url = new URL(req.url);
    const version = url.searchParams.get('v') || 'v1';
    // Esta edge NAO usa o `resolveContractVersionDetalhada` compartilhado: ele le
    // tambem o header `x-contract-version`, e unificar mudaria de 200 para 422 um
    // pedido hoje aceito (payload v1 com `x-contract-version: v2`) — e 4xx num
    // webhook DESCARTA o evento, porque provedor nao reentrega 4xx.
    const versaoServida: ContractVersion = version === 'v2' ? 'v2' : 'v1';
    // Aviso de descontinuacao da versao servida: so informa, nunca recusa.
    const corsComAviso = { ...cors, ...descontinuacaoHeaders(versaoServida) };

    // Corpo cru lido uma vez: HMAC do provedor so bate sobre os bytes originais.
    const rawBody = await req.text();
    const assinatura = await verifyHmac(req, rawBody, 'WAVOIP_WEBHOOK_SECRET');
    // Enforce de verdade: 'not_configured' NAO pode passar quando WEBHOOK_ENFORCE_WAVOIP_SIGNATURE=true,
    // senao bastava o segredo nunca ser configurado para o enforcement virar um no-op (etapa 013).
    if (assinaturaObrigatoria() && assinatura !== 'valid') {
      return createErrorResponse('Assinatura do webhook inválida', 'invalid_signature', undefined, 401, cors);
    }

    let validationResult;
    if (version === 'v2') {
      validationResult = await validateBody(req, WhatsAppInboundV2Schema, corsComAviso, { rawBody });
    } else {
      validationResult = await validateBody(req, WhatsAppInboundV1Schema, corsComAviso, { rawBody });
    }

    if (validationResult.errorResponse) return validationResult.errorResponse;
    const body = validationResult.data!;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!
    );

    // Idempotência: provedores de WhatsApp reentregam a mesma mensagem quando não
    // recebem 200. Sem esta checagem cada retry duplicaria a mensagem na conversa.
    const externalMessageId = 'message_id' in body ? body.message_id : undefined;

    let replaySource: { id: string; conversation_id: string } | null = null;
    if (externalMessageId) {
      const { data: alreadyStored, error: dedupError } = await supabase
        .from('conversation_messages')
        .select('id, conversation_id')
        .eq('metadata->>message_id', externalMessageId)
        .limit(1)
        .maybeSingle();

      // Erro de dedup não pode derrubar a entrega: registra e segue.
      if (dedupError) console.error('whatsapp-inbound dedup error:', dedupError);
      else replaySource = alreadyStored ?? null;
    }

    let conversationByExternalId: { id: string } | null = null;
    if (!replaySource && externalMessageId) {
      const { data: convByExternalId } = await supabase
        .from('conversations')
        .select('id')
        .eq('channel', 'whatsapp')
        .eq('external_id', externalMessageId)
        .maybeSingle();
      conversationByExternalId = convByExternalId ?? null;
    }

    const replay = detectReplay(version, replaySource, conversationByExternalId);
    if (replay) {
      return new Response(JSON.stringify(replay), {
        status: 200,
        headers: { ...corsComAviso, 'Content-Type': 'application/json' },
      });
    }

    const fromPhone = 'from' in body ? body.from : '';
    const messageContent = 'message' in body ? body.message : '';
    const normalizedPhone = normalizePhone(fromPhone);

    // Encontrar contato existente por telefone. `in` recebe array (o cliente
    // escapa cada valor) em vez de montar a gramatica do filtro por concatenacao.
    const { data: contact } = await supabase
      .from('contacts')
      .select('id, name, tags')
      .in('phone', [...new Set([fromPhone, normalizedPhone])])
      .maybeSingle();


    // Procurar conversa aberta deste contato no canal whatsapp
    let conversationId: string | null = null;
    if (contact) {
      const { data: existingConv } = await supabase
        .from('conversations')
        .select('id')
        .eq('contact_id', contact.id)
        .eq('channel', 'whatsapp')
        .in('status', ['open', 'pending'])
        .order('last_message_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      conversationId = existingConv?.id ?? null;
    }

    // Roteamento declarativo: as `routing_rules` mandam; o agente menos
    // carregado é só o fallback quando nenhuma regra casa.
    let assignedAgent: string | null = null;
    let ruleDecision = matchRoutingRules([], { channel: 'whatsapp' });
    if (!conversationId) {
      const { data: ruleRows, error: rulesErr } = await supabase
        .from('routing_rules')
        .select('id, name, channel, conditions, actions, priority, is_active, match_count')
        .eq('is_active', true)
        .order('priority', { ascending: true });
      if (rulesErr) console.error('whatsapp-inbound: falha ao ler routing_rules', rulesErr);
      ruleDecision = matchRoutingRules(ruleRows ?? [], {
        channel: 'whatsapp',
        subject: `WhatsApp: ${body.name || fromPhone}`,
        message: messageContent,
        from: fromPhone,
        contactName: contact?.name ?? body.name ?? null,
        contactPhone: fromPhone,
        contactTags: contact?.tags ?? null,
      });

      const { data: agents } = await supabase
        .from('agents')
        .select('name')
        .eq('status', 'available')
        .limit(10);

      if (agents && agents.length > 0) {
        const counts = await Promise.all(
          agents.map(async (a) => {
            const { count } = await supabase
              .from('conversations')
              .select('id', { count: 'exact', head: true })
              .eq('assigned_agent_name', a.name)
              .in('status', ['open', 'pending']);
            return { name: a.name, count: count ?? 0 };
          })
        );
        const picked = pickAgent(
          counts.map((c) => ({ name: c.name, activeConversations: c.count })),
          ruleDecision.requiredSkills,
          ruleDecision.requiredSkills.length ? await loadAgentSkills(supabase) : [],
        );
        if (picked.agentName) {
          assignedAgent = picked.agentName;
        } else {
          counts.sort((a, b) => a.count - b.count);
          assignedAgent = counts[0]?.name ?? null;
          if (ruleDecision.requiredSkills.length > 0) {
            console.warn(
              'whatsapp-inbound: nenhum agente habilitado nas skills exigidas; usando fallback',
              ruleDecision.requiredSkills.map((s) => s.name).join(', '),
            );
          }
        }
      }

      if (ruleDecision.ruleId) await recordRuleMatch(supabase, ruleDecision);

      const { data: newConv, error: convErr } = await supabase
        .from('conversations')
        .insert({
          channel: 'whatsapp',
          status: ruleDecision.status ?? 'open',
          priority: ruleDecision.priority ?? 'normal',
          subject: `WhatsApp: ${body.name || fromPhone}`,
          contact_id: contact?.id ?? null,
          assigned_agent_name: ruleDecision.agentName ?? assignedAgent,
          ...(ruleDecision.tags.length ? { tags: ruleDecision.tags } : {}),
          external_id: body.message_id,
          external_metadata: { from: fromPhone, name: body.name, version },
          last_message_at: new Date().toISOString(),
          unread_count: 1,
        })
        .select('id')
        .single();

      if (convErr) throw convErr;
      conversationId = newConv.id;
    } else {
      // Best-effort: a mensagem logo abaixo e a fonte da verdade.
      const { error: touchErr } = await supabase
        .from('conversations')
        .update({
          last_message_at: new Date().toISOString(),
          status: 'open',
        })
        .eq('id', conversationId);
      if (touchErr) console.error('whatsapp-inbound: falha ao atualizar conversa existente', touchErr);
    }

    // Inserir mensagem
    const { error: msgErr } = await supabase
      .from('conversation_messages')
      .insert({
        conversation_id: conversationId,
        direction: 'inbound',
        sender_type: 'contact',
        sender_name: body.name || fromPhone,
        sender_identifier: fromPhone,
        content: messageContent,
        content_type: 'text',
        attachments: body.attachments || [],
        metadata: { message_id: body.message_id, timestamp: body.timestamp, version },
      });

    if (msgErr) {
      // Corrida entre reentregas: as duas passam pela leitura de dedup acima e a
      // segunda é barrada pelo índice único (etapa 017). Reentrega é 200, não 500 —
      // devolver 5xx faria o provedor insistir para sempre.
      if (isDuplicateMessageError(msgErr) && externalMessageId) {
        const { data: stored } = await supabase
          .from('conversation_messages')
          .select('id, conversation_id')
          .eq('metadata->>message_id', externalMessageId)
          .limit(1)
          .maybeSingle();

        const conflictReplay = detectReplay(version, stored ?? null, conversationByExternalId);
        if (conflictReplay) {
          return new Response(JSON.stringify(conflictReplay), {
            status: 200,
            headers: { ...corsComAviso, 'Content-Type': 'application/json' },
          });
        }
      }
      throw msgErr;
    }

    return new Response(
      JSON.stringify({ success: true, conversation_id: conversationId, version }),
      { status: 200, headers: { ...corsComAviso, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('whatsapp-inbound error:', error);
    const correlationId = getCorrelationId(req);
    console.error('[whatsapp-inbound] erro interno', { correlation_id: correlationId, error });
    return createErrorResponse(GENERIC_INTERNAL_MESSAGE, 'INTERNAL_ERROR', undefined, 500, cors);
  }
}



// Deno.serve so quando executado como funcao (os testes importam o handler).
if (import.meta.main) Deno.serve(handler);
