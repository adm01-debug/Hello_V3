import { describe, it, expect, vi, beforeEach } from "vitest";
import { render, screen, waitFor, fireEvent } from "@testing-library/react";

const estado = vi.hoisted(() => ({
  invoke: vi.fn(),
  invalidateQueries: vi.fn(),
  toastError: vi.fn(),
  toastSuccess: vi.fn(),
  resumo: null as Record<string, unknown> | null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: estado.invoke } },
}));

vi.mock("@tanstack/react-query", () => ({
  useQueryClient: () => ({ invalidateQueries: estado.invalidateQueries }),
}));

vi.mock("sonner", () => ({
  toast: { error: estado.toastError, success: estado.toastSuccess },
}));

vi.mock("@/hooks/useMeetingSummary", () => ({
  useMeetingSummary: () => ({
    summary: estado.resumo,
    isLoading: false,
    isGenerating: false,
    generate: vi.fn(),
    updateContent: vi.fn(),
  }),
}));

import { MeetingSummaryCard } from "@/components/calls/MeetingSummaryCard";

const resumoBase = {
  id: "sum-1",
  call_session_id: "s1",
  summary: "Cliente pediu proposta revisada.",
  key_points: [],
  action_items: [],
  decisions: [],
  next_steps: [],
  participants_sentiment: [],
  topics_discussed: [],
  follow_up_reason: null,
  edited_content: null,
  edited_by: null,
  edited_at: null,
  shared_with: [],
  error_message: null,
  created_at: "2026-01-01T10:00:00Z",
  generated_at: "2026-01-01T10:00:00Z",
  edited: false,
  ai_model: "gemini",
  ai_confidence: 0.9,
  follow_up_required: false,
  status: "completed",
};

async function escolherIdioma(nome: string) {
  const trigger = screen.getByLabelText("Traduzir o resumo");
  // Enter abre o menu do Radix: o jsdom nao dispara pointerdown de verdade.
  fireEvent.keyDown(trigger, { key: "Enter" });
  fireEvent.click(await screen.findByRole("option", { name: new RegExp(nome) }));
}

beforeEach(() => {
  // Radix Select chama APIs de ponteiro que o jsdom nao implementa.
  Object.defineProperty(Element.prototype, 'hasPointerCapture', { configurable: true, value: () => false });
  Object.defineProperty(Element.prototype, 'setPointerCapture', { configurable: true, value: () => {} });
  Object.defineProperty(Element.prototype, 'releasePointerCapture', { configurable: true, value: () => {} });
  Object.defineProperty(Element.prototype, 'scrollIntoView', { configurable: true, value: () => {} });
  estado.invoke.mockReset();
  estado.invalidateQueries.mockReset();
  estado.toastError.mockReset();
  estado.toastSuccess.mockReset();
  estado.resumo = { ...resumoBase };
});

describe("MeetingSummaryCard — tradução do resumo (etapa 161)", () => {
  it("oferece o seletor de tradução quando há resumo", () => {
    render(<MeetingSummaryCard callSessionId="s1" />);
    expect(screen.getByLabelText("Traduzir o resumo")).toBeInTheDocument();
  });

  it("chama a edge translate-summary e exibe a tradução", async () => {
    estado.invoke.mockResolvedValue({
      data: { translation: { summary: "The customer asked for a revised proposal." }, cached: false },
      error: null,
    });
    render(<MeetingSummaryCard callSessionId="s1" />);

    await escolherIdioma("English");

    await waitFor(() => expect(estado.invoke).toHaveBeenCalledTimes(1));
    expect(estado.invoke).toHaveBeenCalledWith("translate-summary", {
      body: { callSessionId: "s1", targetLang: "en" },
    });
    expect(await screen.findByText("The customer asked for a revised proposal.")).toBeInTheDocument();
    expect(screen.queryByText("Cliente pediu proposta revisada.")).not.toBeInTheDocument();
    expect(estado.invalidateQueries).toHaveBeenCalledWith({
      queryKey: ["meeting-summary", "s1"],
    });
  });

  it("mostra erro sem quebrar a tela quando a edge falha", async () => {
    estado.invoke.mockResolvedValue({ data: null, error: Object.assign(new Error("Edge Function returned a non-2xx status code"), {
      context: new Response(JSON.stringify({ code: "UPSTREAM_UNAVAILABLE", error: "A inteligência artificial não respondeu agora." }), { status: 503 }),
    }) });
    render(<MeetingSummaryCard callSessionId="s1" />);

    await escolherIdioma("Español");

    await waitFor(() => expect(estado.toastError).toHaveBeenCalledWith(
      "Não foi possível traduzir o resumo",
      { description: "A inteligência artificial não respondeu agora." },
    ));
    expect(screen.getByText("Cliente pediu proposta revisada.")).toBeInTheDocument();
  });

  it("esquece a tradução exibida quando o resumo muda", async () => {
    estado.invoke.mockResolvedValue({
      data: { translation: { summary: "Translated text" }, cached: false },
      error: null,
    });
    const { rerender } = render(<MeetingSummaryCard callSessionId="s1" />);

    await escolherIdioma("English");
    expect(await screen.findByText("Translated text")).toBeInTheDocument();

    estado.resumo = { ...resumoBase, summary: "Novo resumo gerado.", generated_at: "2026-01-02T10:00:00Z" };
    rerender(<MeetingSummaryCard callSessionId="s1" />);

    expect(screen.queryByText("Translated text")).not.toBeInTheDocument();
    expect(screen.getByText("Novo resumo gerado.")).toBeInTheDocument();
  });
});
