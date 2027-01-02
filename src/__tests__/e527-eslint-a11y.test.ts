import { describe, it, expect } from 'vitest';
import { ESLint } from 'eslint';

describe('auditoria, achado 12: o lint de acessibilidade enxerga Label/Input', () => {
  it('acusa rotulo sem campo associado', async () => {
    const [r] = await new ESLint().lintText(
      "import { Label } from '@/components/ui/label';\nexport const X = () => <Label>Nome</Label>;\n",
      { filePath: 'src/pages/exemplo-a11y.tsx' },
    );
    expect(r.messages.map((m) => m.ruleId)).toContain('jsx-a11y/label-has-associated-control');
  }, 60_000);
});
