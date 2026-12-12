import { describe, it, expect, vi } from "vitest";
import { render, screen } from "@testing-library/react";

import { ActiveCallDisplay } from "../ActiveCallDisplay";
import { TooltipProvider } from "@/components/ui/tooltip";
import type { CallSession } from "@/hooks/useMultiChannelCall";

vi.mock("sonner", () => ({ toast: { error: vi.fn(), success: vi.fn() } }));
vi.mock("@/hooks/useVoiceCommand", () => ({
  useVoiceCommand: () => ({
    isListening: false,
    isProcessing: false,
    lastCommand: null,
    startListening: vi.fn(),
    stopListening: vi.fn(),
  }),
}));
vi.mock("@/hooks/useLiveSentiment", () => ({ useLiveSentiment: () => ({ snapshots: [] }) }));
vi.mock("../../VoipQualityIndicator", () => ({ VoipQualityIndicator: () => null }));
vi.mock("../../TransferCallDialog", () => ({ TransferCallDialog: () => null }));
vi.mock("@/hooks/useAudioOutputDevices", () => ({
  useAudioOutputDevices: () => ({
    supported: false,
    devices: [],
    selectedSinkId: null,
    setSinkId: vi.fn(),
  }),
}));

const call = {
  id: "call-1",
  dbSessionId: "sess-1",
  status: "active",
  direction: "outbound",
  phoneNumber: "+5511999999999",
  contactName: "Cliente",
  channel: "sip",
  transcripts: [],
  duration: 0,
} as unknown as CallSession;

function renderCall(channel: "sip" | "webrtc") {
  render(
    <TooltipProvider>
      <ActiveCallDisplay
        currentCall={call}
        activeChannel={channel}
        channelName="SIP"
        isSpeaking={false}
        volume={1}
        onMuteToggle={vi.fn()}
        onHoldToggle={vi.fn()}
        onVolumeToggle={vi.fn()}
        onRecordToggle={vi.fn()}
        onEndCall={vi.fn()}
        onTransferCall={vi.fn()}
        onCompleteTransfer={vi.fn()}
        onCancelTransfer={vi.fn()}
        pc={null}
      />
    </TooltipProvider>,
  );
}

describe("ActiveCallDisplay - dados de rede", () => {
  it("nao afirma latencia nem codec fixos", () => {
    renderCall("sip");
    expect(screen.queryByText(/45ms/)).toBeNull();
    expect(screen.queryByText(/OPUS/)).toBeNull();
  });

  it("mostra o canal real e o estado do audio na chamada SIP", () => {
    renderCall("sip");
    expect(screen.getByText("Canal: SIP")).toBeInTheDocument();
    expect(screen.getByText("Audio WebRTC indisponivel")).toBeInTheDocument();
  });

  it("identifica o audio do canal WhatsApp", () => {
    renderCall("webrtc");
    expect(screen.getByText("Audio via WhatsApp")).toBeInTheDocument();
  });
});
