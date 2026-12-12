// Testes da entrega do alerta de SLO (achado C1): deduplicacao e destinatarios.
import { assertEquals } from "https://deno.land/std@0.224.0/assert/mod.ts";
import { avisarOperacao } from "../slo-alerta-entrega.ts";
import type { AlertaSlo } from "../slo-alerta.ts";

const alerta: AlertaSlo = {
  chave: "slo-2026-12-12T00:15",
  titulo: "Troncos VoIP fora do SLO",
  mensagem: "2/2 componentes degradados na janela de 15 min.",
  severidade: "critical",
  categoria: "slo",
};

type Linha = Record<string, unknown>;

function fakeClient(tabelas: Record<string, Linha[]>, inseridos: Linha[]) {
  const from = (tabela: string) => {
    const b = {
      select: () => b,
      in: () => b,
      eq: () => b,
      or: () => b,
      limit: () => b,
      insert: (rows: Linha[]) => {
        inseridos.push(...rows);
        return { error: null };
      },
      then: (resolver: (v: { data: Linha[]; error: null }) => void) =>
        resolver({ data: tabelas[tabela] ?? [], error: null }),
    };
    return b;
  };
  return { from } as unknown as Parameters<typeof avisarOperacao>[0];
}

Deno.test("avisarOperacao: entrega a todos os papeis ativos quando ninguem desativou", async () => {
  const inseridos: Linha[] = [];
  const client = fakeClient({
    notifications: [],
    user_roles: [{ user_id: "u1" }, { user_id: "u2" }, { user_id: "u1" }],
    notification_preferences: [],
  }, inseridos);

  const r = await avisarOperacao(client, alerta);

  assertEquals(r.enviado, true);
  assertEquals(r.destinatarios, 2);
  assertEquals(inseridos.length, 2);
  assertEquals(inseridos[0].source_type, "slo_alert");
  assertEquals(inseridos[0].source_id, alerta.chave);
  assertEquals(inseridos[0].severity, "critical");
});

Deno.test("avisarOperacao: nao repete o aviso da mesma janela", async () => {
  const inseridos: Linha[] = [];
  const client = fakeClient({
    notifications: [{ id: "n1" }],
    user_roles: [{ user_id: "u1" }],
    notification_preferences: [],
  }, inseridos);

  const r = await avisarOperacao(client, alerta);

  assertEquals(r.enviado, false);
  assertEquals(r.motivo, "janela ja avisada");
  assertEquals(inseridos.length, 0);
});

Deno.test("avisarOperacao: nao avisa quem desligou a categoria", async () => {
  const inseridos: Linha[] = [];
  const client = fakeClient({
    notifications: [],
    user_roles: [{ user_id: "u1" }, { user_id: "u2" }],
    notification_preferences: [{ user_id: "u1", categories: { slo: false } }],
  }, inseridos);

  const r = await avisarOperacao(client, alerta);

  assertEquals(r.enviado, true);
  assertEquals(r.destinatarios, 1);
  assertEquals(inseridos.length, 1);
  assertEquals(inseridos[0].user_id, "u2");
});

Deno.test("avisarOperacao: sem admin ativo nao inventa destinatario", async () => {
  const inseridos: Linha[] = [];
  const client = fakeClient({
    notifications: [],
    user_roles: [],
    notification_preferences: [],
  }, inseridos);

  const r = await avisarOperacao(client, alerta);

  assertEquals(r.enviado, false);
  assertEquals(r.motivo, "nenhum admin ou supervisor ativo");
  assertEquals(inseridos.length, 0);
});
