// E163 - o QR do provisionamento carrega a senha do ramal: fica na tela, nao sai em arquivo.
import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { resolve } from 'node:path';

const fonte = readFileSync(resolve(__dirname, '../QRProvisioning.tsx'), 'utf8');

describe('QRProvisioning sem saida de arquivo', () => {
  it('nao tem botao de baixar', () => {
    expect(fonte).not.toContain('Baixar PNG');
    expect(fonte).not.toContain('handleDownloadQR');
  });

  it('nao cria arquivo nem link de download', () => {
    expect(fonte).not.toContain('link.download');
    expect(fonte).not.toContain("createElement('a')");
    expect(fonte).not.toContain('toDataURL');
  });

  it('continua mostrando o QR e copiando os dados na tela', () => {
    expect(fonte).toContain('<QRCodeSVG');
    expect(fonte).toContain('Copiar Dados');
  });
});
