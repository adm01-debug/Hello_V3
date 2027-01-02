import { describe, it, expect } from 'vitest';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../../../..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

describe('Landmarks da aplicacao (E527)', () => {
  it('AppLayout expoe um unico <main> nativo e o Index nao aninha outro', () => {
    const layout = read('src/components/layout/AppLayout.tsx');
    const index = read('src/pages/Index.tsx');
    expect(layout.match(/<main[\s>]/g)).toHaveLength(1);
    expect(layout).toContain('id="main-content"');
    expect(index).not.toMatch(/<main[\s>]/);
    expect(index).not.toContain('SidebarInset');
  });
});

describe('Contraste das telas (E527)', () => {
  it('sidebar usa o token cheio e o tema escuro sobe o foreground para 74%', () => {
    const sidebar = read('src/components/layout/AppSidebar.tsx');
    const css = read('src/index.css');
    expect(sidebar).not.toMatch(/text-sidebar-foreground\/(40|80)\b/);
    expect(css).toContain('--sidebar-foreground: 230 15% 74%;');
  });

  it('textos de estado vazio e labels do dashboard nao usam opacidade reduzida', () => {
    expect(read('src/components/ui/empty-state.tsx')).not.toContain('text-muted-foreground/80');
    expect(read('src/pages/CallFlowDesigner.tsx')).not.toContain('text-muted-foreground/60');
    expect(read('src/pages/Index.tsx')).not.toContain('text-muted-foreground/60');
  });

  it('badge destrutivo escurece no tema escuro para atingir AA', () => {
    const badge = read('src/components/ui/badge.tsx');
    const css = read('src/index.css');
    expect(css.split('.dark {')[0]).toMatch(/--destructive-foreground: 0 0% 100%/);
    expect(css.split('.dark {')[1]).toMatch(/--destructive-foreground: 0 0% 6%/);
    expect(badge).toMatch(/destructive:.*dark:text-destructive-foreground/);
    const qs = read('src/components/dashboard/QueueStatus.tsx');
    expect(qs).toContain('(stats?.waiting ?? 0) > 5 ? "text-destructive dark:text-destructive-foreground"');
    expect(qs).toContain('<div className="flex items-center gap-2 text-muted-foreground">\n              <CheckCircle className="h-4 w-4" />\n              <span className="text-xs">Abandonadas</span>');
    expect(read("src/components/dashboard/StatsCard.tsx")).toContain("dark:text-destructive-foreground bg-destructive/10");
    expect(read("src/components/supervisor/panel/QueueMetricsGrid.tsx")).toContain("dark:text-foreground");
    expect(badge).toMatch(/warning:.*dark:bg-\[hsl\(45_100%_38%\)\]/);
  });
});

describe('Rotulos acessiveis de controles (E527)', () => {
  it('select de periodo dos relatorios tem aria-label', () => {
    expect(read('src/pages/Reports.tsx')).toContain('aria-label="Período do relatório"');
  });

  it('barras de progresso de tempo em espera tem aria-label', () => {
    expect(read('src/pages/HoldMetrics.tsx')).toMatch(/<Progress value=\{agent\.holdPercentage\} aria-label=/);
  });
});

describe('Exclusoes com confirmacao (E527)', () => {
  const cases: Array<[string, string]> = [
    ['src/pages/MultiDeviceRing.tsx', 'Remover dispositivo?'],
    ['src/components/queues/QueueSkillRequirements.tsx', 'Remover requisito de habilidade?'],
    ['src/components/contacts/ContactAlertsDropdown.tsx', 'Excluir o alerta?'],
    ['src/components/coaching/CoachingPanel.tsx', 'Excluir recomendação?'],
    ['src/components/contacts/SavedFiltersBar.tsx', 'Remover filtro salvo?'],
  ];

  it.each(cases)('%s pede confirmacao antes de excluir', (file, title) => {
    const source = read(file);
    expect(source).toContain('<AlertDialog');
    expect(source).toContain(title);
    expect(source).toContain('<AlertDialogCancel>Cancelar</AlertDialogCancel>');
  });
});
describe('E527 atalho de busca do topo', () => {
  it('o texto do atalho usa a cor secundaria cheia (com /70 media 3,59:1)', async () => {
    const { readFileSync } = await import('node:fs');
    const layout = readFileSync('src/components/layout/AppLayout.tsx', 'utf8');
    const kbd = layout.match(/<kbd className="([^"]+)"/)?.[1] ?? '';
    expect(kbd).toContain('text-muted-foreground');
    expect(kbd).not.toContain('text-muted-foreground/');
  });
});
