import { describe, it, expect } from 'vitest';
import {
  avaliarRegrasDeDiscagem,
  comoNumero,
  consentimentoVigente,
  mesmoTelefone,
  minutosParaSegundos,
  segundosParaMinutos,
} from '../discagem';

const agora = new Date('2026-12-04T15:00:00Z');
const base = {
  maxTentativasPorDia: 3,
  intervaloSegundos: 3600,
  lgpdExigeConsentimento: false,
  consentimento: null,
  agora,
};

describe('regras de compliance na discagem (etapas 121 e 123)', () => {
  it('libera quando nao ha historico nem limite estourado', () => {
    expect(avaliarRegrasDeDiscagem({ ...base, historico: null })).toEqual({ motivos: [] });
    expect(avaliarRegrasDeDiscagem({ ...base, historico: { tentativasNoDia: 1, ultimaTentativaEm: '2026-12-04T13:00:00Z' } }))
      .toEqual({ motivos: [] });
  });

  it('recusa ao atingir o maximo de tentativas do dia', () => {
    const r = avaliarRegrasDeDiscagem({
      ...base,
      historico: { tentativasNoDia: 3, ultimaTentativaEm: '2026-12-04T13:00:00Z' },
    });
    expect(r.motivos).toHaveLength(1);
    expect(r.motivos[0]).toContain('Limite de 3 tentativa(s) por dia');
  });

  it('recusa quando o intervalo minimo ainda nao passou e diz quanto falta', () => {
    const r = avaliarRegrasDeDiscagem({
      ...base,
      historico: { tentativasNoDia: 1, ultimaTentativaEm: '2026-12-04T14:40:00Z' },
    });
    expect(r.motivos[0]).toContain('Intervalo mínimo');
    expect(r.motivos[0]).toContain('40 min');
  });

  it('aplica as tres regras juntas sem duplicar motivo', () => {
    const r = avaliarRegrasDeDiscagem({
      ...base,
      lgpdExigeConsentimento: true,
      historico: { tentativasNoDia: 5, ultimaTentativaEm: '2026-12-04T14:59:00Z' },
      consentimento: { vigente: false, registrado: false },
    });
    expect(r.motivos).toHaveLength(3);
    expect(r.motivos[2]).toContain('Sem consentimento LGPD');
  });

  it('distingue consentimento revogado de nunca registrado', () => {
    const revogado = avaliarRegrasDeDiscagem({
      ...base,
      lgpdExigeConsentimento: true,
      historico: null,
      consentimento: { vigente: false, registrado: true },
    });
    expect(revogado.motivos[0]).toContain('recusou ou revogou');
  });

  it('so o registro mais recente vale: apos um true, um false revoga', () => {
    const r = consentimentoVigente(
      [
        { consent_given: true, revoked_at: null, expires_at: null, recorded_at: '2026-01-01T00:00:00Z' },
        { consent_given: false, revoked_at: null, expires_at: null, recorded_at: '2026-06-01T00:00:00Z' },
      ],
      agora,
    );
    expect(r).toEqual({ vigente: false, registrado: true });
  });

  it('consentimento expirado nao vale', () => {
    expect(consentimentoVigente(
      [{ consent_given: true, revoked_at: null, expires_at: '2026-11-01T00:00:00Z', recorded_at: '2025-11-01T00:00:00Z' }],
      agora,
    ).vigente).toBe(false);
  });

  it('compara telefones por digitos e aceita DDD ausente de um lado', () => {
    expect(mesmoTelefone('+55 (11) 99999-9999', '5511999999999')).toBe(true);
    expect(mesmoTelefone('11999999999', '+5511999999999')).toBe(true);
    expect(mesmoTelefone('11999999999', '11999999998')).toBe(false);
    expect(mesmoTelefone(null, '11999999999')).toBe(false);
  });

  it('converte a unidade entre tela (minutos) e banco (segundos) — etapa 123', () => {
    expect(segundosParaMinutos(3600)).toBe(60);
    expect(minutosParaSegundos(60)).toBe(3600);
    expect(comoNumero('3600', 0)).toBe(3600);
    expect(comoNumero(null, 3600)).toBe(3600);
  });
});