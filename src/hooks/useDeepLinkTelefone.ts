/**
 * Entrada de telefone vinda de outro sistema do ecossistema.
 *
 * Rota: /calls?tel=<numero>&origem=<sistema>&ref=<id>&nome=<nome>
 *
 * Regras que este hook respeita:
 * - DD-03 / DD-46: o dono de empresas e contatos e o Singu V2. A linha criada aqui
 *   em `contacts` e indice da ligacao (telefone + `source` + `external_id`), nunca
 *   cadastro: CNPJ, carteira, status e endereco nao sao escritos pelo Hello.
 * - A2 do plano: o numero chega preenchido no softphone, mas a ligacao NAO disca
 *   sozinha — quem clica no Hello aperta o botao.
 * - A query e limpa depois de consumida, para F5 nao repetir a acao.
 */
import { useEffect, useRef, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { supabase } from '@/integrations/supabase/client';
import { toast } from 'sonner';
import { logger } from '@/lib/logger';
import { isE164, normalizeBrPhone, stripNonDigits } from '@/lib/phone-normalization';

const log = logger.create('DeepLinkTelefone');

/** Sistemas que podem mandar um telefone para o Hello (Fase C do plano). */
const ORIGENS = [
  'singu',
  'champions',
  'supply',
  'finance',
  'dp',
  'loggi',
  'lalamove',
  'estoki',
  'zapp',
  'gifts',
] as const;

export type OrigemExterna = (typeof ORIGENS)[number];

export interface ChamadaExterna {
  /** Numero em E.164, pronto para o softphone. */
  telefone: string;
  origem: OrigemExterna | null;
  /** Id do registro na origem (vai para `contacts.external_id`). */
  ref: string | null;
  /** Nome que veio na URL ou o nome do contato encontrado no Hello. */
  nome: string | null;
}

const NOME_MAX = 120;
const REF_MAX = 120;

/** Normaliza o telefone da URL para E.164; null quando nao da para discar. */
export function normalizarTelefoneDeepLink(bruto: string | null): string | null {
  if (!bruto) return null;
  const limpo = bruto.trim();
  if (limpo.length === 0) return null;
  if (isE164(limpo)) return limpo;
  return normalizeBrPhone(limpo);
}

/** Aceita apenas os sistemas conhecidos; qualquer outro valor vira null. */
export function origemDeepLink(bruto: string | null): OrigemExterna | null {
  if (!bruto) return null;
  const chave = bruto.trim().toLowerCase();
  return (ORIGENS as readonly string[]).includes(chave) ? (chave as OrigemExterna) : null;
}

type Resolucao =
  | { ok: true; contatoId: string; nome: string | null; criado: boolean }
  | { ok: false; motivo: 'erro' };

/**
 * Acha o contato pelo telefone; cria quando nao existe.
 * Busca tanto o E.164 quanto os digitos puros porque o banco tem as duas formas
 * (`normalizePhoneForStorage` em useContacts.ts guarda E.164, registros antigos
 * vindos do Bitrix guardam digitos).
 */
export async function resolverContatoDoDeepLink(
  telefone: string,
  nome: string | null,
  origem: OrigemExterna | null,
  ref: string | null,
): Promise<Resolucao> {
  const digitos = stripNonDigits(telefone).replace(/^\+/, '');
  try {
    const { data, error } = await supabase
      .from('contacts')
      .select('id, name')
      .or(`phone.eq.${telefone},phone.eq.${digitos}`)
      .limit(1);

    if (error) throw error;

    const achado = data?.[0];
    if (achado) {
      return { ok: true, contatoId: achado.id, nome: achado.name ?? nome, criado: false };
    }

    const { data: criado, error: erroInsert } = await supabase
      .from('contacts')
      .insert({
        name: (nome ?? '').trim().slice(0, NOME_MAX) || telefone,
        phone: telefone,
        source: origem ?? 'deep-link',
        external_id: ref ? ref.slice(0, REF_MAX) : null,
      })
      .select('id, name')
      .single();

    if (erroInsert) throw erroInsert;

    return { ok: true, contatoId: criado.id, nome: criado.name ?? nome, criado: true };
  } catch (err: unknown) {
    log.error('Falha ao resolver contato do deep link', err);
    return { ok: false, motivo: 'erro' };
  }
}

/**
 * Le `?tel=&origem=&ref=&nome=` uma vez, limpa a query e devolve o numero pronto
 * para o softphone. Nao usa `useContacts` de proposito: aquele hook busca a lista
 * inteira de contatos no mount (useContacts.ts:418), custo que a tela de chamada
 * nao precisa pagar.
 */
export function useDeepLinkTelefone(): ChamadaExterna | null {
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const consumido = useRef(false);
  const [chamada, setChamada] = useState<ChamadaExterna | null>(null);

  const tel = searchParams.get('tel');

  useEffect(() => {
    if (consumido.current) return;
    if (!tel) return;
    consumido.current = true;

    const origem = origemDeepLink(searchParams.get('origem'));
    const ref = searchParams.get('ref');
    const nomeUrl = (searchParams.get('nome') ?? '').trim() || null;
    const telefone = normalizarTelefoneDeepLink(tel);

    navigate('/calls', { replace: true });

    if (!telefone) {
      toast.error('Telefone invalido no link', {
        description: `Nao foi possivel discar "${tel}". Confira o numero no sistema de origem.`,
      });
      return;
    }

    setChamada({ telefone, origem, ref, nome: nomeUrl });

    let ativo = true;
    void resolverContatoDoDeepLink(telefone, nomeUrl, origem, ref).then((r) => {
      if (!ativo) return;
      if (!r.ok) {
        toast.warning('Numero pronto para discar, mas o contato nao foi registrado.');
        return;
      }
      if (r.criado) {
        toast.success('Contato criado para este telefone.');
      }
      setChamada((atual) => (atual ? { ...atual, nome: r.nome ?? atual.nome } : atual));
    });

    return () => {
      ativo = false;
    };
    // Motivo: a acao roda uma unica vez por entrada na rota, guardada por `consumido`;
    // incluir `searchParams`/`navigate` reexecutaria o efeito apos o `navigate` de limpeza.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [tel]);

  return chamada;
}
