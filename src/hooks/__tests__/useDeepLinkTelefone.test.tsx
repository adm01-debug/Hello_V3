import { describe, it, expect, vi, beforeEach } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { createElement, type ReactNode } from 'react';
import { MemoryRouter } from 'react-router-dom';
import {
  normalizarTelefoneDeepLink,
  origemDeepLink,
  resolverContatoDoDeepLink,
  useDeepLinkTelefone,
} from '../useDeepLinkTelefone';

const estado = {
  buscaRetorno: { data: [] as Array<{ id: string; name: string }>, error: null as unknown },
  insertRetorno: { data: { id: 'novo-1', name: 'Novo' } as { id: string; name: string } | null, error: null as unknown },
  ultimoInsert: null as Record<string, unknown> | null,
  ultimoOr: '' as string,
};

vi.mock('@/integrations/supabase/client', () => {
  const builder = () => {
    const b: Record<string, unknown> = {};
    b.select = vi.fn(() => b);
    b.or = vi.fn((filtro: string) => {
      estado.ultimoOr = filtro;
      return b;
    });
    b.limit = vi.fn(() => Promise.resolve(estado.buscaRetorno));
    b.insert = vi.fn((payload: Record<string, unknown>) => {
      estado.ultimoInsert = payload;
      return b;
    });
    b.single = vi.fn(() => Promise.resolve(estado.insertRetorno));
    return b;
  };
  return { supabase: { from: vi.fn(() => builder()) } };
});

const { toastMock, navigateMock } = vi.hoisted(() => ({
  toastMock: { success: vi.fn(), error: vi.fn(), warning: vi.fn() },
  navigateMock: vi.fn(),
}));
vi.mock('sonner', () => ({ toast: toastMock }));

vi.mock('react-router-dom', async () => {
  const real = await vi.importActual<typeof import('react-router-dom')>('react-router-dom');
  return { ...real, useNavigate: () => navigateMock };
});

function wrapper(rota: string) {
  return ({ children }: { children: ReactNode }) =>
    createElement(MemoryRouter, { initialEntries: [rota] }, children);
}

beforeEach(() => {
  vi.clearAllMocks();
  estado.buscaRetorno = { data: [], error: null };
  estado.insertRetorno = { data: { id: 'novo-1', name: 'Novo' }, error: null };
  estado.ultimoInsert = null;
  estado.ultimoOr = '';
});

describe('normalizarTelefoneDeepLink', () => {
  it('mantem E.164 que já chega pronto', () => {
    expect(normalizarTelefoneDeepLink('+5511987654321')).toBe('+5511987654321');
  });

  it('normaliza celular com máscara', () => {
    expect(normalizarTelefoneDeepLink('(11) 98765-4321')).toBe('+5511987654321');
  });

  it('normaliza fixo de 10 dígitos', () => {
    expect(normalizarTelefoneDeepLink('1133334444')).toBe('+551133334444');
  });

  it('aceita 13 dígitos com 55 na frente', () => {
    expect(normalizarTelefoneDeepLink('5511987654321')).toBe('+5511987654321');
  });

  it('recusa número curto, vazio e nulo', () => {
    expect(normalizarTelefoneDeepLink('1234')).toBeNull();
    expect(normalizarTelefoneDeepLink('   ')).toBeNull();
    expect(normalizarTelefoneDeepLink(null)).toBeNull();
  });
});

describe('origemDeepLink', () => {
  it('aceita sistema conhecido, em qualquer caixa', () => {
    expect(origemDeepLink('singu')).toBe('singu');
    expect(origemDeepLink('  SUPPLY ')).toBe('supply');
  });

  it('recusa sistema desconhecido e vazio', () => {
    expect(origemDeepLink('qualquer-coisa')).toBeNull();
    expect(origemDeepLink(null)).toBeNull();
  });
});

