import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { renderHook, act } from '@testing-library/react';

const makeChain = (result: { data: unknown; error: unknown }) => {
  const c: Record<string, unknown> = {};
  ['select', 'order', 'eq', 'gte', 'lte', 'lt', 'gt', 'is', 'in', 'or', 'match', 'range', 'limit', 'contains', 'maybeSingle', 'single'].forEach((m) => {
    c[m] = vi.fn(() => c);
  });
  (c as { then: (r: (v: unknown) => void) => void }).then = (resolve) => resolve(result);
  return c;
};

// Etapa 118: o hook le agents.max_concurrent_calls. 'hold-1' cobre as tabelas
// de hold; o campo do agente vem controlado por `limiteDoAgente`.
let limiteDoAgente: number | undefined = undefined;
vi.mock('@/integrations/supabase/client', () => {
  return {
    supabase: {
      from: vi.fn(() => ({
        select: vi.fn(() => makeChain({ data: { id: 'hold-1', max_concurrent_calls: limiteDoAgente }, error: null })),
        insert: vi.fn().mockResolvedValue({ data: [{ id: '1' }], error: null }),
        update: vi.fn(() => makeChain({ data: null, error: null })),
        delete: vi.fn(() => makeChain({ data: null, error: null })),
      })),
      rpc: vi.fn().mockResolvedValue({ data: [], error: null }),
      channel: vi.fn(() => ({ on: vi.fn().mockReturnThis(), subscribe: vi.fn().mockReturnThis() })),
      removeChannel: vi.fn(),
      auth: { getUser: vi.fn().mockResolvedValue({ data: { user: { id: 'u1' } }, error: null }) },
    },
  };
});

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() } }));

vi.mock('@/contexts/AuthContext', () => ({
  useAuthContext: () => ({ user: { id: 'u1' }, profile: { id: 'u1', agent_id: 'ag-1', full_name: 'Agente Teste', role: 'agent' as const }, loading: false }),
}));

import { useMultiChannelCall } from '../useMultiChannelCall';
import type { CallChannel } from '../useMultiChannelCall';

describe('limite de chamadas simultaneas do agente (etapa 118)', () => {
  it('respeita max_concurrent_calls = 1 do agente em vez do 3 do navegador', async () => {
    limiteDoAgente = 1;
    const { result } = renderHook(() => useMultiChannelCall());
    // espera a leitura do agente chegar ao estado
    await act(async () => { await Promise.resolve(); });
    expect(result.current.maxCalls).toBe(1);

    await act(async () => {
      await result.current.initiateCall('phone' as CallChannel, '+5511999999999', 'Teste', { skipComplianceCheck: true });
    });
    expect(result.current.activeCalls).toHaveLength(1);

    let segunda = null as unknown;
    await act(async () => {
      segunda = await result.current.initiateCall('phone' as CallChannel, '+5511888888888', 'Teste 2', { skipComplianceCheck: true });
    });
    // segundo atendimento simultaneo e recusado: o agente so comporta 1
    expect(segunda).toBeNull();
    expect(result.current.activeCalls).toHaveLength(1);
  });

  it('cai no teto de 3 quando o agente nao informa o limite', async () => {
    limiteDoAgente = undefined;
    const { result } = renderHook(() => useMultiChannelCall());
    await act(async () => { await Promise.resolve(); });
    expect(result.current.maxCalls).toBe(3);
  });

  it('nao aceita limite acima do teto absoluto', async () => {
    limiteDoAgente = 99;
    const { result } = renderHook(() => useMultiChannelCall());
    await act(async () => { await Promise.resolve(); });
    expect(result.current.maxCalls).toBe(3);
  });
});

