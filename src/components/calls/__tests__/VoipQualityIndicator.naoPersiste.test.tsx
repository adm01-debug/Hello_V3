import { render, screen } from '@testing-library/react';
import { describe, expect, it, vi } from 'vitest';

const { monitor } = vi.hoisted(() => ({ monitor: vi.fn() }));

vi.mock('@/hooks/useVoipQualityMonitor', () => ({
  useVoipQualityMonitor: (pc: unknown, options: Record<string, unknown>) => {
    monitor(pc, options);
    return {
      label: 'good',
      mosAvg: 4.2,
      jitterAvgMs: 8,
      rttAvgMs: 40,
      packetLossPct: 0.2,
      getSamples: () => [],
    };
  },
}));

import { VoipQualityIndicator } from '../VoipQualityIndicator';

describe('VoipQualityIndicator', () => {
  it('apenas exibe: nao persiste metrica (quem grava e o monitor do useSipCall)', () => {
    const pc = {} as RTCPeerConnection;

    render(<VoipQualityIndicator pc={pc} callSessionId="sessao-1" />);

    expect(monitor).toHaveBeenCalledTimes(1);
    expect(monitor.mock.calls[0][1]).toMatchObject({
      callSessionId: 'sessao-1',
      persistOnEnd: false,
    });
    expect(screen.getByText(/Qualidade:/)).toBeTruthy();
  });
});