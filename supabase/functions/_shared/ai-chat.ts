// Chat de IA com reserva: tenta os provedores na ordem configurada e pula o que nao tem chave.
//
// AI_CHAT_PROVEDORES (opcional) muda a ordem ou desliga um deles: 'deepseek,openrouter' e o padrao.
// AI_CHAT_MODELO_RESERVA (opcional) troca o modelo do OpenRouter sem publicar: ele retira modelos de circulacao
// (foi o que houve com o gemini-2.5-flash, que estas funcoes usavam).
//
// Antes de gastar, pede uma vaga no teto do dia (`ia_reservar`, configurado em system_settings). Sem vaga, ou sem
// conseguir contar, nao chama ninguem.
//
// Enquanto a DEEPSEEK_API_KEY nao existir no projeto, o OpenRouter atende sozinho. Cadastrada a chave, a
// DeepSeek assume sem publicar nada, e o OpenRouter fica para quando ela falhar.

import { createClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { AI_CHAT_DEFAULTS, AI_CHAT_MODEL, AI_CHAT_URL } from './ai-gateway.ts';
import { chaveServico } from './chaves.ts';
import { fetchComPrazo, resilientFetch } from './resilience.ts';

type NomeDoProvedor = 'deepseek' | 'openrouter';

interface Provedor {
  nome: NomeDoProvedor;
  url: string;
  chave: string;
  modelo: string;
  campos: Record<string, unknown>;
}

const ORDEM_PADRAO = 'deepseek,openrouter';
const MODELO_DA_RESERVA = 'google/gemini-2.5-flash-lite';

/** Nenhum provedor atendeu. `message` ja e o texto para a pessoa. */
export class IaIndisponivelError extends Error {
  constructor(readonly motivo: 'sem_chave' | 'sem_credito' | 'sem_resposta' | 'teto_do_dia' | 'sem_contagem') {
    super({
      sem_chave: 'A inteligência artificial está sem chave de acesso válida. Avise um administrador.',
      sem_credito: 'Os créditos de inteligência artificial acabaram. Avise um administrador.',
      sem_resposta: 'A inteligência artificial não respondeu agora. Tente de novo em alguns minutos.',
      teto_do_dia: 'O limite de uso da inteligência artificial para hoje foi atingido. Ela volta amanhã.',
      sem_contagem: 'Não foi possível conferir o limite de uso da inteligência artificial. Tente de novo em alguns minutos.',
    }[motivo]);
    this.name = 'IaIndisponivelError';
  }
}

export interface OpcoesDoChat {
  /** Tenta ate tres vezes em cada provedor, com disjuntor. Para quem nao esta com a pessoa esperando na ligacao. */
  insistir?: boolean;
  /** Prazo de cada envio, em milissegundos. */
  prazoMs?: number;
  /** Como enviar. Existe para o teste. */
  enviar?: (url: string, init: RequestInit, provedor: NomeDoProvedor) => Promise<Response>;
  /** Pede a vaga do dia. Lanca se nao conseguir contar. Existe para o teste. */
  reservar?: (funcao: string) => Promise<boolean>;
  /** Le a configuracao; existe para o teste. */
  ler?: (nome: string) => string | undefined;
}

function provedores(ler: (nome: string) => string | undefined): Provedor[] {
  const modeloDaReserva = ler('AI_CHAT_MODELO_RESERVA')?.trim() || MODELO_DA_RESERVA;
  const conhecidos: Record<NomeDoProvedor, Provedor> = {
    deepseek: {
      nome: 'deepseek',
      url: AI_CHAT_URL,
      chave: ler('DEEPSEEK_API_KEY')?.trim() ?? '',
      modelo: AI_CHAT_MODEL,
      campos: AI_CHAT_DEFAULTS,
    },
    openrouter: {
      nome: 'openrouter',
      url: 'https://openrouter.ai/api/v1/chat/completions',
      chave: ler('OPENROUTER_API_KEY')?.trim() ?? '',
      modelo: modeloDaReserva,
      campos: { model: modeloDaReserva },
    },
  };
  const ordem = [...new Set((ler('AI_CHAT_PROVEDORES')?.trim() || ORDEM_PADRAO).split(',').map((n) => n.trim().toLowerCase()))];
  return ordem.flatMap((nome) => {
    const provedor = Object.hasOwn(conhecidos, nome) ? conhecidos[nome as NomeDoProvedor] : undefined;
    if (!provedor) console.error(`[ai-chat] provedor desconhecido em AI_CHAT_PROVEDORES: ${nome}`);
    return provedor?.chave ? [provedor] : [];
  });
}

async function reservarNoBanco(funcao: string): Promise<boolean> {
  const servico = createClient(Deno.env.get('SUPABASE_URL')!, chaveServico());
  const { data, error } = await servico.rpc('ia_reservar', { p_funcao: funcao });
  if (error) throw error;
  return (data as { permitido?: unknown } | null)?.permitido === true;
}

/** Envia a conversa ao primeiro provedor que atender. Lanca `IaIndisponivelError` se nenhum atender. */
export async function conversarComIa(
  funcao: string,
  corpo: Record<string, unknown>,
  { insistir = false, prazoMs, enviar, reservar = reservarNoBanco, ler = (n) => Deno.env.get(n) }: OpcoesDoChat = {},
): Promise<{ resposta: Response; modelo: string }> {
  const disponiveis = provedores(ler);
  if (!disponiveis.length) {
    console.error('[ai-chat] nenhum provedor com chave cadastrada');
    throw new IaIndisponivelError('sem_chave');
  }
  let temVaga: boolean;
  try {
    temVaga = await reservar(funcao);
  } catch (erro) {
    console.error(`[ai-chat] ${funcao}: teto do dia nao conferido:`, erro);
    throw new IaIndisponivelError('sem_contagem');
  }
  if (!temVaga) {
    console.warn(`[ai-chat] ${funcao}: teto do dia atingido`);
    throw new IaIndisponivelError('teto_do_dia');
  }
  const envia = enviar ?? ((url, init, nome) =>
    insistir
      ? resilientFetch(`ia:${funcao}:${nome}`, url, init, {
        retry: { retries: 2, baseDelayMs: 400 },
        breaker: { failureThreshold: 5, openDurationMs: 30_000 },
        timeoutMs: prazoMs,
      })
      : fetchComPrazo(url, init, prazoMs));
  const motivos = new Set<IaIndisponivelError['motivo']>();
  for (const { nome, url, chave, modelo, campos } of disponiveis) {
    try {
      const resposta = await envia(url, {
        method: 'POST',
        headers: { Authorization: `Bearer ${chave}`, 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...corpo, ...campos }),
      }, nome);
      if (resposta.ok) return { resposta, modelo };
      // 401: a chave existe, mas o provedor nao aceita.
      motivos.add(resposta.status === 401 ? 'sem_chave' : resposta.status === 402 ? 'sem_credito' : 'sem_resposta');
      console.error(`[ai-chat] ${nome} recusou [${resposta.status}]: ${(await resposta.text()).slice(0, 300)}`);
    } catch (erro) {
      motivos.add('sem_resposta');
      console.error(`[ai-chat] ${nome} sem resposta:`, erro);
    }
  }
  const [motivo] = motivos;
  throw new IaIndisponivelError(motivos.size === 1 ? motivo : 'sem_resposta');
}
