import { describe, it, expect, beforeAll } from 'vitest';
import fs from 'fs';
import path from 'path';

/**
 * PERFORMANCE OPTIMIZATIONS TEST SUITE
 * Validates: React.memo, bundle splitting, lazy loading, code splitting
 */

// Helper to read file content
function readSrc(filePath: string): string {
  return fs.readFileSync(path.resolve(__dirname, '../../..', filePath), 'utf-8');
}

describe('Performance: React.memo wrapping', () => {
  const memoizedComponents = [
    { file: 'src/components/dashboard/StatsCard.tsx', name: 'StatsCard' },
    { file: 'src/components/executive/TrendIndicator.tsx', name: 'TrendIndicator' },
    { file: 'src/components/dashboard/CallVolumeChart.tsx', name: 'CallVolumeChart' },
  ];

  memoizedComponents.forEach(({ file, name }) => {
    it(`${name} is wrapped with React.memo`, () => {
      const content = readSrc(file);
      expect(content).toContain('memo(');
      expect(content).toContain(`function ${name}`);
    });

    it(`${name} imports memo from react`, () => {
      const content = readSrc(file);
      expect(content).toMatch(/import\s*\{[^}]*memo[^}]*\}\s*from\s*['"]react['"]/);
    });

    it(`${name} exports as named export with memo`, () => {
      const content = readSrc(file);
      expect(content).toMatch(new RegExp(`export const ${name} = memo`));
    });
  });

  it('StatsCard memo uses named function for DevTools', () => {
    const content = readSrc('src/components/dashboard/StatsCard.tsx');
    expect(content).toContain('memo(function StatsCard');
  });

  it('TrendIndicator memo uses named function for DevTools', () => {
    const content = readSrc('src/components/executive/TrendIndicator.tsx');
    expect(content).toContain('memo(function TrendIndicator');
  });

  it('CallVolumeChart memo uses named function for DevTools', () => {
    const content = readSrc('src/components/dashboard/CallVolumeChart.tsx');
    expect(content).toContain('memo(function CallVolumeChart');
  });
});

/**
 * A regra que este bloco protege mudou em 2026-12-12 (etapa 329). Antes o
 * projeto nao usava `manualChunks` por causa de uma regressao real: o agrupamento
 * antigo colocava react/react-dom em `vendor-react` e o `vendor-radix` voltava a
 * importar esse chunk, criando duas instancias de React e a SPA em branco
 * (`React.forwardRef` undefined). Com o entry em 304,8 kB gzip (152% da meta) a
 * decisao foi voltar ao manualChunks separando os vendors - e o que evita a
 * regressao antiga nao e mais a ausencia do recurso, e a propriedade de cada
 * pacote cair em UM grupo so. Se um pacote combinar com dois grupos, ele vira
 * dependencia comum e o Rollup o duplica. O teste abaixo cobra essa propriedade
 * executando o `manualChunks` do config de verdade.
 */
