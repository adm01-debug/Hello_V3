/**
 * Decisao de IP e de pais no LOGIN, antes de o token existir.
 *
 * Ate a E527 o bloqueio por IP (`validate-ip`) e o bloqueio geografico
 * (`validate-geo`) so rodavam DEPOIS do login, pela tela: quem chamasse o Auth
 * direto com a chave publica (signInWithPassword) ou o outro fluxo de entrada
 * (passkey, webauthn-authenticate) recebia uma sessao valida sem passar por
 * nada disso. Agora o `login-attempt` e o `webauthn-authenticate` consultam as
 * mesmas tabelas, com as mesmas regras, antes de entregar o token.
 *
 * Leitura pelo cliente de servico; falha de leitura nas tabelas de IP/pais
 * fecha (recusa), como no `validate-geo` (fail-closed desde a etapa 142). O
 * texto do motivo vai para os logs e para as tabelas de log, nunca para a
 * resposta ao cliente (nao revela pais nem configuracao).
 */
import type { SupabaseClient } from "https://esm.sh/@supabase/supabase-js@2";
import { decidirAcessoPorIp, restricaoLigada } from "./acesso-por-ip.ts";
import { ipMatchesAny } from "./ip-range.ts";
import { decideGeoAccess } from "../validate-geo/decide.ts";
import { fetchComPrazo } from "./resilience.ts";

// deno-lint-ignore no-explicit-any
type Admin = SupabaseClient<any, "public", any>;

/**
 * Cliente minimo de leitura/escrita nas tabelas usadas aqui. O
 * webauthn-authenticate nao roda com chave de servico no caminho da
 * verificacao (a chave pode nao estar configurada nesse ambiente) e o teste
 * do contador ja fala REST com a chave anonima: as tabelas abaixo tem grant
 * para anon/authenticated no banco, entao o proprio cliente publico serve.
 */
export type ClienteLogin = Pick<Admin, "from">;

export type MotivoRecusaLogin = "GEO_BLOCKED" | "IP_BLOCKED" | "ACCESS_CHECK_UNAVAILABLE";

export interface LeituraLogin {
  ip: string | null;
  pais: string | null;
  paisNome: string;
  regiao: string;
  cidade: string;
  userAgent: string | null;
}

export interface DecisaoLogin {
  permitido: boolean;
  motivo: MotivoRecusaLogin | null;
  /** Util para as insercoes em geo_access_logs/security_alerts. */
  pais: string | null;
  paisNome: string;
  regiao: string;
  cidade: string;
  logGeo: string | null;
  acaoGeo: "allowed" | "blocked" | null;
}

const PERMITIDO: DecisaoLogin = {
  permitido: true, motivo: null, pais: null, paisNome: "", regiao: "", cidade: "", logGeo: null, acaoGeo: null,
};

/** Pais informado pela borda (Vercel/Cloudflare), como o `validate-geo` le. */
export function paisDaBorda(headers: Headers): string | null {
  const bruto = (headers.get("x-vercel-ip-country") || headers.get("cf-ipcountry") || "").toUpperCase();
  return /^[A-Z]{2}$/.test(bruto) ? bruto : null;
}

/**
 * Pais quando a borda nao informa: so HTTPS, chave do ambiente (IP_API_KEY).
 * Mesmo provedor e mesmos campos do `validate-geo`. Sem chave, pais fica nulo
 * (o pais desconhecido nao bloqueia por falta de dado, como no validate-geo).
 */
export async function paisPorProvedor(ip: string | null, chave: string | undefined): Promise<{ pais: string; nome: string; regiao: string; cidade: string } | null> {
  if (!ip || !chave) return null;
  try {
    const resposta = await fetchComPrazo(`https://pro.ip-api.com/json/${encodeURIComponent(ip)}?key=${encodeURIComponent(chave)}&fields=status,country,countryCode,regionName,city`);
    if (!resposta.ok) return null;
    const dados = await resposta.json();
    if (dados?.status !== "success" || typeof dados.countryCode !== "string") return null;
    return {
      pais: dados.countryCode.toUpperCase(),
      nome: typeof dados.country === "string" ? dados.country : "",
      regiao: typeof dados.regionName === "string" ? dados.regionName : "",
      cidade: typeof dados.city === "string" ? dados.city : "",
    };
  } catch (erro) {
    console.error("acesso-login: consulta de pais falhou", erro);
    return null;
  }
}

