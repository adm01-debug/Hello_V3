import { describe, it, expect } from 'vitest';
import { rotuloPapel, rotuloPapeis, rotuloRota } from '../labels';

describe('labels (etapa 279)', () => {
  it('traduz os quatro papeis do sistema', () => {
    expect(rotuloPapel('admin')).toBe('Administrador');
    expect(rotuloPapel('supervisor')).toBe('Supervisor');
    expect(rotuloPapel('agent')).toBe('Agente');
    expect(rotuloPapel('viewer')).toBe('Visualizador');
  });

  it('papel desconhecido ou ausente nao deixa a tela muda', () => {
    expect(rotuloPapel(null)).toBe('sem papel definido');
    expect(rotuloPapel('auditor')).toBe('auditor');
  });

  it('lista de papeis vira frase natural', () => {
    expect(rotuloPapeis(['admin'])).toBe('Administrador');
    expect(rotuloPapeis(['supervisor', 'admin'])).toBe('Supervisor ou Administrador');
    expect(rotuloPapeis([])).toBe('perfil autorizado');
  });

  it('nomeia as telas conhecidas', () => {
    expect(rotuloRota('/audit-logs')).toBe('Registro de auditoria');
    expect(rotuloRota('/audit-logs/')).toBe('Registro de auditoria');
    expect(rotuloRota('/audit-logs?page=2')).toBe('Registro de auditoria');
  });

  it('rota desconhecida vira nome legivel, nao caminho cru', () => {
    expect(rotuloRota('/relatorios-de-qualidade')).toBe('Relatorios de qualidade');
    expect(rotuloRota('/')).toBe('Painel inicial');
    expect(rotuloRota(null)).toBe('esta página');
  });
});