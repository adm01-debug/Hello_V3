import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { buildCorsHeaders } from "../_shared/cors.ts";
import { checkRateLimitDB, getClientIp } from "../_shared/rate-limit.ts";
import { verificarAssercao, WebAuthnError } from "./verify.ts";
import { WebauthnAuthBodySchema } from "../_shared/numeric-body-schemas.ts";
import { validateBody } from "../_shared/validator.ts";
import { chaveServico } from "../_shared/chaves.ts";
import { isIpLiteral } from "../_shared/client-ip.ts";
import { decidirAcessoDoLogin, mensagemRecusaLogin, paisDaBorda, paisPorProvedor, registrarAcessoDoLogin, type ClienteLogin, type LeituraLogin } from "../_shared/acesso-login.ts";


Deno.serve(async (req) => {
  // Handle CORS preflight
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Freio tambem na verificacao, nao so na emissao do desafio (a irma
    // webauthn-challenge ja tinha). Fail-open de proposito: este e o caminho de
    // login, e negar por erro de banco trancaria o acesso de todos.
    const rate = await checkRateLimitDB(getClientIp(req), 'webauthn-authenticate');
    if (!rate.allowed) {
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Muitas tentativas. Tente novamente mais tarde.',
          retryAfter: rate.retryAfter,
        }),
        {
          headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
          status: 429,
        },
      );
    }

    const validation = await validateBody(req, WebauthnAuthBodySchema, buildCorsHeaders(req), { endpoint: 'webauthn-authenticate' });
    if (validation.errorResponse) return validation.errorResponse;
    const { credentialId, clientDataJSON, authenticatorData, signature } = validation.data!;
    if (!credentialId || !clientDataJSON || !authenticatorData || !signature) {
      throw new Error('Missing required fields');
    }

    // Create admin client
    const supabaseAdmin = createClient(
      Deno.env.get('SUPABASE_URL') ?? '',
      chaveServico() ?? '',
      {
        auth: {
          autoRefreshToken: false,
          persistSession: false,
        },
      }
    );

    // Resolve a passkey pela credential_id (unica). O dono vem daqui, nunca
    // do body: um atacante nao pode assumir a conta de outro usuario.
    const { data: passkey, error: passkeyError } = await supabaseAdmin
      .from('user_passkeys')
      .select('id, user_id, public_key, counter')
      .eq('credential_id', credentialId)
      .single();

    if (passkeyError || !passkey) {
      console.error('Passkey verification failed:', passkeyError);
      throw new Error('Invalid passkey');
    }

    const userId = passkey.user_id;

    // Desafio: o mais recente ainda valido para este usuario. Consumido
    // logo abaixo para impedir replay.
    const { data: desafio } = await supabaseAdmin
      .from('webauthn_challenges')
      .select('id, challenge, expires_at')
      .eq('user_id', userId)
      .eq('type', 'authentication')
      .gt('expires_at', new Date().toISOString())
      .order('created_at', { ascending: false })
      .limit(1)
      .maybeSingle();

    if (!desafio) {
      throw new Error('Challenge expirado. Tente novamente.');
    }

    // Lista padrao so com o dominio desta aplicacao: `https://lalamove.app`
    // e o site de outro produto e nao tem por que aceitar passkey desta conta.
    const origensPermitidas = (Deno.env.get('WEBAUTHN_ALLOWED_ORIGINS') ??
      'https://hello-v3.vercel.app')
      .split(',')
      .map((o) => o.trim())
      .filter(Boolean);

    let signCount: number;
    try {
      ({ signCount } = await verificarAssercao({
        clientDataJSON,
        authenticatorData,
        signature,
        challengeEsperado: desafio.challenge,
        publicKey: passkey.public_key as string,
        origensPermitidas,
      }));
    } catch (erroVerificacao) {
      const codigo = erroVerificacao instanceof WebAuthnError
        ? erroVerificacao.code
        : 'desconhecido';
      console.error('WebAuthn assertion recusada:', codigo, erroVerificacao);
      throw new Error(`Passkey invalida (${codigo})`);
    }

    // Consome o desafio: uso unico. Se nao for consumido, o mesmo desafio
    // continua valido para replay ate expirar - por isso a falha aborta.
    const { error: challengeErr } = await supabaseAdmin.from('webauthn_challenges').delete().eq('id', desafio.id);
    if (challengeErr) {
      console.error('webauthn-authenticate: falha ao consumir o desafio', challengeErr);
      throw new Error('Falha ao consumir o desafio');
    }

    // Trava de IP e de pais ANTES de emitir o token (achado 9 da E527): esta
    // edge e outro caminho de entrada e tambem precisa das mesmas regras do
    // login por senha (`validate-ip` e `validate-geo`). Pais vem da borda ou do
    // provedor (IP_API_KEY), quando houver. Mesmas tabelas, mesma decisao pura
    // e mesmos logs do login-attempt (`_shared/acesso-login.ts`).
    {
      const ua = req.headers.get('user-agent');
      const visto = (req.headers.get('cf-connecting-ip') ?? '').trim();
      const ip = isIpLiteral(visto) ? visto : null;
      const clienteTravas: ClienteLogin = supabaseAdmin;
      let leitura: LeituraLogin = { ip, pais: paisDaBorda(req.headers), paisNome: '', regiao: '', cidade: '', userAgent: ua };
      let decisao = await decidirAcessoDoLogin(clienteTravas, userId, leitura);
      if (decisao.permitido && !leitura.pais && ip) {
        const provedor = await paisPorProvedor(ip, Deno.env.get('IP_API_KEY'));
        if (provedor) {
          leitura = { ...leitura, pais: provedor.pais, paisNome: provedor.nome, regiao: provedor.regiao, cidade: provedor.cidade };
          decisao = await decidirAcessoDoLogin(clienteTravas, userId, leitura);
        }
      }
      await registrarAcessoDoLogin(clienteTravas, decisao, { userId, email: null }, leitura).catch((erro) =>
        console.error('webauthn-authenticate: falha ao registrar log de acesso', erro));
      if (!decisao.permitido) {
        const status = decisao.motivo === 'ACCESS_CHECK_UNAVAILABLE' ? 503 : 403;
        return new Response(
          JSON.stringify({ success: false, code: decisao.motivo, error: mensagemRecusaLogin(decisao.motivo!) }),
          { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' }, status },
        );
      }
    }

    // Generate a magic link token for the user
    // O e-mail NAO pode vir do corpo do request: a edge e publica, e um
    // atacante que conheca um credential_id valido poderia pedir magic
    // link para a propria caixa e assumir a conta. Derivamos do dono da
    // passkey, que e a unica fonte confiavel.
    const { data: dono, error: donoError } = await supabaseAdmin.auth.admin.getUserById(userId);
    const emailDoDono = dono?.user?.email;
    if (donoError || !emailDoDono) {
      console.error('Dono da passkey sem e-mail:', donoError);
      throw new Error('Failed to resolve passkey owner');
    }

    // O contador de assinaturas do autenticador e monotonico e e o sinal
    // anti-clonagem do WebAuthn: sem compara-lo, um autenticador clonado
    // entra na conta. A coluna era lida e nunca usada.
    // `counter` e coluna integer do banco: checagem de tipo em vez de coerção,
    // que o guard-edge-numeric proibe em index.ts.
    const counterAnterior = typeof passkey.counter === 'number' ? passkey.counter : 0;
    if (signCount === 0) {
      // Excecao contraintuitiva e intencional: alguns Apple/Windows Hello
      // devolvem sempre 0. Nao ha contador confiavel nesses autenticadores, e
      // comparar trancaria esses usuarios para sempre. Neste caso nao
      // comparamos - apenas registramos.
      console.warn(
        'webauthn-authenticate: autenticador sem contador (signCount=0), comparacao ignorada',
        credentialId,
      );
    } else if (counterAnterior !== 0 && signCount <= counterAnterior) {
      console.error(
        'webauthn-authenticate: contador nao avancou (possivel clonagem)',
        credentialId,
        counterAnterior,
        signCount,
      );
      const { error: cloneAuditErr } = await supabaseAdmin.from('audit_logs').insert({
        user_id: userId,
        user_email: emailDoDono,
        action: 'webauthn_possible_clone',
        resource_type: 'authentication',
        details: {
          credential_id: credentialId,
          counter_anterior: counterAnterior,
          sign_count: signCount,
        },
      });
      if (cloneAuditErr) console.error('webauthn-authenticate: falha ao auditar possivel clonagem', cloneAuditErr);
      return new Response(
        JSON.stringify({
          success: false,
          error: 'Passkey recusada: contador de assinaturas nao avancou.',
        }),
        {
          headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
          status: 401,
        },
      );
    } else if (signCount > counterAnterior) {
      const { error: counterError } = await supabaseAdmin
        .from('user_passkeys')
        .update({ counter: signCount })
        .eq('id', passkey.id);
      if (counterError) {
        console.error('webauthn-authenticate: falha ao atualizar o contador', counterError);
      }
    }

    const { data: linkData, error: linkError } = await supabaseAdmin.auth.admin.generateLink({
      type: 'magiclink',
      email: emailDoDono,
      options: {
        redirectTo: `${req.headers.get('origin') || 'https://hello-v3.vercel.app'}/`,
      },
    });

    if (linkError) {
      console.error('Magic link generation failed:', linkError);
      throw new Error('Failed to generate authentication token');
    }

    // Log successful authentication
    const { error: loginAuditErr } = await supabaseAdmin.from('audit_logs').insert({
      user_id: userId,
      user_email: emailDoDono,
      action: 'webauthn_login',
      resource_type: 'authentication',
      details: {
        credential_id: credentialId,
        method: 'passkey',
      },
    });
    if (loginAuditErr) console.error('webauthn-authenticate: falha ao auditar login por passkey', loginAuditErr);
    return new Response(
      JSON.stringify({
        success: true,
        userId,
        token: linkData.properties?.hashed_token,
        action_link: linkData.properties?.action_link,
      }),
      {
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
        status: 200,
      }
    );
  } catch (error) {
    console.error('WebAuthn authentication error:', error);
    return new Response(
      JSON.stringify({
        success: false,
        error: error instanceof Error ? error.message : String(error),
      }),
      {
        headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' },
        status: 400,
      }
    );
  }
});