describe('useMultiChannelCall', () => {
  let nowCounter = 1_700_000_000_000;
  beforeEach(() => {
    vi.clearAllMocks();
    nowCounter = 1_700_000_000_000;
    limiteDoAgente = undefined;
    vi.spyOn(Date, 'now').mockImplementation(() => (nowCounter += 1000));
  });
  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
  });

  it('initiates calls, enforces MAX_SIMULTANEOUS_CALLS, switches and ends', async () => {
    const { result } = renderHook(() => useMultiChannelCall());

    let id1 = '';
    let id2 = '';
    await act(async () => {
      const c1 = (await result.current.initiateCall('webrtc', '111', 'Alice'));
      id1 = c1!.id;
    });
    expect(result.current.activeCalls).toHaveLength(1);
    expect(result.current.isInCall).toBe(true);

    // ensure unique ids by advancing time via fake Date
    await act(async () => {
      const c2 = (await result.current.initiateCall('sip', '222', 'Bob'));
      id2 = c2!.id;
    });
    await act(async () => {
      (await result.current.initiateCall('wavoip', '333'));
    });
    expect(result.current.activeCalls.length).toBeLessThanOrEqual(3);

    // Hit the max limit -> returns null
    let overflow: unknown;
    await act(async () => {
      overflow = (await result.current.initiateCall('webrtc', '444'));
    });
    expect(overflow).toBeNull();
    expect(result.current.canAddCall).toBe(false);
    expect(result.current.maxCalls).toBe(3);

    // switch to call (existing and non-existing)
    await act(async () => {
      result.current.switchToCall(id1);
    });
    expect(result.current.activeCallId).toBe(id1);
    await act(async () => {
      result.current.switchToCall('does-not-exist');
    });
    expect(result.current.activeCallId).toBe(id1);

    // getCallById
    expect(result.current.getCallById(id1)?.id).toBe(id1);
    expect(result.current.getCallById('nope')).toBeNull();

    // end a specific call
    await act(async () => {
      result.current.endCall(id2);
    });
    expect(result.current.activeCalls.find((c) => c.id === id2)).toBeUndefined();
    expect(result.current.callHistory.length).toBeGreaterThan(0);
  });

  it('updateCallStatus active starts timer, toggles mute/hold/recording, addTranscript', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useMultiChannelCall());

    let id = '';
    await act(async () => {
      id = (await result.current.initiateCall('webrtc', '111', 'Alice'))!.id;
    });

    await act(async () => {
      result.current.setCallDbSession(id, 'db-1', 'AgentX');
    });
    expect(result.current.getCallById(id)?.dbSessionId).toBe('db-1');

    await act(async () => {
      result.current.updateCallStatus('active', id);
    });
    expect(result.current.getCallById(id)?.status).toBe('active');

    // duration timer ticks
    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    expect(result.current.getCallById(id)!.duration).toBeGreaterThanOrEqual(1);

    await act(async () => {
      result.current.toggleMute(id);
    });
    expect(result.current.getCallById(id)?.isMuted).toBe(true);

    await act(async () => {
      result.current.toggleRecording(id);
    });
    expect(result.current.getCallById(id)?.isRecording).toBe(true);

    // toggle hold on then off (exercises persistHoldEvent both branches)
    await act(async () => {
      result.current.toggleHold(id);
    });
    expect(result.current.getCallById(id)?.isOnHold).toBe(true);
    await act(async () => {
      result.current.toggleHold(id);
    });
    expect(result.current.getCallById(id)?.isOnHold).toBe(false);

    await act(async () => {
      result.current.addTranscript('user', 'hello', id);
    });
    await act(async () => {
      result.current.addTranscript('agent', 'hi');
    });
    expect(result.current.getCallById(id)!.transcripts.length).toBeGreaterThan(0);

    // updateCallStatus with no target id when none active still safe
    await act(async () => {
      result.current.updateCallStatus('idle', undefined);
    });
  });

  it('handles no-op branches when no active call id', async () => {
    const { result } = renderHook(() => useMultiChannelCall());
    await act(async () => {
      result.current.toggleMute();
      result.current.toggleHold();
      result.current.toggleRecording();
      result.current.addTranscript('system', 'x');
      result.current.endCall();
      result.current.updateCallStatus('active');
    });
    expect(result.current.activeCalls).toHaveLength(0);
  });

  it('configures channels and endAllCalls', async () => {
    const { result } = renderHook(() => useMultiChannelCall());
    await act(async () => {
      result.current.configureChannel('wavoip', { enabled: true, configured: true });
    });
    expect(result.current.channels.find((c) => c.id === 'wavoip')?.enabled).toBe(true);

    await act(async () => {
      (await result.current.initiateCall('webrtc', '111'));
    });
    await act(async () => {
      (await result.current.initiateCall('sip', '222'));
    });
    expect(result.current.activeCalls.length).toBeGreaterThan(0);

    await act(async () => {
      result.current.endAllCalls();
    });
    expect(result.current.activeCalls).toHaveLength(0);
    expect(result.current.activeCallId).toBeNull();
    expect(result.current.callHistory.length).toBeGreaterThan(0);

    await act(async () => {
      result.current.setActiveChannel('sip' as CallChannel);
    });
    expect(result.current.activeChannel).toBe('sip');
  });

  it('runs full conference lifecycle', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useMultiChannelCall());

    const ids: string[] = [];
    await act(async () => {
      ids.push((await result.current.initiateCall('webrtc', '111'))!.id);
    });
    await act(async () => {
      ids.push((await result.current.initiateCall('sip', '222'))!.id);
    });
    await act(async () => {
      ids.push((await result.current.initiateCall('webrtc', '333'))!.id);
    });

    // make calls active so they appear available for conference
    await act(async () => {
      ids.forEach((id) => result.current.updateCallStatus('active', id));
    });
    expect(result.current.getCallsAvailableForConference().length).toBeGreaterThanOrEqual(2);

    // startConference needs >= 2
    let confNull: unknown;
    await act(async () => {
      confNull = result.current.startConference([ids[0]]);
    });
    expect(confNull).toBeNull();

    await act(async () => {
      result.current.startConference([ids[0], ids[1]]);
    });
    expect(result.current.conference).not.toBeNull();

    await act(async () => {
      vi.advanceTimersByTime(2000);
    });
    // Achado 50: a duracao saiu do estado global; o relogio agora e do componente.
    expect(typeof result.current.conference!.duration).toBe('number');
    expect(result.current.conference!.participantIds.length).toBeGreaterThan(0);

    await act(async () => {
      result.current.addToConference(ids[2]);
    });
    expect(result.current.conference!.participantIds).toContain(ids[2]);

    await act(async () => {
      result.current.toggleConferenceRecording();
    });
    await act(async () => {
      result.current.toggleConferenceRecording();
    });

    // remove one, still >=2 participants
    await act(async () => {
      result.current.removeFromConference(ids[2]);
    });
    expect(result.current.conference!.participantIds).not.toContain(ids[2]);

    // remove until <2 -> auto endConference
    await act(async () => {
      result.current.removeFromConference(ids[1]);
    });
    expect(result.current.conference).toBeNull();
  });

  it('E057: dbSessionId é preenchido após setCallDbSession', async () => {
    const { result } = renderHook(() => useMultiChannelCall());
    let callId = '';
    await act(async () => { callId = (await result.current.initiateCall('webrtc', '111', 'Alice'))!.id; });
    await act(async () => { result.current.setCallDbSession(callId, 'db-uuid-123', 'Agente Teste'); });
    const call = result.current.activeCalls.find(c => c.id === callId);
    expect(call?.dbSessionId).toBe('db-uuid-123');
    expect(call?.agentName).toBe('Agente Teste');
  });

  it('E058: updateCallStatus para active muda o status da chamada sem crash', async () => {
    const { result } = renderHook(() => useMultiChannelCall());
    let callId = '';
    await act(async () => { callId = (await result.current.initiateCall('webrtc', '111', 'Alice'))!.id; });
    await act(async () => { result.current.updateCallStatus('active', callId); });
    expect(result.current.activeCalls.find(c => c.id === callId)?.status).toBe('active');
  });

  it('E059: endCall com chamada active termina sem crash e remove da lista', async () => {
    const { result } = renderHook(() => useMultiChannelCall());
    let callId = '';
    await act(async () => { callId = (await result.current.initiateCall('webrtc', '111', 'Alice'))!.id; });
    await act(async () => { result.current.updateCallStatus('active', callId); });
    await act(async () => { result.current.endCall(callId); });
    expect(result.current.activeCalls.find(c => c.id === callId)).toBeUndefined();
    expect(result.current.isInCall).toBe(false);
  });

  it('endConference directly and conference no-op guards', async () => {
    vi.useFakeTimers();
    const { result } = renderHook(() => useMultiChannelCall());

    // conference no-ops when no conference exists
    await act(async () => {
      result.current.addToConference('x');
      result.current.removeFromConference('x');
      result.current.endConference();
      result.current.toggleConferenceRecording();
    });
    expect(result.current.conference).toBeNull();

    const ids: string[] = [];
    await act(async () => {
      ids.push((await result.current.initiateCall('webrtc', '111'))!.id);
    });
    await act(async () => {
      ids.push((await result.current.initiateCall('sip', '222'))!.id);
    });
    await act(async () => {
      result.current.startConference([ids[0], ids[1]]);
    });
    await act(async () => {
      result.current.endConference();
    });
    expect(result.current.conference).toBeNull();
  });
});
