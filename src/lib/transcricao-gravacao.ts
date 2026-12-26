/**
 * Transcrever uma gravação manda a voz do cliente a um serviço de IA de fora. A regra do dono é não
 * enviar dado de pessoa para fora, então vem desligada; só ele libera. Para religar são dois lugares:
 * `VITE_TRANSCRICAO_GRAVACAO=ligada` no build e o secret `TRANSCRICAO_GRAVACAO=ligada` da edge
 * `transcribe-recording`, que recusa sozinha enquanto o dela não estiver ligado.
 */
export const transcricaoLigada = (): boolean => import.meta.env.VITE_TRANSCRICAO_GRAVACAO === 'ligada';

export const AVISO_TRANSCRICAO_DESLIGADA =
  'A transcrição está desligada: ela enviaria a voz do cliente para um serviço de fora. Só a diretoria pode liberar.';
