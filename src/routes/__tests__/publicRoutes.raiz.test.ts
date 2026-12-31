import { describe, expect, it } from "vitest";
import { publicRoutes } from "../publicRoutes";

describe("rotas publicas", () => {
  // Achado 39: a raiz e a URL canonica do site; sem ela quem chega pelo Google
  // caia no login em vez da pagina de vendas.
  it("serve a landing na raiz", () => {
    const raiz = publicRoutes.find((r) => r.path === "/");
    const landing = publicRoutes.find((r) => r.path === "/landing");
    expect(raiz?.element).toBe(landing?.element);
  });
});
