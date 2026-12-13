import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, fireEvent, waitFor } from "@testing-library/react";

const state = vi.hoisted(() => ({
  upsert: vi.fn(async (..._args: unknown[]) => ({ error: null })),
  stored: { sync_enabled: false, log_destination: "crm_timeline", webhook_url: "https://x/rest/1/abc/" } as Record<string, unknown>,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({ eq: () => ({ single: async () => ({ data: { value: state.stored }, error: null }) }) }),
      upsert: state.upsert,
    }),
  },
}));

vi.mock("@/hooks/useBitrix", () => ({
  useBitrix: () => ({
    isConfigured: true,
    isLoading: false,
    checkConfiguration: vi.fn(),
    syncAgents: vi.fn(),
    syncDepartments: vi.fn(),
  }),
}));

vi.mock("sonner", () => ({ toast: Object.assign(vi.fn(), { success: vi.fn(), error: vi.fn(), info: vi.fn(), warning: vi.fn() }) }));
vi.mock("@/components/settings/BitrixSyncStatus", () => ({ BitrixSyncStatus: () => null }));

// Radix Select exige Provider/Portal; o alvo do teste e o payload do upsert,
// entao o mock expoe um botao que dispara onValueChange como a UI real faria.
vi.mock("@/components/ui/select", () => {
  const Pass = ({ children }: { children?: React.ReactNode }) => <div>{children}</div>;
  return {
    Select: ({ onValueChange, children }: { onValueChange?: (v: string) => void; children?: React.ReactNode }) => (
      <div>
        <button type="button" onClick={() => onValueChange?.("call_list")}>trocar-destino</button>
        {children}
      </div>
    ),
    SelectTrigger: Pass,
    SelectValue: () => null,
    SelectContent: Pass,
    SelectItem: Pass,
  };
});

import { BitrixIntegration } from "@/components/settings/BitrixIntegration";

describe("BitrixIntegration - salvar destino de log preserva o resto de bitrix_config", () => {
  beforeEach(() => {
    state.upsert.mockClear();
    state.stored = { sync_enabled: false, log_destination: "crm_timeline", webhook_url: "https://x/rest/1/abc/" };
  });

  it("faz merge com o valor carregado em vez de reescrever o objeto", async () => {
    render(<BitrixIntegration />);
    fireEvent.click(await screen.findByRole("button", { name: "trocar-destino" }));

    await waitFor(() => expect(state.upsert).toHaveBeenCalledTimes(1));
    const [payload] = state.upsert.mock.calls[0] as unknown as [Record<string, unknown>];
    expect(payload).toEqual({
      key: "bitrix_config",
      value: { sync_enabled: false, log_destination: "call_list", webhook_url: "https://x/rest/1/abc/" },
    });
  });

  it("nao religa a sincronizacao nem perde chaves que esta tela nao conhece", async () => {
    render(<BitrixIntegration />);
    fireEvent.click(await screen.findByRole("button", { name: "trocar-destino" }));

    await waitFor(() => expect(state.upsert).toHaveBeenCalled());
    const value = (state.upsert.mock.calls[0][0] as { value: Record<string, unknown> }).value;    expect(value.sync_enabled).toBe(false);
    expect(value).toHaveProperty("webhook_url");
    expect(value.log_destination).toBe("call_list");
  });
});