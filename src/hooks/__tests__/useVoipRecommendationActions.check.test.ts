import { describe, it, expect, vi, beforeEach } from "vitest";
import { renderHook, act } from "@testing-library/react";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import React from "react";

const state = vi.hoisted(() => ({ insert: vi.fn(async (..._a: unknown[]) => ({ error: null })) }));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    auth: { getUser: async () => ({ data: { user: { id: "11111111-1111-1111-1111-111111111111" } } }) },
    from: () => ({ insert: state.insert }),
  },
}));
vi.mock("@/lib/logger", () => ({
  logger: { create: () => ({ info: vi.fn(), warn: vi.fn(), error: vi.fn() }) },
}));

import { useRecordVoipRecommendationAction } from "@/hooks/useVoipRecommendationActions";

const wrapper = ({ children }: { children: React.ReactNode }) =>
  React.createElement(QueryClientProvider, { client: new QueryClient() }, children);

const base = {
  recommendation_id: "rec-1",
  category: "qualidade",
  severity: "high",
  action_payload: { route: "/network#diagnostics" },
  outcome: "applied" as const,
};

const actionTypeGravado = () => (state.insert.mock.calls[0][0] as Array<{ action_type: string }>)[0].action_type;

describe("useRecordVoipRecommendationAction - action_type respeita o CHECK do banco", () => {
  beforeEach(() => state.insert.mockClear());

  it("traduz 'link' para 'noop' (o CHECK nao aceita 'link')", async () => {
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });
    await act(async () => {
      await result.current({ ...base, action_type: "link" });
    });
    expect(state.insert).toHaveBeenCalledTimes(1);
    expect(actionTypeGravado()).toBe("noop");
  });

  it("traduz 'function' para 'noop'", async () => {
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });
    await act(async () => {
      await result.current({ ...base, action_type: "function" });
    });
    expect(actionTypeGravado()).toBe("noop");
  });

  it("mantem os tipos que existem no CHECK (acknowledge, reconnect_sip)", async () => {
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });
    await act(async () => {
      await result.current({ ...base, action_type: "acknowledge" });
    });
    expect(actionTypeGravado()).toBe("acknowledge");

    state.insert.mockClear();
    await act(async () => {
      await result.current({ ...base, action_type: "reconnect_sip" });
    });
    expect(actionTypeGravado()).toBe("reconnect_sip");
  });

  it("devolve false quando o insert falha, para a tela nao afirmar sucesso", async () => {
    state.insert.mockImplementationOnce(async () => ({ error: { message: "violates check constraint" } }) as never);
    const { result } = renderHook(() => useRecordVoipRecommendationAction(), { wrapper });
    let ok = true;
    await act(async () => {
      ok = await result.current({ ...base, action_type: "link" });
    });
    expect(ok).toBe(false);
  });
});