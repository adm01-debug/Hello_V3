import type { SupabaseClient } from 'https://esm.sh/@supabase/supabase-js@2';
import { CircuitOpenError, resilientFetch } from '../_shared/resilience.ts';
import { BUCKET_GRAVACOES } from '../_shared/gravacao.ts';
import { montarTrechos, type Trecho } from './trechos.ts';

// deno-lint-ignore no-explicit-any
export type Admin = SupabaseClient<any, 'public', any>;

export type Resultado =
  | { situacao: 'pronta'; trechos: Trecho[]; reaproveitada: boolean }
  | { situacao: 'recusada'; status: number; code: string; error: string };

/**
 * O que contar no gasto quando nao ha texto (`transcricao_falhar`):
 * incerto = pode ter sido cobrado · nao_cobrado = o problema e desta gravacao · servico_recusou = chave, credito ou
 * limite do servico: ninguem perde a vez · sem_fala = cobrado, e nao adianta repetir.
 */
type Desfecho = 'incerto' | 'nao_cobrado' | 'servico_recusou' | 'sem_fala';

const recusar = (status: number, code: string, error: string): Resultado => ({ situacao: 'recusada', status, code, error });
const EM_ANDAMENTO = recusar(409, 'TRANSCRICAO_EM_ANDAMENTO', 'Esta gravação já está sendo transcrita. Tente de novo em instantes.');
const INDISPONIVEL = recusar(503, 'UPSTREAM_UNAVAILABLE', 'Erro no serviço de transcrição');

// Teto de tamanho: o arquivo inteiro e enviado para o STT, entao o custo e o tempo de resposta sao proporcionais ao
// tamanho (A-129 / etapa 048).
const MAX_AUDIO_BYTES = 25 * 1024 * 1024;

/**
 * Transcreve uma gravacao, para quem clicou e para a tarefa agendada. Um envio por gravacao: quem reserva paga; quem
 * chega junto espera; quem chega depois recebe o texto guardado. A reserva tambem confere o teto do mes.
 * Quem chama ja conferiu a permissao.
 */
export async function transcreverGravacao(
  admin: Admin,
  gravacao: { id: string; caminho: string | null; pedidaPor: string | null },
  chave: string,
): Promise<Resultado> {
  const { data: vaga, error: vagaError } = await admin.rpc('transcricao_reservar', {
    p_gravacao: gravacao.id,
    p_usuario: gravacao.pedidaPor,
  });
  if (vagaError) throw vagaError;
  if (vaga?.situacao === 'pronta') {
    const { data: guardados, error: guardadosError } = await admin
      .from('call_transcriptions')
      .select('speaker, text, start_time, end_time')
      .eq('gravacao_id', gravacao.id)
      .order('start_time', { ascending: true });
    if (guardadosError) throw guardadosError;
    return { situacao: 'pronta', trechos: guardados as Trecho[], reaproveitada: true };
  }
  if (vaga?.situacao === 'sem_texto') {
    return recusar(429, 'TETO_DO_MES', 'O limite de transcrição deste mês foi usado. Esta ligação pode ser transcrita no mês que vem.');
  }
  if (vaga?.situacao === 'configuracao_invalida') {
    return recusar(503, 'CONFIGURACAO_INVALIDA', 'A transcrição está parada: o limite do mês está mal configurado. Os administradores já foram avisados.');
  }
  if (vaga?.situacao === 'sem_fala') return recusar(422, 'SEM_FALA', 'Esta ligação já foi analisada e não tem fala.');
  if (vaga?.situacao !== 'reservada') return EM_ANDAMENTO;

  let desfecho: Desfecho = 'nao_cobrado';
  let segundos: number | null = null;
  let concluida = false;
  try {
    // Depois da reserva de proposito: arquivo ausente conta como tentativa e sai da frente da fila.
    if (!gravacao.caminho) return recusar(404, 'SEM_AUDIO', 'Esta ligação não tem áudio');
    const { data: arquivo, error: downloadError } = await admin.storage.from(BUCKET_GRAVACOES).download(gravacao.caminho);
    if (downloadError || !arquivo) {
      console.error('Failed to download file:', downloadError);
      return recusar(404, 'NOT_FOUND', 'Arquivo não encontrado');
    }
    if (arquivo.size > MAX_AUDIO_BYTES) return recusar(413, 'BAD_REQUEST', 'Arquivo maior que o limite de 25MB');

    const formData = new FormData();
    formData.append('file', arquivo, `gravacao.${gravacao.caminho.split('.').pop()}`);
    formData.append('model_id', 'scribe_v3');
    formData.append('language_code', 'por');
    formData.append('diarize', 'true');
    formData.append('tag_audio_events', 'true');

    let response: Response;
    // Daqui em diante, na duvida, foi cobrado.
    desfecho = 'incerto';
    try {
      response = await resilientFetch(
        'elevenlabs:stt',
        'https://api.elevenlabs.io/v1/speech-to-text',
        { method: 'POST', headers: { 'xi-api-key': chave }, body: formData },
        // Ligacao longa passa dos 15 s do prazo padrao, e cada nova tentativa seria cobrada de novo.
        { timeoutMs: 120_000, retry: { retries: 0 }, breaker: { failureThreshold: 5, openDurationMs: 30_000 } },
      );
    } catch (err) {
      console.error('ElevenLabs resilient error:', err);
      if (err instanceof CircuitOpenError || (err as { status?: number }).status === 429) desfecho = 'servico_recusou';
      return INDISPONIVEL;
    }
    if (!response.ok) {
      console.error('ElevenLabs API error:', response.status);
      desfecho = [401, 402, 403].includes(response.status) ? 'servico_recusou' : 'nao_cobrado';
      return INDISPONIVEL;
    }

    const resposta = await response.json();
    segundos = Number.isFinite(resposta.audio_duration_secs) ? resposta.audio_duration_secs : null;
    const trechos = montarTrechos(resposta);
    if (trechos.length === 0) {
      desfecho = 'sem_fala';
      return recusar(422, 'SEM_FALA', 'O serviço não encontrou fala nesta ligação.');
    }

    const { data: gravou, error: gravouError } = await admin.rpc('transcricao_concluir', {
      p_gravacao: gravacao.id,
      p_reserva: vaga.reserva,
      p_trechos: trechos,
      p_segundos: segundos,
    });
    if (gravouError) throw gravouError;
    concluida = true;
    // Outra chamada retomou a reserva (esta passou de 5 minutos): o texto que vale e o dela.
    return gravou === true ? { situacao: 'pronta', trechos, reaproveitada: false } : EM_ANDAMENTO;
  } finally {
    // Qualquer saida sem texto guardado libera a vaga e fecha a conta.
    if (!concluida) {
      const { error: falharError } = await admin.rpc('transcricao_falhar', {
        p_gravacao: gravacao.id,
        p_reserva: vaga.reserva,
        p_desfecho: desfecho,
        p_segundos: segundos,
      });
      if (falharError) console.error('Falha ao liberar a vaga da transcricao:', falharError);
    }
  }
}
