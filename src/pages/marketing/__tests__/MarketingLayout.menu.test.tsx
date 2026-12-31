import { fireEvent, render, screen, within } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { describe, expect, it } from "vitest";
import { MarketingLayout } from "../MarketingLayout";

describe("MarketingLayout - menu mobile", () => {
  it("abre a navegacao de marketing no botao de menu", async () => {
    render(
      <MemoryRouter>
        <MarketingLayout title="Teste" description="Teste">
          conteudo
        </MarketingLayout>
      </MemoryRouter>,
    );

    fireEvent.click(screen.getByRole("button", { name: "Abrir menu" }));

    const sheet = await screen.findByRole("dialog");
    expect(within(sheet).getByRole("link", { name: "Planos" })).toBeTruthy();
    expect(within(sheet).getByRole("link", { name: "FAQ" })).toBeTruthy();
  });
});

describe("MarketingLayout - SEO da pagina de marketing", () => {
  it("troca canonical e previa do link compartilhado conforme a pagina", () => {
    window.history.pushState({}, "", "/pricing");
    render(
      <MemoryRouter initialEntries={["/pricing"]}>
        <MarketingLayout title="Planos | CallCenter Pro" description="Planos do CallCenter Pro">
          conteudo
        </MarketingLayout>
      </MemoryRouter>,
    );

    expect(document.title).toBe("Planos | CallCenter Pro");
    expect(document.head.querySelector('meta[property="og:title"]')?.getAttribute("content"))
      .toBe("Planos | CallCenter Pro");
    expect(document.head.querySelector('meta[property="og:description"]')?.getAttribute("content"))
      .toBe("Planos do CallCenter Pro");
    expect(document.head.querySelector('meta[property="og:url"]')?.getAttribute("content"))
      .toBe("https://callcenterpro.app/pricing");
    expect(document.head.querySelector('link[rel="canonical"]')?.getAttribute("href"))
      .toBe("https://callcenterpro.app/pricing");
    window.history.pushState({}, "", "/");
  });
});
