import { describe, it, expect } from 'vitest';
import {
  ehAcaoDeEscrita,
  statusTransitorio,
  statusDoErro,
  esperaDaTentativa,
} from '../retry';

describe('retry do Bitrix (etapa 215)', () => {
  it('nunca repete escrita no CRM', () => {
    expect(ehAcaoDeEscrita('create_lead')).toBe(true);
    expect(ehAcaoDeEscrita('update_deal')).toBe(true);
    expect(ehAcaoDeEscrita('get_leads')).toBe(false);
    expect(ehAcaoDeEscrita('get_user')).toBe(false);
  });

  it('so considera transitorio o que pode melhorar sozinho', () => {
    expect(statusTransitorio(500)).toBe(true);
    expect(statusTransitorio(503)).toBe(true);
    expect(statusTransitorio(429)).toBe(true);
    expect(statusTransitorio(408)).toBe(true);
    expect(statusTransitorio(400)).toBe(false);
    expect(statusTransitorio(403)).toBe(false);
    expect(statusTransitorio(404)).toBe(false);
    expect(statusTransitorio(null)).toBe(false);
  });

  it('le o status e o Retry-After do erro do functions.invoke', async () => {
    const erro = {
      context: new Response('', { status: 429, headers: { 'Retry-After': '3' } }),
    };
    await expect(statusDoErro(erro)).resolves.toEqual({ status: 429, retryAfterMs: 3000 });
    await expect(statusDoErro(new Error('rede'))).resolves.toEqual({ status: null, retryAfterMs: null });
  });

  it('espera cresce e respeita o teto, mas obedece ao Retry-After', () => {
    expect(esperaDaTentativa(0, null)).toBe(1000);
    expect(esperaDaTentativa(1, null)).toBe(2000);
    expect(esperaDaTentativa(2, null)).toBe(4000);
    expect(esperaDaTentativa(10, null)).toBe(8000);
    expect(esperaDaTentativa(0, 5000)).toBe(5000);
    expect(esperaDaTentativa(0, 60000)).toBe(8000);
  });
});
