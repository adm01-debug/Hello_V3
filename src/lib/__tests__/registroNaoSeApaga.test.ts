/**
 * Registro de login, bloqueio, auditoria e segurança não se apaga (regra do dono, 27/12/2026).
 *
 * O banco já recusa; esta guarda avisa antes, na PR. Reprovou? Mude o código, não esta lista. Função SQL é conferida por
 * `supabase/tests/registro_protegido_rls_test.sql`.
 */
import { readdirSync, readFileSync } from 'node:fs';
import { join } from 'node:path';
import { describe, expect, it } from 'vitest';

const REGISTROS = ['login_attempts', 'account_lockouts', 'audit_logs', 'call_control_audit_logs', 'security_alerts', 'password_reset_requests', 'rate_limit_logs'];

const APAGA = new RegExp(`\\.from\\(\\s*['"\`](${REGISTROS.join('|')})['"\`]\\s*\\)((?!\\.from\\()[\\s\\S]){0,300}?\\.delete\\(`);

function arquivos(pasta: string): string[] {
  return readdirSync(pasta, { withFileTypes: true }).flatMap((e) => {
    const caminho = join(pasta, e.name);
    if (e.isDirectory()) return e.name === '__tests__' || e.name === 'node_modules' ? [] : arquivos(caminho);
    return /\.tsx?$/.test(e.name) && !/[._]test\.tsx?$/.test(e.name) ? [caminho] : [];
  });
}

describe('registro não se apaga', () => {
  it.each(['src', 'supabase/functions'])('nenhum código de %s apaga registro', (pasta) => {
    const lista = arquivos(pasta);
    expect(lista.length).toBeGreaterThan(50);
    expect(lista.filter((f) => APAGA.test(readFileSync(f, 'utf8')))).toEqual([]);
  });

  it('a guarda reconhece o que procura', () => {
    expect(APAGA.test("supabase\n  .from('audit_logs')\n  .delete()\n  .lt('created_at', x)")).toBe(true);
    expect(APAGA.test("supabase.from(\"rate_limit_logs\").delete({ count: 'exact' })")).toBe(true);
    expect(APAGA.test("supabase.from('audit_logs').select('*'); supabase.from('voip_trunks').delete()")).toBe(false);
  });
});
