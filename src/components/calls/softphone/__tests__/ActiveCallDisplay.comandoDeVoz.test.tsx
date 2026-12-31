import { render } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';

const voz = vi.hoisted(() => ({ lastCommand: null as { command: string; confidence: number } | null }));

vi.mock('sonner', () => ({ toast: { error: vi.fn(), success: vi.fn(), info: vi.fn() } }));
vi.mock('@/hooks/useVoiceCommand', () => ({
  useVoiceCommand: () => ({
    isListening: false, isProcessing: false, lastCommand: voz.lastCommand, startListening: vi.fn(), stopListening: vi.fn(),
  }),
}));
vi.mock('@/hooks/useLiveSentiment', () => ({ useLiveSentiment: () => ({ snapshots: [] }) }));
vi.mock('../../VoipQualityIndicator', () => ({ VoipQualityIndicator: () => null }));
vi.mock('../../TransferCallDialog', () => ({ TransferCallDialog: () => null }));
vi.mock('@/hooks/useAudioOutputDevices', () => ({
  useAudioOutputDevices: () => ({ supported: false, devices: [], selectedSinkId: null, setSinkId: vi.fn() }),
}));

import { toast } from 'sonner';
import { TooltipProvider } from '@/components/ui/tooltip';
import type { CallSession } from '@/hooks/useMultiChannelCall';
import { ActiveCallDisplay } from '../ActiveCallDisplay';

const mudo = vi.fn();
const desligar = vi.fn();

const tela = (isMuted: boolean) => (
  <TooltipProvider>
    <ActiveCallDisplay
      currentCall={{ id: 'c1', status: 'active', direction: 'outbound', phoneNumber: '+5511999999999', channel: 'sip', transcripts: [], duration: 0, isMuted } as unknown as CallSession}
      activeChannel="sip" channelName="SIP" isSpeaking={false} volume={1}
      onMuteToggle={() => mudo()} onHoldToggle={vi.fn()} onVolumeToggle={vi.fn()} onRecordToggle={vi.fn()}
      onEndCall={() => desligar()} onTransferCall={vi.fn()} onCompleteTransfer={vi.fn()} onCancelTransfer={vi.fn()} pc={null}
    />
  </TooltipProvider>
);

function falar(command: string, isMuted = false) {
  voz.lastCommand = null;
  const { rerender } = render(tela(isMuted));
  voz.lastCommand = { command, confidence: 1 };
  rerender(tela(isMuted));
  // O cronometro re-renderiza a tela a cada segundo: o comando nao pode repetir.
  rerender(tela(isMuted));
}

describe('comando de voz na ligacao', () => {
  beforeEach(() => vi.clearAllMocks());

  it('silencia uma vez so', () => {
    falar('Mudo.');
    expect(mudo).toHaveBeenCalledTimes(1);
  });

  it('nao inverte quando ja esta como pedido', () => {
    falar('mudo', true);
    falar('tirar o mudo', false);
    expect(mudo).not.toHaveBeenCalled();
  });

  it.each(['Desligar.', 'encerrar a chamada', 'pode desligar', 'Finalizar ligação'])('"%s" encerra', (frase) => {
    falar(frase);
    expect(desligar).toHaveBeenCalledTimes(1);
  });

  it.each(['não desliga', 'desliga o mudo', 'ele pediu para encerrar o contrato', ''])('"%s" nao encerra', (frase) => {
    falar(frase);
    expect(desligar).not.toHaveBeenCalled();
    expect(toast.info).toHaveBeenCalled();
  });
});
