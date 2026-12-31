import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.45.0';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { requireUser } from '../_shared/auth.ts';
import { mesmaString } from '../_shared/constant-time.ts';
import { checkRateLimitDB, getClientIp } from '../_shared/rate-limit.ts';
import { ChatbotRespondSchema } from './schema.ts';
import { uuid } from '../_shared/validator.ts';
import { chaveServico } from "../_shared/chaves.ts";

interface ChatbotPayload {
  conversation_id: string;
  user_message: string;
  visitor_token?: string;
}
import { fetchComPrazo } from "../_shared/resilience.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { AI_CHAT_DEFAULTS, AI_CHAT_MODEL, AI_CHAT_URL } from '../_shared/ai-gateway.ts';
import { validationErrorResponse } from '../_shared/contract.ts';


 const DEFAULT_THRESHOLD = 0.7;

export async function handler(req: Request): Promise<Response> {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  const startTime = Date.now();

  try {
    const raw = (await req.json()) as Partial<ChatbotPayload>;

    // Contrato historico desta edge (400), preservado para nao quebrar o chamador.
    if (!raw.conversation_id || !raw.user_message) {
      return new Response(
        JSON.stringify({ code: "BAD_REQUEST", error: 'conversation_id e user_message obrigatórios' }),
        { status: 400, headers: { ...cors, 'Content-Type': 'application/json' } }
      );
    }

    const convId = uuid()(raw.conversation_id);
    if (!convId.ok) {
      return new Response(JSON.stringify({ code: "BAD_REQUEST", error: 'conversation_id invalido' }), {
        status: 400,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    // Tetos de tamanho e tipos: 422 com `fields` apontando o campo (A-129).
    // A message vem do contrato (`VALIDATION_ERROR_MESSAGE`); era "Dados invalidos"
    // so aqui e em chat-widget-session, e o front mostra essa string
    // (`src/lib/edgeError.ts:113`).
    const schemaCheck = ChatbotRespondSchema.safeParse(raw);
    if (!schemaCheck.success) {
      return validationErrorResponse(schemaCheck.error, cors);
    }
    const body = schemaCheck.data;

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      chaveServico()!
    );

    // A-014: quem chega pelo widget prova a posse da conversa com o visitor_token da sessao
    // anonima; quem ja esta logado (Inbox) atende a conversa como equipe.
    let actorUserId: string | undefined;
    const visitorToken = typeof body.visitor_token === 'string' ? body.visitor_token.trim() : '';

    if (visitorToken) {
      const { data: session } = await supabase
        .from('chat_sessions')
        .select('visitor_token, conversation_id')
        .eq('visitor_token', visitorToken)
        .maybeSingle();

      if (!session) {
        return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: 'visitor_token invalido' }), {
          status: 401,
          headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }

      const daSessao = String(session.conversation_id || '').toLowerCase();
      if (!daSessao || !mesmaString(daSessao, body.conversation_id.toLowerCase())) {
        return new Response(JSON.stringify({ code: "FORBIDDEN", error: 'Conversa nao pertence a esta sessao' }), {
          status: 403,
          headers: { ...cors, 'Content-Type': 'application/json' },
        });
      }
    } else {
      const auth = await requireUser(req);
      if (auth instanceof Response) return auth;
      actorUserId = auth.user.id;
    }

    const rl = await checkRateLimitDB(getClientIp(req), 'chatbot-respond', actorUserId, { onError: 'deny' });
    if (!rl.allowed) {
      return new Response(JSON.stringify({ code: "RATE_LIMITED", error: 'Limite de requisicoes excedido' }), {
        status: 429,
        headers: { ...cors, 'Content-Type': 'application/json' },
      });
    }

    const apiKey = Deno.env.get('DEEPSEEK_API_KEY');
    if (!apiKey) throw new Error('DEEPSEEK_API_KEY não configurada');

    // Buscar artigos KB relevantes via full-text search (português)
    const searchTerms = body.user_message
      .toLowerCase()
      .replace(/[^\wáàâãéèêíïóôõöúçñ\s]/g, '')
      .split(/\s+/)
      .filter((w) => w.length > 3)
      .slice(0, 5)
      .join(' | ');

    const { data: articles } = await supabase
      .from('kb_articles')
      .select('id, title, excerpt, content')
      .eq('status', 'published')
      .textSearch('search_vector', searchTerms || body.user_message, {
        type: 'websearch',
        config: 'portuguese',
      })
      .limit(3);

    const kbContext =
      articles && articles.length > 0
        ? articles
            .map(
              (a, i) =>
                `[Artigo ${i + 1}] ${a.title}\n${a.excerpt || ''}\n${(a.content || '').slice(0, 500)}`
            )
            .join('\n\n')
        : 'Nenhum artigo relevante encontrado na base.';

     // Buscar configurações de threshold e histórico da conversa
     const [settingsRes, convRes, historyRes] = await Promise.all([
       supabase.from('system_settings').select('value').eq('key', 'bot_handoff_threshold').maybeSingle(),
       supabase.from('conversations').select('handoff_threshold').eq('id', body.conversation_id).maybeSingle(),
       supabase.from('conversation_messages')
         .select('direction, content')
         .eq('conversation_id', body.conversation_id)
         .order('created_at', { ascending: false })
         .limit(6)
     ]);
 
     const globalThreshold = parseFloat(settingsRes.data?.value as string || DEFAULT_THRESHOLD.toString()); // safe-numeric-ok: valor já validado por schema Zod ou vindo de linha do DB tipada
     const conversationThreshold = convRes.data?.handoff_threshold;
     const activeThreshold = conversationThreshold ?? globalThreshold;
 
     const history = historyRes.data;

    const historyMessages = (history || [])
      .reverse()
      .map((m) => ({
        role: m.direction === 'inbound' ? 'user' : 'assistant',
        content: m.content,
      }));

    const systemPrompt = `Você é um assistente de atendimento ao cliente em português do Brasil.
Use APENAS as informações da base de conhecimento abaixo para responder.
Se a pergunta não puder ser respondida com base nestes artigos OU se o usuário pedir explicitamente para falar com um humano, responda com handoff=true.

BASE DE CONHECIMENTO:
${kbContext}

Responda de forma clara, cordial e objetiva. Use markdown leve quando útil.`;

    let aiResp: Response;
    try { aiResp = await fetchComPrazo(AI_CHAT_URL, {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${apiKey}`,
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        ...AI_CHAT_DEFAULTS,
        messages: [
          { role: 'system', content: systemPrompt },
          ...historyMessages,
          { role: 'user', content: body.user_message },
        ],
        tools: [
          {
            type: 'function',
            function: {
              name: 'respond_to_user',
              description: 'Retorna a resposta estruturada ao usuário',
              parameters: {
                type: 'object',
                properties: {
                  response: { type: 'string', description: 'Resposta para o usuário' },
                  intent: { type: 'string', description: 'Intenção detectada (ex: pergunta_tecnica, reclamacao, info_produto)' },
                  confidence: {
                    type: 'number',
                    description: 'Confiança da resposta entre 0 e 1',
                  },
                  handoff: {
                    type: 'boolean',
                    description: 'true se deve transferir para humano',
                  },
                  handoff_reason: { type: 'string' },
                },
                required: ['response', 'intent', 'confidence', 'handoff'],
                additionalProperties: false,
              },
            },
          },
        ],
        tool_choice: { type: 'function', function: { name: 'respond_to_user' } },
      }),
    }); } catch (err) {
      console.error('[chatbot-respond] IA sem resposta no prazo:', err);
      return new Response(
        JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }),
        { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } }
      );
    }

    if (!aiResp.ok) {
      // 402/429 do provedor nao sao erro do cliente: para nos e indisponibilidade.
      console.error('[chatbot-respond] AI gateway error', aiResp.status);
      return new Response(
        JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: 'Serviço de IA indisponível' }),
        { status: 503, headers: { ...cors, 'Content-Type': 'application/json' } }
      );
    }

    const aiData = await aiResp.json();
    const toolCall = aiData.choices?.[0]?.message?.tool_calls?.[0];
    if (!toolCall) throw new Error('Resposta sem tool call');

    const parsed = JSON.parse(toolCall.function.arguments);
    const responseTimeMs = Date.now() - startTime;
    // `confidence` esta em `required` no tool schema, mas o modelo pode omitir:
    // `undefined < threshold` e `false`, entao o handoff por baixa confianca
    // NUNCA disparava quando o campo faltava -- o visitante ficava preso no bot.
    // Ausente ou nao numerico passa a valer 0 (pior caso: transfere para humano).
    const confianca = typeof parsed.confidence === 'number' && Number.isFinite(parsed.confidence)
      ? parsed.confidence
      : 0;
    const shouldHandoff = parsed.handoff === true || confianca < activeThreshold;

    // Inserir mensagem do bot na conversa
    const { error: botMsgErr } = await supabase.from('conversation_messages').insert({
      conversation_id: body.conversation_id,
      direction: 'outbound',
      sender_type: 'bot',
      sender_name: 'Assistente IA',
      content: parsed.response,
      content_type: 'markdown',
      metadata: { intent: parsed.intent, confidence: confianca },
    });

    // Essencial: sem a mensagem o cliente nunca recebe a resposta.
    if (botMsgErr) throw botMsgErr;

    // Auditar interação
    const { error: auditErr } = await supabase.from('bot_conversations').insert({
      conversation_id: body.conversation_id,
      user_message: body.user_message,
      bot_response: parsed.response,
      intent: parsed.intent,
      confidence: confianca,
      suggested_articles: (articles || []).map((a) => a.id),
      handoff_triggered: shouldHandoff,
      handoff_reason: shouldHandoff ? parsed.handoff_reason || 'baixa_confianca' : null,
      response_time_ms: responseTimeMs,
      model_used: AI_CHAT_MODEL,
    });
    if (auditErr) console.error('chatbot-respond: falha ao gravar auditoria do bot', auditErr);

    if (shouldHandoff) {
      // A resposta ja foi entregue: devolver 500 aqui faria o chamador reenviar e duplicar
      // a mensagem. A falha fica registrada e a conversa permanece com o bot.
      const { error: handoffErr } = await supabase
        .from('conversations')
        .update({ status: 'pending', priority: 'high' })
        .eq('id', body.conversation_id);
      if (handoffErr) console.error('chatbot-respond: falha ao marcar handoff', handoffErr);
    }

    return new Response(
      JSON.stringify({
        response: parsed.response,
        intent: parsed.intent,
        confidence: confianca,
        handoff: shouldHandoff,
        suggested_articles: articles || [],
      }),
      { status: 200, headers: { ...cors, 'Content-Type': 'application/json' } }
    );
  } catch (error) {
    console.error('chatbot-respond error:', error);
    return internalErrorResponse(error, getCorrelationId(req), cors, { fn: 'chatbot-respond' });
  }
}

Deno.serve(handler);
