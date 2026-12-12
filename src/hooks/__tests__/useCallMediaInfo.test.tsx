import { describe, it, expect, vi } from 'vitest';
import { renderHook, waitFor } from '@testing-library/react';
import { useCallMediaInfo, rotuloCodec } from '../useCallMediaInfo';

function relatorio(entradas: Array<Record<string, unknown>>): RTCStatsReport {
  return {
    forEach: (cb: (r: unknown) => void) => entradas.forEach((e) => cb(e)),
  } as unknown as RTCStatsReport;
}

function pcFake(stats: RTCStatsReport, state: RTCPeerConnectionState = 'connected') {
  return {
    connectionState: state,
    getStats: vi.fn(() => Promise.resolve(stats)),
  } as unknown as RTCPeerConnection;
}

describe('rotuloCodec', () => {
  it('normaliza mimeType para o rotulo curto', () => {
    expect(rotuloCodec('audio/opus')).toBe('OPUS');
    expect(rotuloCodec('audio/PCMU')).toBe('PCMU');
    expect(rotuloCodec('audio/g722;rate=8000')).toBe('G.722');
    expect(rotuloCodec('audio/x-unknown')).toBe('X-UNKNOWN');
    expect(rotuloCodec(null)).toBeNull();
    expect(rotuloCodec('')).toBeNull();
  });
});

describe('useCallMediaInfo', () => {
  it('le codec e RTT reais do getStats', async () => {
    const pc = pcFake(
      relatorio([
        { id: 'CIT01', type: 'codec', mimeType: 'audio/opus' },
        { type: 'inbound-rtp', kind: 'audio', codecId: 'CIT01' },
        { type: 'remote-inbound-rtp', kind: 'audio', roundTripTime: 0.0456 },
      ]),
    );
    const { result } = renderHook(() => useCallMediaInfo(pc));
    await waitFor(() => expect(result.current.codec).toBe('OPUS'));
    expect(result.current.rttMs).toBe(46);
  });

  it('cai para o candidate-pair quando nao ha remote-inbound-rtp', async () => {
    const pc = pcFake(
      relatorio([
        { id: 'CIT02', type: 'codec', mimeType: 'audio/PCMU' },
        { type: 'inbound-rtp', kind: 'audio', codecId: 'CIT02' },
        { type: 'candidate-pair', state: 'succeeded', currentRoundTripTime: 0.012 },
      ]),
    );
    const { result } = renderHook(() => useCallMediaInfo(pc));
    await waitFor(() => expect(result.current.codec).toBe('PCMU'));
    expect(result.current.rttMs).toBe(12);
  });

  it('nao inventa valores quando o peer connection nao existe', () => {
    const { result } = renderHook(() => useCallMediaInfo(null));
    expect(result.current).toEqual({ codec: null, rttMs: null });
  });

  it('mantem null quando o getStats nao traz codec nem rtt', async () => {
    const pc = pcFake(relatorio([{ type: 'outbound-rtp', kind: 'audio' }]));
    const { result } = renderHook(() => useCallMediaInfo(pc));
    await waitFor(() => expect(pc.getStats).toHaveBeenCalled());
    await new Promise((r) => setTimeout(r, 0));
    expect(result.current).toEqual({ codec: null, rttMs: null });
  });
});