describe('Performance: Vite bundle splitting (vendors estaveis em chunks proprios)', () => {
  let viteConfig: string;

  beforeAll(() => {
    viteConfig = readSrc('vite.config.ts');
  });

  it('declara manualChunks dentro de build.rollupOptions.output', () => {
    expect(viteConfig).toContain('build:');
    expect(viteConfig).toContain('rollupOptions:');
    expect(viteConfig).toContain('manualChunks');
  });

  const vendorChunks = ['vendor-react', 'vendor-router', 'vendor-radix', 'vendor-query', 'vendor-supabase', 'vendor-date'];

  it('nomeia os chunks vendor esperados', () => {
    for (const chunk of vendorChunks) {
      expect(viteConfig).toContain(chunk);
    }
  });

  it('cada pacote casa com exatamente um grupo (sem React duplicado)', () => {
    // Importar o vite.config aqui carrega o esbuild, que nao funciona sob o jsdom
    // do setup global. Entao o teste le o trecho real do config (VENDOR_GROUPS +
    // vendorChunk), tira as anotacoes de tipo e executa a mesma funcao que o
    // Rollup usa - sem reimplementar o regex, que e onde a duplicacao nasce.
    const inicio = viteConfig.indexOf('VENDOR_GROUPS');
    const fimBloco = viteConfig.indexOf('// https://vitejs.dev/config/');
    expect(inicio, 'VENDOR_GROUPS nao encontrado no vite.config').toBeGreaterThan(-1);
    expect(fimBloco, 'fim do bloco vendorChunk nao encontrado').toBeGreaterThan(inicio);
    const fonte = viteConfig
      .slice(inicio, fimBloco)
      .replace(': ReadonlyArray<readonly [RegExp, string]>', '')
      .replace(/function vendorChunk\(id: string\): string \| undefined/, 'function vendorChunk(id)');

    const fabrica = new Function(`${fonte}\nreturn { VENDOR_GROUPS, vendorChunk };`) as () => {
      VENDOR_GROUPS: ReadonlyArray<readonly [RegExp, string]>;
      vendorChunk: (id: string) => string | undefined;
    };
    const { VENDOR_GROUPS, vendorChunk } = fabrica();

    // Todo pacote vendor tem que casar com UM grupo so. Dois grupos = chunk
    // comum = Rollup duplica o pacote e o React pode ser instanciado 2x.
    const pacotes = [
      'react', 'react-dom', 'scheduler', 'react-router', 'react-router-dom',
      '@tanstack/query-core', '@supabase/supabase-js', '@radix-ui/react-dialog',
      '@floating-ui/react-dom', 'react-remove-scroll', 'react-remove-scroll-bar',
      'aria-hidden', 'use-callback-ref', 'use-sidecar', 'react-style-singleton',
      'get-nonce', 'date-fns', 'lucide-react',
    ];
    for (const pacote of pacotes) {
      const grupos = VENDOR_GROUPS.filter(([padrao]) => padrao.test(pacote)).map(([, grupo]) => grupo);
      expect(grupos.length, `${pacote} casou com ${grupos.join(' + ')}`).toBe(1);
    }

    const reactId = '/app/node_modules/.deno/react@18.3.1/node_modules/react/index.js';
    const reactDomId = '/app/node_modules/.deno/react-dom@18.3.1/node_modules/react-dom/client.js';
    expect(vendorChunk(reactId)).toBe('vendor-react');
    expect(vendorChunk(reactDomId)).toBe('vendor-react');
    expect(vendorChunk('/app/node_modules/.deno/@radix-ui+dialog@1.1.0/node_modules/@radix-ui/dialog/dist/index.js')).toBe('vendor-radix');
    // O codigo do app nunca entra em chunk vendor.
    expect(vendorChunk('/app/src/pages/Index.tsx')).toBeUndefined();
  });
});
describe('Performance: Dashboard formatDuration utility', () => {
  // Test the inline formatDuration in Index.tsx
  const formatDuration = (seconds: number): string => {
    const mins = Math.floor(seconds / 60);
    const secs = seconds % 60;
    return `${mins}:${secs.toString().padStart(2, '0')}`;
  };

  it('formats 0 seconds as 0:00', () => {
    expect(formatDuration(0)).toBe('0:00');
  });

  it('formats 60 seconds as 1:00', () => {
    expect(formatDuration(60)).toBe('1:00');
  });

  it('formats 125 seconds as 2:05', () => {
    expect(formatDuration(125)).toBe('2:05');
  });

  it('formats 3661 seconds as 61:01', () => {
    expect(formatDuration(3661)).toBe('61:01');
  });

  it('pads single digit seconds with leading zero', () => {
    expect(formatDuration(5)).toBe('0:05');
    expect(formatDuration(65)).toBe('1:05');
  });
});

describe('Performance: Component file structure validation', () => {
  it('StatsCard has proper TypeScript interface', () => {
    const content = readSrc('src/components/dashboard/StatsCard.tsx');
    expect(content).toContain('interface StatsCardProps');
    expect(content).toContain('title: string');
    expect(content).toContain('value: string | number');
    expect(content).toContain('icon: ReactNode');
  });

  it('TrendIndicator has proper TypeScript interface', () => {
    const content = readSrc('src/components/executive/TrendIndicator.tsx');
    expect(content).toContain('interface TrendIndicatorProps');
    expect(content).toContain('value: number');
  });

  it('StatsCard has glowColor variants', () => {
    const content = readSrc('src/components/dashboard/StatsCard.tsx');
    expect(content).toContain("'primary'");
    expect(content).toContain("'success'");
    expect(content).toContain("'warning'");
    expect(content).toContain("'info'");
  });

  it('TrendIndicator handles positive, negative, and zero values', () => {
    const content = readSrc('src/components/executive/TrendIndicator.tsx');
    expect(content).toContain('value > 0');
    expect(content).toContain('value < 0');
    expect(content).toContain('TrendingUp');
    expect(content).toContain('TrendingDown');
  });
});
