import { render, screen, within } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const resposta = vi.hoisted(() => ({ data: [] as unknown[] | null, error: null as unknown }));

vi.mock('@/integrations/supabase/client', () => {
  const consulta: Record<string, unknown> = {};
  for (const m of ['select', 'eq', 'order']) consulta[m] = () => consulta;
  consulta.limit = () => Promise.resolve(resposta);
  return { supabase: { from: () => consulta } };
});

import { CustomerJourneyTimeline } from '../CustomerJourneyTimeline';

const chamada = {
  id: 'i1', interaction_type: 'call', direction: 'inbound', created_at: '2026-12-30T13:00:00Z',
  summary: 'Pediu orçamento de canecas', sentiment: 'positive', duration_seconds: 90, agent_name: 'Ana',
  topics: ['orçamento', 'canecas', 'prazo', 'frete'],
};
const nota = { id: 'i2', interaction_type: 'note', created_at: '2026-12-28T13:00:00Z', summary: 'Prefere e-mail', sentiment: 'negativo' };

describe('CustomerJourneyTimeline', () => {
  beforeEach(() => { resposta.data = []; resposta.error = null; });

  it('junta interacoes, alertas e a criacao do contato, do mais novo para o mais antigo', async () => {
    resposta.data = [{ id: 'a1', title: 'Cliente em risco', message: 'Sem retorno há 5 dias', severity: 'critical', created_at: '2026-12-29T13:00:00Z' }];
    render(<CustomerJourneyTimeline contactId="c1" interactions={[nota, chamada]} contactCreatedAt="2026-12-01T13:00:00Z" />);

    await screen.findByText('Cliente em risco');
    const titulos = screen.getAllByRole('listitem').map((li) => within(li).getByText(/^(Chamada recebida|Cliente em risco|Nota|Contato criado)$/).textContent);
    expect(titulos).toEqual(['Chamada recebida', 'Cliente em risco', 'Nota', 'Contato criado']);
    expect(screen.getByText('frete')).toBeInTheDocument();
  });

  it('resume quantidade, tempo medio e sentimento', () => {
    render(<CustomerJourneyTimeline contactId="c1" interactions={[nota, chamada]} />);
    const valor = (rotulo: string) => screen.getByText(rotulo).nextElementSibling?.textContent;
    expect(valor('Interações')).toBe('2');
    expect(valor('Chamadas')).toBe('1');
    expect(valor('Tempo médio')).toBe('1:30');
    expect(valor('Sentimento positivo')).toBe('50%');
  });

  it('avisa quando os alertas nao carregam, sem esconder as interacoes', async () => {
    resposta.data = null;
    resposta.error = { message: 'falhou' };
    render(<CustomerJourneyTimeline contactId="c1" interactions={[chamada]} />);
    expect(await screen.findByRole('alert')).toBeInTheDocument();
    expect(screen.getByText('Chamada recebida')).toBeInTheDocument();
  });
});
