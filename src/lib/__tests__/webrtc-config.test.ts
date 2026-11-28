// Etapa 024 — a credencial do relay TURN nao pode estar no bundle. `getIceServers`
// passou a ser assincrona e busca a credencial efemera na edge `turn-credentials`.
import { describe, it, expect, beforeEach, vi } from "vitest";

const invoke = vi.fn();

vi.mock("@/integrations/supabase/client", () => ({
  supabase: { functions: { invoke: (...args: unknown[]) => invoke(...args) } },
}));

describe("getIceServers", () => {
  beforeEach(() => {
    vi.resetModules();
    vi.resetAllMocks();
  });

  it("sem TURN configurado devolve so STUN", async () => {
    invoke.mockResolvedValue({ data: { urls: [], ttl: 0 }, error: null });
    const { getIceServers } = await import("@/lib/webrtc-config");
    const servers = await getIceServers();

    const flat = JSON.stringify(servers);
    expect(flat).toContain("stun:stun.l.google.com");
    expect(flat).toContain("stun:stun.cloudflare.com");
    expect(flat).not.toContain("turn:");
  });

  it("inclui TURN com a credencial efemera da edge", async () => {
    const expira = Math.floor(Date.now() / 1000) + 3600;
    invoke.mockResolvedValue({
      data: {
        urls: ["turn:turn.example.com:3478"],
        username: `${expira}:u1`,
        credential: "abc123",
        ttl: 3600,
        expires_at: expira,
      },
      error: null,
    });

    const { getIceServers } = await import("@/lib/webrtc-config");
    const turn = (await getIceServers()).find((s) =>
      (Array.isArray(s.urls) ? s.urls.join(",") : s.urls).includes("turn:"),
    );

    expect(invoke).toHaveBeenCalledWith("turn-credentials", { body: {} });
    expect(turn?.username).toBe(`${expira}:u1`);
    expect(turn?.credential).toBe("abc123");
  });

  it("reaproveita a credencial em cache entre chamadas", async () => {
    const expira = Math.floor(Date.now() / 1000) + 3600;
    invoke.mockResolvedValue({
      data: { urls: ["turn:t:3478"], username: "u", credential: "c", expires_at: expira },
      error: null,
    });

    const { getIceServers } = await import("@/lib/webrtc-config");
    await getIceServers();
    await getIceServers();
    expect(invoke).toHaveBeenCalledTimes(1);
  });

  it("degrada para STUN quando a edge falha (nunca lanca)", async () => {
    invoke.mockResolvedValue({ data: null, error: { message: "boom" } });

    const { getIceServers } = await import("@/lib/webrtc-config");
    const servers = await getIceServers();
    expect(JSON.stringify(servers)).not.toContain("turn:");
  });

  it("nao le mais VITE_TURN do bundle", async () => {
    const env = import.meta.env as unknown as Record<string, string | undefined>;
    env.VITE_TURN_URL = "turn:do-bundle.example.com:3478";
    env.VITE_TURN_USER = "user-do-bundle";
    env.VITE_TURN_CRED = "cred-do-bundle";
    invoke.mockResolvedValue({ data: { urls: [], ttl: 0 }, error: null });

    const { getIceServers } = await import("@/lib/webrtc-config");
    const flat = JSON.stringify(await getIceServers());

    expect(flat).not.toContain("do-bundle");
    delete env.VITE_TURN_URL;
    delete env.VITE_TURN_USER;
    delete env.VITE_TURN_CRED;
  });
});

describe("RECOMMENDED_AUDIO_CONSTRAINTS", () => {
  it("ativa cancelamento de eco, supressao de ruido e AGC", async () => {
    const { RECOMMENDED_AUDIO_CONSTRAINTS } = await import("@/lib/webrtc-config");
    expect(RECOMMENDED_AUDIO_CONSTRAINTS.echoCancellation).toBe(true);
    expect(RECOMMENDED_AUDIO_CONSTRAINTS.noiseSuppression).toBe(true);
    expect(RECOMMENDED_AUDIO_CONSTRAINTS.autoGainControl).toBe(true);
  });
});
