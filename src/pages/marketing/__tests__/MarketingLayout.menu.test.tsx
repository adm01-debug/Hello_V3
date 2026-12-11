import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { MarketingLayout } from "../MarketingLayout";

describe("MarketingLayout - menu mobile", () => {
  it("abre a navegacao de marketing no botao de menu", async () => {
    const user = userEvent.setup({ pointerEventsCheck: 0 });
    render(
      <MemoryRouter>
        <MarketingLayout title="Teste" description="Teste">
          conteudo
        </MarketingLayout>
      </MemoryRouter>,
    );

    await user.click(screen.getByRole("button", { name: "Abrir menu" }));

    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByRole("link", { name: "Planos" })).toBeTruthy();
    expect(within(sheet).getByRole("link", { name: "FAQ" })).toBeTruthy();
  });
});