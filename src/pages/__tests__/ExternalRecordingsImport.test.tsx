import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen, fireEvent, waitFor } from '@testing-library/react';

const { invokeMock } = vi.hoisted(() => ({ invokeMock: vi.fn() }));

vi.mock('@/hooks/usePageTitle', () => ({ usePageTitle: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: { functions: { invoke: invokeMock } },
}));

import ExternalRecordingsImport from '../ExternalRecordingsImport';

describe('ExternalRecordingsImport', () => {
  beforeEach(() => { vi.clearAllMocks(); });

  it('nao afirma importacao quando a edge nao importou nada', async () => {
    // A edge criava uma linha "<grupo>.placeholder" por grupo e a tela dizia
    // "Importacao concluida: N registros" - gravacao fantasma, sem audio, sem sessao.
    invokeMock.mockResolvedValue({
      data: {
        configurado: true,
        conectado: true,
        grupos_encontrados: 4,
        gravacoes_importadas: 0,
        motivo: 'Exige OnlineMeetingArtifact.Read.All',
      },
      error: null,
    });

    render(<ExternalRecordingsImport />);
    fireEvent.click(screen.getByRole('button', { name: /consultar teams/i }));

    await waitFor(() => expect(screen.getByText(/grupos encontrados/i)).toBeTruthy());
    expect(screen.getByText('0')).toBeTruthy();
    expect(screen.getByText(/OnlineMeetingArtifact.Read.All/)).toBeTruthy();
    expect(screen.queryByText(/importação concluída/i)).toBeNull();
  });

  it('mostra a instrucao do Entra ID quando o Teams nao esta configurado', async () => {
    invokeMock.mockResolvedValue({
      data: { error: 'Microsoft Teams nao configurado', detail: 'Defina os secrets MS_TENANT_ID, MS_CLIENT_ID e MS_CLIENT_SECRET' },
      error: { message: 'Edge Function returned a non-2xx status code' },
    });

    render(<ExternalRecordingsImport />);
    fireEvent.click(screen.getByRole('button', { name: /consultar teams/i }));

    await waitFor(() => expect(screen.getByText(/MS_TENANT_ID/)).toBeTruthy());
  });

  it('nao oferece Zoom nem Google Meet como disponivel', () => {
    render(<ExternalRecordingsImport />);
    expect(screen.getByRole('button', { name: /não disponível/i })).toBeDisabled();
  });
});