/** Regra de pais: as mesmas tabelas e a mesma funcao pura do `validate-geo`. */
export async function decidirPaisNoLogin(
  servidor: ClienteLogin,
  pais: string | null,
): Promise<DecisaoLogin> {
  const { data: settings, error: erroSettings } = await servidor
    .from("geo_settings")
    .select("enabled, mode, log_blocked_attempts, notify_on_block")
    .limit(1)
    .maybeSingle();
  if (erroSettings) {
    console.error("acesso-login: falha ao ler geo_settings", erroSettings);
    return { ...PERMITIDO, permitido: false, motivo: "ACCESS_CHECK_UNAVAILABLE" };
  }
  if (!settings || settings.enabled !== true) return PERMITIDO;

  const modo = settings.mode;
  const tipo = modo === "blocklist" ? "blocked" : "allowed";
  // Sem pais conhecido: libera (unknown_country), como no validate-geo, EXCETO
  // modo invalido, que o decideGeoAccess recusa explicitamente.
  if (!pais) {
    const decisao = decideGeoAccess(modo, null, []);
    if (decisao.verdict === "invalid_mode") {
      return { ...PERMITIDO, pais, permitido: false, motivo: "GEO_BLOCKED", acaoGeo: "blocked", logGeo: decisao.logReason };
    }
    return PERMITIDO;
  }

  const { data: restricoes, error: erroLista } = await servidor
    .from("geo_restrictions")
    .select("country_code")
    .eq("restriction_type", tipo);
  if (erroLista) {
    console.error("acesso-login: falha ao ler geo_restrictions", erroLista);
    return { ...PERMITIDO, permitido: false, motivo: "ACCESS_CHECK_UNAVAILABLE" };
  }
  const paises = (restricoes ?? []).map((r) => r?.country_code).filter((c): c is string => typeof c === "string");
  const decisao = decideGeoAccess(modo, pais, paises);
  if (decisao.verdict === "invalid_mode") {
    return { ...PERMITIDO, pais, permitido: false, motivo: "GEO_BLOCKED", acaoGeo: "blocked", logGeo: decisao.logReason };
  }
  if (decisao.allowed) {
    return { ...PERMITIDO, pais, acaoGeo: "allowed", logGeo: decisao.logReason };
  }
  return { ...PERMITIDO, pais, permitido: false, motivo: "GEO_BLOCKED", acaoGeo: "blocked", logGeo: decisao.logReason };
}

/** Regra de IP: as mesmas tabelas e o mesmo casamento do `validate-ip`. */
export async function decidirIpNoLogin(
  servidor: ClienteLogin,
  userId: string | null,
  ip: string | null,
): Promise<{ permitido: boolean; motivo: "IP_BLOCKED" | "ACCESS_CHECK_UNAVAILABLE" | null }> {
  if (!userId) return { permitido: true, motivo: null };
  const { data: restricao, error: erroRestricao } = await servidor
    .from("user_ip_restrictions")
    .select("enabled")
    .eq("user_id", userId)
    .maybeSingle();
  if (erroRestricao) {
    console.error("acesso-login: falha ao ler user_ip_restrictions", erroRestricao);
    return { permitido: false, motivo: "ACCESS_CHECK_UNAVAILABLE" };
  }
  if (!restricaoLigada(restricao)) return { permitido: true, motivo: null };

  const { data: global, error: erroGlobal } = await servidor
    .from("ip_whitelist")
    .select("ip_address, is_cidr");
  if (erroGlobal) {
    console.error("acesso-login: falha ao ler ip_whitelist", erroGlobal);
    return { permitido: false, motivo: "ACCESS_CHECK_UNAVAILABLE" };
  }
  const { data: doUsuario, error: erroUsuario } = await servidor
    .from("user_allowed_ips")
    .select("ip_address, is_cidr")
    .eq("user_id", userId);
  if (erroUsuario) {
    console.error("acesso-login: falha ao ler user_allowed_ips", erroUsuario);
    return { permitido: false, motivo: "ACCESS_CHECK_UNAVAILABLE" };
  }
  const decisao = decidirAcessoPorIp(true, ip, global, doUsuario, ipMatchesAny);
  return decisao.permitido ? { permitido: true, motivo: null } : { permitido: false, motivo: "IP_BLOCKED" };
}

