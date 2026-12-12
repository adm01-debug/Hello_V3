import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { buildCorsHeaders } from "../_shared/cors.ts";
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { assertSafeOutboundUrl, SsrfBlockedError } from "../_shared/allowed-hosts.ts";
import { fetchComPrazo } from "../_shared/resilience.ts";
import { tokenCronValido } from "../_shared/cron-db-token.ts";

import { classificarSaude, codigoRespostaSip, montarOptionsSip, parseSipServer, type DestinoSip, type SaudeTronco } from "./sip-health.ts";

type MetodoMedicao = "sip" | "http";

interface ResultadoTronco {
  reachable: boolean;
  latency_ms: number;
  error?: string;
  status: SaudeTronco["status"];
  motivo: string;
  metodo: MetodoMedicao;
}

const SOCKET_DISPONIVEL = typeof Deno !== "undefined" && typeof Deno.connect === "function";
// Marca o caso "nao deu para medir", que nao e o mesmo que "porta bloqueada":
// o registro em voip_trunk_health_checks nao pode afirmar bloqueio sem ter
// enviado um pacote. Hoje o runtime das edges nao expoe Deno.listenDatagram.
const MOTIVO_SEM_UDP = "runtime sem UDP (Deno.listenDatagram indisponivel)";
const encoder = new TextEncoder();
const decoder = new TextDecoder();

// Deno permite TCP/TLS de saida no runtime das edges; se o ambiente negar, o
// caminho HTTP de emergencia assume e o tronco nunca e declarado saudavel sem
// resposta SIP (achado E2-22: HEAD HTTP dizia "healthy" com o SIP morto).
async function medirSip(destino: DestinoSip, prazoMs = 4000): Promise<{ conectou: boolean; codigoSip: number | null; latenciaMs: number; erro?: string }> {
  // UDP nao tem socket conectado no Deno: caminho proprio em medirSipUdp.
  if (destino.transporte === "udp") return medirSipUdp(destino, prazoMs);
  const inicio = Date.now();
  let conexao: Deno.Conn | null = null;
  try {
    const alvo = { hostname: destino.host, port: destino.porta };
    // A conexao do SO nao respeita nosso prazo (chegou a 133s no socket): o
    // timer abaixo derruba o connect pendente para a edge nao travar.
    let timer: ReturnType<typeof setTimeout> | undefined;
    const prazo = new Promise<never>((_, reject) => {
      timer = setTimeout(() => reject(new Error("timeout ao conectar na porta SIP")), prazoMs);
    });
    try {
      conexao = await Promise.race([
        destino.transporte === "tls" || destino.transporte === "wss"
          ? Deno.connectTls(alvo)
          : Deno.connect(alvo),
        prazo,
      ]);
    } finally {
      clearTimeout(timer);
    }

    await conexao.write(encoder.encode(montarOptionsSip(destino)));
    const resposta = await lerRespostaSip(conexao, prazoMs);
    return { conectou: true, codigoSip: codigoRespostaSip(resposta), latenciaMs: Date.now() - inicio };
  } catch (e) {
    return { conectou: false, codigoSip: null, latenciaMs: Date.now() - inicio, erro: (e as Error).message };
  } finally {
    try {
      conexao?.close();
    } catch {
      // socket ja encerrado pelo servidor
    }
  }
}

