import { buildCorsHeaders } from "../_shared/cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { clientIpFromHeaders } from "../_shared/client-ip.ts";
import { checkRateLimitDB } from "../_shared/rate-limit.ts";
import { GENERIC_INTERNAL_MESSAGE, getCorrelationId } from '../_shared/errors.ts';
import { decideGeoAccess } from './decide.ts';
import { fetchComPrazo } from '../_shared/resilience.ts';
import { chavePublica, chaveServico } from "../_shared/chaves.ts";

Deno.serve(async (req) => {
  if (req.method === 'OPTIONS') {
    return new Response(null, { headers: buildCorsHeaders(req) });
  }

  try {
    // Endpoint publico (chamado antes do login para checar geo do acesso). Sem
    // limite, cada request anonimo consumia uma chamada ao provedor externo.
    const rl = await checkRateLimitDB(clientIpFromHeaders(req.headers) ?? "0.0.0.0", "validate-geo");
    if (!rl.allowed) {
      return new Response(
        JSON.stringify({ code: "RATE_LIMITED", error: "Limite excedido, tente novamente em instantes." }),
        { status: 429, headers: { ...buildCorsHeaders(req), "Content-Type": "application/json" } },
      );
    }

    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = chaveServico()!;
    const supabaseAnon = chavePublica()!;

    // SEC-001 FIX: Extract userId from JWT when available, fallback for unauthenticated geo checks
    let userId: string | null = null;
    let userEmail: string | null = null;

    const authHeader = req.headers.get('Authorization');
    if (authHeader) {
      const userClient = createClient(supabaseUrl, supabaseAnon, {
        global: { headers: { Authorization: authHeader } },
      });
      const { data: { user } } = await userClient.auth.getUser();
      if (user) {
        userId = user.id;
        userEmail = user.email || null;
      }
    }

    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    // Get IP and country from headers
    // A borda ja informa o pais: Vercel manda `x-vercel-ip-country`, Cloudflare
    // manda `cf-ipcountry`. Usar isso primeiro evita a consulta externa — que
    // so existe em HTTP no plano gratuito, ou seja, decidia o login em claro.
    const cfCountry = (req.headers.get('x-vercel-ip-country')
      || req.headers.get('cf-ipcountry')
      || '').toUpperCase() || null;
    
    // Header e controlado pelo cliente: o valor so pode chegar na URL do provedor
    // de geo e no log de acesso depois de validado como IP literal.
    const clientIp = clientIpFromHeaders(req.headers);

    // Check if geo blocking is enabled
    const { data: settings } = await supabase
      .from('geo_settings')
      .select('*')
      .limit(1)
      .maybeSingle();

    if (!settings || !settings.enabled) {
      return new Response(
        JSON.stringify({ allowed: true, reason: 'Geo blocking disabled', ip: clientIp ?? null }),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Get country code
    let countryCode = cfCountry;
    let countryName = '';
    let region = '';
    let city = '';

    // Ultimo recurso quando a borda nao informa o pais. So HTTPS: pela versao
    // gratuita em HTTP a resposta que decide o login viajava em claro.
    const geoKey = Deno.env.get('IP_API_KEY');
    if (!countryCode && clientIp && geoKey) {
      try {
        const geoResponse = await fetchComPrazo(`https://pro.ip-api.com/json/${clientIp}?key=${geoKey}&fields=status,country,countryCode,regionName,city`);
        if (geoResponse.ok) {
          const geoData = await geoResponse.json();
          if (geoData.status === 'success') {
            countryCode = geoData.countryCode;
            countryName = geoData.country;
            region = geoData.regionName;
            city = geoData.city;
          }
        }
      } catch (e) {
        console.error('Geo lookup failed:', e);
      }
    }

    if (!countryCode) {
      return new Response(
        JSON.stringify({ allowed: true, reason: 'Country unknown', ip: clientIp ?? null }),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // A coluna `restriction_type` so aceita 'allowed'/'blocked' (CHECK no banco); o
    // modo escolhido na tela decide qual das duas listas governa o acesso. Filtrar
    // por 'allow' (valor que o CHECK recusa) deixava a lista sempre vazia.
    const { data: restrictedCountries } = await supabase
      .from('geo_restrictions')
      .select('country_code')
      .eq('restriction_type', settings.mode === 'blocklist' ? 'blocked' : 'allowed');

    const decision = decideGeoAccess(
      settings.mode,
      countryCode,
      (restrictedCountries ?? []).map((c) => c.country_code),
    );

    // Modo desconhecido em geo_settings.mode: recusa explicita + log, nunca um
    // `else` silencioso que escolhe um modo por conta propria.
    if (decision.verdict === 'invalid_mode') {
      console.error('validate-geo: modo de bloqueio geografico invalido; acesso recusado', {
        mode: settings.mode,
      });
      return new Response(
        JSON.stringify({ allowed: false, reason: decision.reason, country: countryCode, countryName }),
        { status: 403, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Etapa 142: `not_configured` (bloqueio ligado, lista vazia) cai no ramo de
    // recusa abaixo; so `unknown_country` continua liberando (a trava de IP e o
    // alerta da tela de login dependem do IP mesmo nesse caso).
    if (decision.verdict === 'unknown_country') {
      // A tela de login precisa do IP para a trava de tentativas e para o alerta de
      // IP bloqueado; ela nao consulta mais nenhum provedor externo (etapa 228).
      return new Response(
        JSON.stringify({ allowed: true, reason: decision.reason, ip: clientIp ?? null, country: countryCode, countryName }),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    if (decision.allowed) {
      if (settings.log_blocked_attempts) {
        const { error: geoAllowErr } = await supabase.from('geo_access_logs').insert({
          action: 'allowed',
          ip_address: clientIp || 'unknown',
          country_code: countryCode,
          country_name: countryName,
          region,
          city,
          user_id: userId,
          user_email: userEmail,
          user_agent: req.headers.get('user-agent'),
          reason: decision.logReason
        });
        if (geoAllowErr) console.error('validate-geo: falha ao registrar acesso permitido', geoAllowErr);
      }

      return new Response(
        JSON.stringify({ allowed: true, country: countryCode, countryName }),
        { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
      );
    }

    // Bloqueado: fora da allowlist, dentro da blocklist ou lista do modo vazia.
    if (settings.log_blocked_attempts) {
      const { error: geoBlockErr } = await supabase.from('geo_access_logs').insert({
        action: 'blocked',
        ip_address: clientIp || 'unknown',
        country_code: countryCode,
        country_name: countryName,
        region,
        city,
        user_id: userId,
        user_email: userEmail,
        user_agent: req.headers.get('user-agent'),
        reason: decision.logReason
      });
      if (geoBlockErr) console.error('validate-geo: falha ao registrar acesso bloqueado', geoBlockErr);
    }

    if (settings.notify_on_block) {
      const { error: geoNotifyErr } = await supabase.from('security_alerts').insert({
        alert_type: 'geo_blocked',
        severity: 'warning',
        title: 'Acesso Geográfico Bloqueado',
        description: `Tentativa de acesso de ${countryName || countryCode} (IP: ${clientIp})`,
        source_user_id: userId,
        source_user_email: userEmail,
        trigger_data: {
          country_code: countryCode,
          country_name: countryName,
          ip_address: clientIp,
          city,
          region
        }
      });
      if (geoNotifyErr) console.error('validate-geo: falha ao criar alerta geografico', geoNotifyErr);
    }

    return new Response(
      JSON.stringify({ 
        allowed: false, 
        reason: decision.reason,
        country: countryCode,
        countryName
      }),
      { status: 403, headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );

  } catch (error: unknown) {
    console.error('Geo validation error:', error);
    // Falha aberta por decisao de negocio: nao bloqueia o usuario se a checagem cair.
    return new Response(
      JSON.stringify({ allowed: true, code: 'internal_error', message: GENERIC_INTERNAL_MESSAGE, correlation_id: getCorrelationId(req) }),
      { headers: { ...buildCorsHeaders(req), 'Content-Type': 'application/json' } }
    );
  }
});
