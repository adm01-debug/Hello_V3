// Regra do dono: a voz do cliente não vai para serviço de IA de fora. Desligada por padrão, a
// transcrição não chama a função nem registra acesso; a tela diz o motivo.
import { act, renderHook, waitFor } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const { invoke, registrar } = vi.hoisted(() => ({ invoke: vi.fn(), registrar: vi.fn() }));
vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn() } }));
vi.mock('@/hooks/useAuditLog', () => ({
  useAuditLog: () => ({ logCallRecordingDownload: vi.fn(), logCallTranscriptionAccess: registrar }),
}));
vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({ select: () => ({ order: () => ({ range: () => Promise.resolve({ data: [], error: null, count: 0 }) }) }) }),
    functions: { invoke },
  },
}));

import { toast } from 'sonner';
import { useRecordings, type Recording } from '@/hooks/useRecordings';
import { AVISO_TRANSCRICAO_DESLIGADA, transcricaoLigada } from '@/lib/transcricao-gravacao';

const gravacao = { id: 'r1', file_path: 'a/b.webm', call_session_id: 's1' } as Recording;

describe('transcrição de gravação', () => {
  beforeEach(() => { vi.unstubAllEnvs(); vi.clearAllMocks(); });

  it('desligada por padrão: avisa e não envia nada', async () => {
    const { result } = renderHook(() => useRecordings());
    await waitFor(() => expect(result.current.loading).toBe(false));
    await act(async () => { await result.current.handleTranscribe(gravacao); });
    expect(toast.info).toHaveBeenCalledWith(AVISO_TRANSCRICAO_DESLIGADA);
    expect(invoke).not.toHaveBeenCalled();
    expect(registrar).not.toHaveBeenCalled();
  });

  it('só o valor exato "ligada" libera', () => {
    for (const valor of ['', 'desligada', 'true', '1', 'Ligada']) {
      vi.stubEnv('VITE_TRANSCRICAO_GRAVACAO', valor);
      expect(transcricaoLigada()).toBe(false);
    }
    vi.stubEnv('VITE_TRANSCRICAO_GRAVACAO', 'ligada');
    expect(transcricaoLigada()).toBe(true);
  });
});