// SIP em 5060 costuma ser servido SO por datagrama. Deno nao expoe socket UDP
// conectado: abre um datagrama efemero, envia OPTIONS e espera a resposta. Se o
// runtime negar UDP, o throw cai no catch e o caminho HTTP assume (nunca
// declarando o tronco saudavel).
async function medirSipUdp(destino: DestinoSip, prazoMs = 4000): Promise<{ conectou: boolean; codigoSip: number | null; latenciaMs: number; erro?: string }> {
  if (typeof Deno.listenDatagram !== "function") {
    return { conectou: false, codigoSip: null, latenciaMs: 0, erro: MOTIVO_SEM_UDP };
  }
  const inicio = Date.now();
  let socket: Deno.DatagramConn | null = null;
  let timer: ReturnType<typeof setTimeout> | undefined;
  try {
    socket = Deno.listenDatagram({ hostname: "0.0.0.0", port: 0, transport: "udp" });
    await socket.send(encoder.encode(montarOptionsSip(destino)), {
      hostname: destino.host,
      port: destino.porta,
      transport: "udp",
    } as Deno.NetAddr);

    const espera = (async () => {
      const buffer = new Uint8Array(4096);
      let acumulado = "";
      while (codigoRespostaSip(acumulado) === null) {
        const [dados] = await socket!.receive(buffer);
        acumulado += decoder.decode(dados);
        if (codigoRespostaSip(acumulado) !== null) break;
      }
      return acumulado;
    })();
    espera.catch(() => {});

    const resposta = await Promise.race([
      espera,
      new Promise<never>((_, reject) => {
        timer = setTimeout(() => reject(new Error("sem resposta SIP UDP no prazo")), prazoMs);
      }),
    ]);
    return { conectou: true, codigoSip: codigoRespostaSip(resposta), latenciaMs: Date.now() - inicio };
  } catch (e) {
    return { conectou: false, codigoSip: null, latenciaMs: Date.now() - inicio, erro: (e as Error).message };
  } finally {
    clearTimeout(timer);
    try {
      socket?.close();
    } catch {
      // socket ja encerrado
    }
  }
}

async function lerRespostaSip(conexao: Deno.Conn, prazoMs: number): Promise<string> {
  const buffer = new Uint8Array(4096);
  const limite = Date.now() + prazoMs;
  let acumulado = "";
  while (Date.now() < limite) {
    const restante = Math.max(limite - Date.now(), 1);
    const lido = await Promise.race([
      conexao.read(buffer).catch(() => 0),
      new Promise<number>((resolve) => setTimeout(() => resolve(0), restante)),
    ]);
    if (!lido) break;
    acumulado += decoder.decode(buffer.subarray(0, lido));
    if (codigoRespostaSip(acumulado) !== null) break;
  }
  return acumulado;
}

// Emergencia: prova apenas que o host responde HTTP. Nao prova registro SIP.
async function medirHttp(destino: DestinoSip): Promise<{ conectou: boolean; latenciaMs: number; erro?: string }> {
  const inicio = Date.now();
  const proto = destino.transporte === "tls" || destino.transporte === "wss" ? "https" : "http";
  const url = `${proto}://${destino.host}`;
  try {
    assertSafeOutboundUrl(url, { allowPrivate: true });
  } catch (e) {
    const reason = e instanceof SsrfBlockedError ? e.message : "destino inválido";
    return { conectou: false, latenciaMs: 0, erro: reason };
  }
  const ctrl = new AbortController();
  const timeout = setTimeout(() => ctrl.abort(), 4000);
  const res = await fetch(url, { method: "HEAD", signal: ctrl.signal }).catch(() => null);
  clearTimeout(timeout);
  const latency = Date.now() - inicio;
  if (res) return { conectou: true, latenciaMs: latency };
  return { conectou: false, latenciaMs: latency, erro: "no response" };
}

