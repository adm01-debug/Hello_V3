/** Um item de `words` do servico de transcricao: palavra, espaco ou som ("(risos)"). */
export type Palavra = {
  text: string;
  type?: string;
  start?: number | null;
  end?: number | null;
  speaker_id?: string | null;
};

export type Trecho = { speaker: string; text: string; start_time: number; end_time: number };

/**
 * Junta as palavras em trechos por pessoa, na ordem da conversa. Os espacos ja vem como itens
 * proprios. Resposta sem `words` vira um trecho so: o texto pago nunca se perde.
 */
export function montarTrechos(resposta: { text?: string; words?: Palavra[] | null }): Trecho[] {
  const trechos: Trecho[] = [];
  for (const p of resposta.words ?? []) {
    const ultimo = trechos.at(-1);
    const speaker = p.speaker_id ?? ultimo?.speaker ?? 'Speaker';
    if (ultimo?.speaker === speaker) {
      ultimo.text += p.text;
      ultimo.end_time = p.end ?? ultimo.end_time;
    } else {
      trechos.push({ speaker, text: p.text, start_time: p.start ?? 0, end_time: p.end ?? p.start ?? 0 });
    }
  }
  const limpos = trechos.map((t) => ({ ...t, text: t.text.trim() })).filter((t) => t.text);
  const inteiro = resposta.text?.trim();
  if (limpos.length === 0 && inteiro) {
    return [{ speaker: 'Speaker', text: inteiro, start_time: 0, end_time: 0 }];
  }
  return limpos;
}