describe('resolverContatoDoDeepLink', () => {
  it('devolve o contato existente sem inserir', async () => {
    estado.buscaRetorno = { data: [{ id: 'c1', name: 'Maria' }], error: null };
    const r = await resolverContatoDoDeepLink('+5511987654321', null, 'singu', 'ref-9');
    expect(r).toEqual({ ok: true, contatoId: 'c1', nome: 'Maria', criado: false });
    expect(estado.ultimoInsert).toBeNull();
  });

  it('busca pelo E.164 e pelos dígitos puros', async () => {
    estado.buscaRetorno = { data: [{ id: 'c1', name: 'Maria' }], error: null };
    await resolverContatoDoDeepLink('+5511987654321', null, null, null);
    expect(estado.ultimoOr).toBe('phone.eq.+5511987654321,phone.eq.5511987654321');
  });

  it('cria com origem em source e ref em external_id', async () => {
    const r = await resolverContatoDoDeepLink('+5511987654321', 'Maria Silva', 'supply', 'ped-123');
    expect(r.ok).toBe(true);
    expect(estado.ultimoInsert).toEqual({
      name: 'Maria Silva',
      phone: '+5511987654321',
      source: 'supply',
      external_id: 'ped-123',
    });
  });

  it('usa o telefone como nome quando nenhum nome veio', async () => {
    await resolverContatoDoDeepLink('+5511987654321', null, null, null);
    expect(estado.ultimoInsert).toEqual({
      name: '+5511987654321',
      phone: '+5511987654321',
      source: 'deep-link',
      external_id: null,
    });
  });

  it('corta nome acima de 120 caracteres', async () => {
    await resolverContatoDoDeepLink('+5511987654321', 'x'.repeat(200), null, null);
    expect((estado.ultimoInsert?.name as string).length).toBe(120);
  });

  it('devolve erro quando a busca falha', async () => {
    estado.buscaRetorno = { data: [], error: { message: 'boom' } };
    const r = await resolverContatoDoDeepLink('+5511987654321', null, null, null);
    expect(r).toEqual({ ok: false, motivo: 'erro' });
  });

  it('devolve erro quando o insert falha', async () => {
    estado.insertRetorno = { data: null, error: { message: '42501' } };
    const r = await resolverContatoDoDeepLink('+5511987654321', null, null, null);
    expect(r).toEqual({ ok: false, motivo: 'erro' });
  });
});

describe('useDeepLinkTelefone', () => {
  it('sem ?tel= não faz nada', async () => {
    const { result } = renderHook(() => useDeepLinkTelefone(), { wrapper: wrapper('/calls') });
    expect(result.current).toBeNull();
    expect(navigateMock).not.toHaveBeenCalled();
  });

  it('entrega o telefone normalizado e limpa a query', async () => {
    const { result } = renderHook(() => useDeepLinkTelefone(), {
      wrapper: wrapper('/calls?tel=(11)98765-4321&origem=singu&ref=emp-1&nome=Maria'),
    });
    await waitFor(() => expect(result.current?.telefone).toBe('+5511987654321'));
    expect(result.current?.origem).toBe('singu');
    expect(result.current?.ref).toBe('emp-1');
    expect(navigateMock).toHaveBeenCalledWith('/calls', { replace: true });
  });

  it('avisa e não devolve chamada quando o número é inválido', async () => {
    const { result } = renderHook(() => useDeepLinkTelefone(), {
      wrapper: wrapper('/calls?tel=123&origem=singu'),
    });
    await waitFor(() => expect(toastMock.error).toHaveBeenCalled());
    expect(result.current).toBeNull();
    expect(navigateMock).toHaveBeenCalledWith('/calls', { replace: true });
  });

  it('avisa quando cria o contato', async () => {
    renderHook(() => useDeepLinkTelefone(), { wrapper: wrapper('/calls?tel=11987654321') });
    await waitFor(() => expect(toastMock.success).toHaveBeenCalledWith('Contato criado para este telefone.'));
  });

  it('usa o nome do contato achado no banco', async () => {
    estado.buscaRetorno = { data: [{ id: 'c1', name: 'Maria do Banco' }], error: null };
    const { result } = renderHook(() => useDeepLinkTelefone(), {
      wrapper: wrapper('/calls?tel=11987654321&nome=Maria'),
    });
    await waitFor(() => expect(result.current?.nome).toBe('Maria do Banco'));
    expect(toastMock.success).not.toHaveBeenCalled();
  });

  it('mantém o número discável quando o registro do contato falha', async () => {
    estado.insertRetorno = { data: null, error: { message: 'rls' } };
    const { result } = renderHook(() => useDeepLinkTelefone(), {
      wrapper: wrapper('/calls?tel=11987654321'),
    });
    await waitFor(() => expect(toastMock.warning).toHaveBeenCalled());
    expect(result.current?.telefone).toBe('+5511987654321');
  });
});