export async function checkTrunk(server: string, transport: string): Promise<ResultadoTronco> {
  const destino = parseSipServer(server, transport);
  if (!destino) {
    return { reachable: false, latency_ms: 0, error: "destino SIP inválido", status: "offline", motivo: "destino SIP inválido", metodo: "sip" };
  }

  // O caminho SIP mede TCP/TLS com Deno.connect e UDP com Deno.listenDatagram.
  // Quando nenhum socket esta disponivel no runtime, so o caminho HTTP responde
  // -- e ele nunca declara o tronco saudavel.
  if (SOCKET_DISPONIVEL) {
    const medicao = await medirSip(destino);
    // Medicao impossivel (sem API de UDP) nao vira "porta inalcancavel" nem
    // "reachable: true": o tronco fica degraded por falta de prova.
    if (medicao.erro?.startsWith(MOTIVO_SEM_UDP)) {
      return {
        reachable: false,
        latency_ms: 0,
        error: medicao.erro,
        status: "degraded",
        motivo: "medicao SIP indisponivel neste runtime; tronco nao verificado",
        metodo: "sip",
      };
    }
    const saude = classificarSaude({
      metodo: "sip",
      conectou: medicao.conectou,
      codigoSip: medicao.codigoSip,
      latenciaMs: medicao.latenciaMs,
      erro: medicao.erro,
    });

    if (saude.status !== "offline") {
      return {
        reachable: medicao.conectou,
        latency_ms: medicao.latenciaMs,
        error: undefined,
        status: saude.status,
        motivo: saude.motivo,
        metodo: "sip",
      };
    }

    // "offline" so vale se o host tambem nao responder por HTTP: porta SIP
    // bloqueada a partir do runner nao prova tronco fora do ar.
    const consolo = await medirHttp(destino);
    if (consolo.conectou) {
      return {
        reachable: true,
        latency_ms: medicao.latenciaMs,
        error: `porta SIP inalcancavel: ${medicao.erro ?? saude.motivo}`,
        status: "degraded",
        motivo: `host responde HTTP, porta SIP inalcancavel (${medicao.erro ?? saude.motivo})`,
        metodo: "sip",
      };
    }

    return {
      reachable: false,
      latency_ms: medicao.latenciaMs,
      error: medicao.erro ?? saude.motivo,
      status: "offline",
      motivo: saude.motivo,
      metodo: "sip",
    };
  }

  const http = await medirHttp(destino);
  const saude = classificarSaude({ metodo: "http", conectou: http.conectou, codigoSip: null, latenciaMs: http.latenciaMs, erro: http.erro });
  return {
    reachable: http.conectou,
    latency_ms: http.latenciaMs,
    error: http.conectou ? saude.motivo : http.erro,
    status: saude.status,
    motivo: saude.motivo,
    metodo: "http",
  };
}

 export const handler = async (req: Request): Promise<Response> => {
  const cors = buildCorsHeaders(req);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get("Authorization") ?? "";
    // Etapa 119: qualquer um com a service_role passaria como "cron". O job do
    // pg_cron manda o segredo do Vault como bearer opaco e a conferencia passa a
    // ser feita no banco, por public.token_cron_valido() -- o mesmo desenho do
    // 083/151. A service_role continua aceita porque e o que roda hoje.
    const bearer = authHeader.replace(/^Bearer\s+/i, "").trim();
    const isServiceRole = bearer.length > 0 &&
      bearer === (Deno.env.get("SUPABASE_SERVICE_ROLE_KEY") ?? "___");

     const supabaseUrl = Deno.env.get("SUPABASE_URL");
     const supabaseKey = Deno.env.get("SUPABASE_SERVICE_ROLE_KEY");
 
     if (!supabaseUrl || !supabaseKey) {
       throw new Error("Missing environment variables");
     }
 
     const supabase = createClient(supabaseUrl, supabaseKey, {
       auth: { persistSession: false, autoRefreshToken: false }
     });

    const isCron = isServiceRole || await tokenCronValido(supabase, bearer, 'trunk_health_cron_token');

    // Se chamada manual, valida admin
    if (!isCron) {
         const supabaseAnonKey = Deno.env.get("SUPABASE_ANON_KEY");
         if (!supabaseAnonKey) throw new Error("Missing SUPABASE_ANON_KEY");
 
         const userClient = createClient(supabaseUrl, supabaseAnonKey, {
           global: { headers: { Authorization: authHeader } },
           auth: { persistSession: false, autoRefreshToken: false }
         });
      const { data: { user } } = await userClient.auth.getUser();
      if (!user) {
        return new Response(JSON.stringify({ code: "UNAUTHORIZED", error: "Unauthorized" }), {
          status: 401, headers: { ...cors, "Content-Type": "application/json" },
        });
      }
      const { data: isAdmin } = await userClient.rpc("is_admin_user", { _user_id: user.id });
      if (!isAdmin) {
        return new Response(JSON.stringify({ code: "FORBIDDEN", error: "Forbidden" }), {
          status: 403, headers: { ...cors, "Content-Type": "application/json" },
        });
      }
    }

     const { data: trunks, error } = await supabase
       .from("voip_trunks")
       .select("id, name, sip_server, transport, failover_count")
       .eq("is_active", true);

    if (error) throw error;

    const results: Array<{ id: string; name: string; reachable: boolean; latency_ms: number; status: string; motivo: string; metodo: MetodoMedicao }> = [];

     const checks = (trunks ?? []).map(async (trunk) => {
       const result = await checkTrunk(trunk.sip_server, trunk.transport);
        const status = result.status;
        console.log(`Trunk ${trunk.name}: ${status} (${result.motivo}, metodo=${result.metodo}, ${result.latency_ms}ms)`);
 
        // Self-Healing Logic: Se estiver offline, tenta failover automático
        if (status === "offline") {
          console.log(`Trunk ${trunk.id} (${trunk.name}) is OFFLINE. Triggering self-healing...`);
          
          // Busca melhor alternativa saudável (maior prioridade)
          const { data: backupTrunk } = await supabase
            .from("voip_trunks")
            .select("id, name")
            .eq("is_active", true)
            .eq("last_health_status", "healthy")
            .neq("id", trunk.id)
            .order("priority", { ascending: false })
            .limit(1)
            .maybeSingle();
 
          if (backupTrunk) {
            console.log(`Found backup trunk: ${backupTrunk.name} (${backupTrunk.id})`);
            
            // Substitui atribuições de agentes do tronco falho pelo reserva
            const { error: swapError } = await supabase
              .from("agent_trunk_assignments")
              .update({ trunk_id: backupTrunk.id, updated_at: new Date().toISOString() })
              .eq("trunk_id", trunk.id);
 
            if (!swapError) {
              // Registra evento de failover no tronco falho
              const { error: failoverCountErr } = await supabase
                .from("voip_trunks")
                .update({ 
                  failover_count: (trunk.failover_count || 0) + 1,
                  last_failover_at: new Date().toISOString(),
                  failover_reason: "Offline status detected by auto-healthcheck"
                })
                .eq("id", trunk.id);
              if (failoverCountErr) console.error('voip-trunks-healthcheck: falha ao atualizar contador de failover', failoverCountErr);
                
               console.log(`Failover completed successfully from ${trunk.name} to ${backupTrunk.name}`);
               
               // Dispara a notificação para os agentes. O bearer é o token dedicado
               // (etapa 023); sem ele o notifier aceita só a service_role, uso legado.
               const tokenFailover = Deno.env.get('FAILOVER_NOTIFY_TOKEN');
               const aviso = fetchComPrazo(`${supabaseUrl}/functions/v1/voip-failover-notifier`, {
                 method: 'POST',
                 headers: {
                   'Authorization': `Bearer ${tokenFailover ?? supabaseKey}`,
                   'Content-Type': 'application/json'
                 },
                 body: JSON.stringify({
                   failed_trunk_id: trunk.id,
                   backup_trunk_id: backupTrunk.id,
                   reason: "Healthcheck failed (offline)"
                 })
               });
               // `await`: a função não pode encerrar antes do aviso sair (o runtime
               // cancelaria o fetch em voo e os agentes ficariam sem notificação).
               await aviso.catch(err => console.error("Error triggering notification:", err));
            } else {
              console.error(`Failover failed during DB update:`, swapError);
            }
          } else {
            console.warn(`No healthy backup trunk found for failover of ${trunk.name}`);
          }
        }
 
        // Parallelize DB updates per trunk
        const [checkRes, updateRes] = await Promise.all([
          supabase.from("voip_trunk_health_checks").insert({
            trunk_id: trunk.id,
            reachable: result.reachable,
            latency_ms: result.latency_ms,
            error_message: result.error ?? null,
          }),
          supabase.from("voip_trunks")
            .update({
              last_health_status: status,
              last_health_latency_ms: result.latency_ms,
              last_health_checked_at: new Date().toISOString(),
            })
            .eq("id", trunk.id)
        ]);
 
       if (checkRes.error) console.error(`Error logging health check for trunk ${trunk.id}:`, checkRes.error);
       if (updateRes.error) console.error(`Error updating trunk status ${trunk.id}:`, updateRes.error);
 
       return { id: trunk.id, name: trunk.name, reachable: result.reachable, latency_ms: result.latency_ms, status, motivo: result.motivo, metodo: result.metodo };
     });
 
     const allResults = await Promise.all(checks);
     results.push(...allResults);

    return new Response(JSON.stringify({ checked: results.length, results }), {
      status: 200, headers: { ...cors, "Content-Type": "application/json" },
    });
  } catch (e) {
     return internalErrorResponse(e, getCorrelationId(req), cors, { edge: 'voip-trunks-healthcheck' });
   }
 };
 
 if (import.meta.main) {
   serve(handler);
 }
