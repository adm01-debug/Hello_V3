import { describe, it, expect } from 'vitest';
import { escopoDeEscuta, podeEscutar } from '@/lib/recordings/escuta';

// Decisão do dono (26/12/2026): atendente ouve as próprias, gestor as da equipe,
// diretoria e administrador todas. Ninguém baixa.
describe('escuta de gravações por papel', () => {
  const propria = { agentName: 'Ana Souza', department: 'Comercial' };
  const daEquipe = { agentName: 'Bruno Lima', department: 'Comercial' };
  const deOutraEquipe = { agentName: 'Carla Dias', department: 'Suporte' };
  const semAtendente = { agentName: null, department: null };

  it('mapeia papel para escopo de escuta', () => {
    expect(escopoDeEscuta('agent')).toBe('proprias');
    expect(escopoDeEscuta('supervisor')).toBe('equipe');
    expect(escopoDeEscuta('admin')).toBe('todas');
    expect(escopoDeEscuta('viewer')).toBe('nenhuma');
    expect(escopoDeEscuta(null)).toBe('nenhuma');
  });

  it('atendente ouve só as próprias', () => {
    const atendente = { role: 'agent' as const, fullName: 'ana souza', department: 'Comercial' };
    expect(podeEscutar(atendente, propria)).toBe(true);
    expect(podeEscutar(atendente, daEquipe)).toBe(false);
    expect(podeEscutar(atendente, deOutraEquipe)).toBe(false);
    expect(podeEscutar(atendente, semAtendente)).toBe(false);
  });

  it('atendente sem nome no perfil não ouve nada (não dá para provar que é dele)', () => {
    const atendente = { role: 'agent' as const, fullName: null };
    expect(podeEscutar(atendente, propria)).toBe(false);
    expect(podeEscutar(atendente, semAtendente)).toBe(false);
  });

  it('gestor ouve a equipe e não ouve outra equipe', () => {
    const gestor = { role: 'supervisor' as const, fullName: 'Diego Rocha', department: 'Comercial' };
    expect(podeEscutar(gestor, daEquipe)).toBe(true);
    expect(podeEscutar(gestor, propria)).toBe(true);
    expect(podeEscutar(gestor, deOutraEquipe)).toBe(false);
  });

  it('gestor ouve também as próprias chamadas', () => {
    const gestor = { role: 'supervisor' as const, fullName: 'Diego Rocha', department: 'Comercial' };
    expect(podeEscutar(gestor, { agentName: 'Diego Rocha', department: 'Suporte' })).toBe(true);
  });

  it('gestor sem departamento não enxerga equipe nenhuma e cai nas próprias', () => {
    const gestor = { role: 'supervisor' as const, fullName: 'Diego Rocha', department: null };
    expect(podeEscutar(gestor, daEquipe)).toBe(false);
    expect(podeEscutar(gestor, { agentName: 'Diego Rocha', department: null })).toBe(true);
  });

  it('diretoria e administração ouvem todas, inclusive gravação antiga sem atendente', () => {
    const diretoria = { role: 'admin' as const, fullName: null };
    expect(podeEscutar(diretoria, propria)).toBe(true);
    expect(podeEscutar(diretoria, deOutraEquipe)).toBe(true);
    expect(podeEscutar(diretoria, semAtendente)).toBe(true);
  });

  it('perfil de leitura (viewer) não ouve nenhuma', () => {
    expect(podeEscutar({ role: 'viewer', fullName: 'Ana Souza', department: 'Comercial' }, propria)).toBe(false);
  });
});
