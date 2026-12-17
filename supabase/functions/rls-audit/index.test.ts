// A lista de tabelas da auditoria de RLS e curada a mao. Ela ja nasceu
// incompleta: kb_articles (a unica tabela com coluna vector) ficou de fora e a
// auditoria reportava "tudo verde" sem ter olhado para ela.
import { assert, assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { TABELAS_CRITICAS } from "./tabelas-criticas.ts";

Deno.test("toda tabela critica e nome de tabela de public", () => {
  assert(TABELAS_CRITICAS.length > 0, "lista vazia");
  for (const t of TABELAS_CRITICAS) {
    assert(
      /^[a-z][a-z0-9_]*$/.test(t),
      `nome invalido: ${t} (esperado identificador simples de public)`,
    );
  }
});

Deno.test("auditoria cobre a base de conhecimento", () => {
  assert(
    TABELAS_CRITICAS.includes("kb_articles"),
    "kb_articles fora da auditoria: embeddings e texto dos artigos nunca sao verificados",
  );
});

Deno.test("lista nao perde as tabelas de telefonia", () => {
  const telefonia = [
    "call_control_audit_logs",
    "call_sessions",
    "call_recordings",
    "voip_trunks",
  ];
  for (const t of telefonia) {
    assert(TABELAS_CRITICAS.includes(t), `${t} saiu da lista`);
  }
  assertEquals(new Set(TABELAS_CRITICAS).size, TABELAS_CRITICAS.length, "duplicata na lista");
});

Deno.test("auditoria cobre o espelho de colaboradores do DP", () => {
  // Dado pessoal vindo de outro projeto: nome, cargo, departamento e status.
  // Como anonimo o PostgREST responde 401/42501 (medido em 2026-12-17), mas a
  // auditoria da tela de seguranca reportava "tudo verde" sem conferir a policy.
  for (const t of ["rh_colaboradores_espelho", "rh_colaboradores_espelho_estado"]) {
    assert(
      TABELAS_CRITICAS.includes(t),
      `${t} fora da auditoria: RLS de dado pessoal do DP nunca e verificada`,
    );
  }
});
