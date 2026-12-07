import { describe, it, expect, vi, beforeEach } from "vitest";
import { fireEvent, render, screen, waitFor } from "@testing-library/react";

const estado = vi.hoisted(() => ({
  pending: [] as Array<Record<string, unknown>>,
  isLoading: false,
  error: null as Error | null,
  extracting: false,
  triggerExtraction: vi.fn(),
  transcripts: [] as Array<{ speaker: string; text: string }>,
  transcriptsError: null as Error | null,
}));

vi.mock("@/integrations/supabase/client", () => ({
  supabase: {
    from: () => ({
      select: () => ({
        eq: () => ({
          order: () => Promise.resolve({ data: estado.transcripts, error: estado.transcriptsError }),
        }),
      }),
    }),
  },
}));

vi.mock("sonner", () => ({
  toast: { info: vi.fn(), error: vi.fn(), success: vi.fn() },
}));

vi.mock("@/hooks/useCrmFieldSuggestions", () => ({
  useCrmFieldSuggestions: () => ({
    suggestions: estado.pending,
    pending: estado.pending,
    isLoading: estado.isLoading,
    error: estado.error,
    accept: vi.fn(),
    reject: vi.fn(),
    triggerExtraction: estado.triggerExtraction,
    extracting: estado.extracting,
  }),
}));

import { CrmSuggestionsCard } from "@/components/calls/CrmSuggestionsCard";

beforeEach(() => {
  estado.pending = [];
  estado.isLoading = false;
  estado.error = null;
  estado.extracting = false;
  estado.triggerExtraction.mockReset();
  estado.transcripts = [];
  estado.transcriptsError = null;
});

describe("CrmSuggestionsCard", () => {
  it("explica o vazio em vez de sumir da tela", () => {
    render(<CrmSuggestionsCard callSessionId="s1" />);
    expect(screen.getByText("Nenhum campo de CRM identificado nesta chamada.")).toBeInTheDocument();
  });

  it("mostra carregando enquanto a consulta roda", () => {
    estado.isLoading = true;
    render(<CrmSuggestionsCard callSessionId="s1" />);
    expect(screen.getByText("Buscando sugestões de CRM...")).toBeInTheDocument();
  });

  it("mostra o erro da consulta", () => {
    estado.error = new Error("permission denied for table crm_field_suggestions");
    render(<CrmSuggestionsCard callSessionId="s1" />);
    expect(screen.getByRole("alert")).toHaveTextContent("permission denied for table crm_field_suggestions");
  });

  it("lista a sugestao pendente com o rotulo do campo", () => {
    estado.pending = [
      {
        id: "c1",
        call_session_id: "s1",
        contact_id: "ct1",
        field_name: "pain_point",
        current_value: null,
        suggested_value: "Perde vendas por falta de follow-up",
        confidence: 0.9,
        source_quote: "a gente perde muito por nao retornar",
        status: "pending",
      },
    ];
    render(<CrmSuggestionsCard callSessionId="s1" />);
    expect(screen.getByText("Dor / Problema")).toBeInTheDocument();
    expect(screen.getByText("Perde vendas por falta de follow-up")).toBeInTheDocument();
  });

  it("dispara a extração com o texto da transcrição gravada", async () => {
    estado.transcripts = [
      { speaker: "agent", text: "bom dia, tudo bem?" },
      { speaker: "customer", text: "preciso de 500 brindes para dezembro" },
    ];
    render(<CrmSuggestionsCard callSessionId="s1" />);
    fireEvent.click(screen.getByRole("button", { name: /Extrair do transcript/i }));

    await waitFor(() =>
      expect(estado.triggerExtraction).toHaveBeenCalledWith({
        transcript: "[agent] bom dia, tudo bem?\n[customer] preciso de 500 brindes para dezembro",
        contactId: null,
      })
    );
  });

  it("sem transcrição não chama a extração e avisa o usuário", async () => {
    const { toast } = await import("sonner");
    render(<CrmSuggestionsCard callSessionId="s1" />);
    fireEvent.click(screen.getByRole("button", { name: /Extrair do transcript/i }));

    await waitFor(() => expect(toast.info).toHaveBeenCalledWith("Esta chamada não tem transcrição gravada"));
    expect(estado.triggerExtraction).not.toHaveBeenCalled();
  });

  it("mostra que está extraindo e trava o botão", () => {
    estado.extracting = true;
    render(<CrmSuggestionsCard callSessionId="s1" />);
    expect(screen.getByText(/Extraindo campos do CRM/i)).toBeInTheDocument();
    expect(screen.getByRole("button", { name: /Extrair do transcript/i })).toBeDisabled();
  });
});