/** Junta as duas travas, na ordem em que o `Login.tsx` as aplicava: IP e depois pais. */
export async function decidirAcessoDoLogin(servidor: ClienteLogin, userId: string | null, leitura: LeituraLogin): Promise<DecisaoLogin> {
  const ip = await decidirIpNoLogin(servidor, userId, leitura.ip || null);
  if (!ip.permitido) return { ...PERMITIDO, pais: leitura.pais, permitido: false, motivo: ip.motivo };
  const geo = await decidirPaisNoLogin(servidor, leitura.pais);
  return { ...geo, paisNome: leitura.paisNome || geo.paisNome, regiao: leitura.regiao, cidade: leitura.cidade };
}

/** Grava os logs das tentativas (mesmas tabelas do validate-ip e validate-geo). */
export async function registrarAcessoDoLogin(
  servidor: ClienteLogin,
  decisao: DecisaoLogin,
  quem: { userId: string | null; email: string | null },
  leitura: LeituraLogin,
): Promise<void> {
  const ip = leitura.ip || "unknown";
  if (decisao.motivo === "IP_BLOCKED" || decisao.motivo === "ACCESS_CHECK_UNAVAILABLE") {
    const { error } = await servidor.from("blocked_access_logs").insert({
      user_id: quem.userId,
      user_email: quem.email,
      ip_address: ip,
      reason: decisao.motivo === "IP_BLOCKED" ? "IP not in whitelist" : "Access check unavailable",
      user_agent: leitura.userAgent,
    });
    if (error) console.error("acesso-login: falha ao gravar blocked_access_logs", error);
  }
  if (decisao.acaoGeo) {
    const { data: settings } = await servidor
      .from("geo_settings")
      .select("log_blocked_attempts, notify_on_block")
      .limit(1)
      .maybeSingle();
    if (settings?.log_blocked_attempts) {
      const { error } = await servidor.from("geo_access_logs").insert({
        action: decisao.acaoGeo,
        ip_address: ip,
        country_code: decisao.pais,
        country_name: decisao.paisNome || null,
        region: decisao.regiao || null,
        city: decisao.cidade || null,
        user_id: quem.userId,
        user_email: quem.email,
        user_agent: leitura.userAgent,
        reason: decisao.logGeo,
      });
      if (error) console.error("acesso-login: falha ao gravar geo_access_logs", error);
    }
    if (decisao.acaoGeo === "blocked" && settings?.notify_on_block) {
      const { error } = await servidor.from("security_alerts").insert({
        alert_type: "geo_blocked",
        severity: "warning",
        title: "Acesso Geografico Bloqueado",
        description: `Tentativa de acesso de ${decisao.paisNome || decisao.pais} (IP: ${leitura.ip})`,
        source_user_id: quem.userId,
        source_user_email: quem.email,
        trigger_data: {
          country_code: decisao.pais,
          country_name: decisao.paisNome || null,
          ip_address: leitura.ip,
          city: decisao.cidade || null,
          region: decisao.regiao || null,
          origem: "login",
        },
      });
      if (error) console.error("acesso-login: falha ao criar alerta geografico", error);
    }
  }
}

/** Texto unico ao cliente. Nao revela pais, IP nem configuracao. */
export function mensagemRecusaLogin(motivo: MotivoRecusaLogin): string {
  if (motivo === "GEO_BLOCKED") return "Acesso nao permitido a partir da sua localizacao.";
  if (motivo === "IP_BLOCKED") return "Acesso nao permitido a partir desta rede.";
  return "Nao foi possivel confirmar o acesso agora. Tente novamente em instantes.";
}
