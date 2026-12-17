/**
 * Badge de cargo/departamento no seletor de colaborador do DP.
 *
 * `useColaborador` existia desde 2026-04 documentado "para usar em badges" e nenhum
 * componente o importava (auditoria de órfãos, `docs/audits/orfaos-src-2026-12-17.md`).
 * Aqui o hook roda de verdade: o mock é do cliente Supabase, não do hook, para que a
 * ligação `SeletorColaborador -> useColaborador -> useColaboradores` seja exercitada.
 */
import { describe, it, expect, vi, beforeEach } from 'vitest';
import { render, screen } from '@testing-library/react';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import type { ColaboradorEspelho } from '@/hooks/useColaboradores';

const mocks = vi.hoisted(() => ({
  linhas: [] as unknown[],
  erro: null as { message: string } | null,
  nuncaResolve: false,
}));

vi.mock('sonner', () => ({ toast: { success: vi.fn(), error: vi.fn() } }));

vi.mock('@/integrations/supabase/client', () => ({
  supabase: {
    from: () => ({
      select: () => ({
        order: () =>
          mocks.nuncaResolve
            ? new Promise(() => {})
            : Promise.resolve({ data: mocks.linhas, error: mocks.erro }),
      }),
    }),
  },
}));

import SeletorColaborador from '@/components/admin/extensions/SeletorColaborador';

const colaborador = (over: Partial<ColaboradorEspelho> = {}): ColaboradorEspelho => ({
  origem_id: 'o1',
  nome: 'Ana Lima',
  nome_social: null,
  cargo: 'Analista de Suporte',
  departamento: 'Atendimento',
  matricula: null,
  email: null,
  status: 'ativo',
  data_admissao: null,
  data_desligamento: null,
  cargo_nivel: null,
  cargo_cbo: null,
  sincronizado_em: null,
  sincronizacao_erro: null,
  ...over,
});

const ramal = (origemId: string | null) =>
  ({
    agent_id: 'a1',
    extension: '101',
    name: 'Ana',
    colaborador_origem_id: origemId,
    colaborador_nome: origemId === null ? null : 'Ana Lima',
  }) as never;

const montar = (origemId: string | null) => {
  const qc = new QueryClient({ defaultOptions: { queries: { retry: false } } });
  return render(
    <QueryClientProvider client={qc}>
      <SeletorColaborador extension={ramal(origemId)} />
    </QueryClientProvider>,
  );
};

describe('SeletorColaborador — badge de cargo e departamento', () => {
  beforeEach(() => {
    mocks.linhas = [colaborador()];
    mocks.erro = null;
    mocks.nuncaResolve = false;
  });

  it('mostra cargo e departamento do colaborador vinculado', async () => {
    montar('o1');

    expect(await screen.findByText('Analista de Suporte')).toBeInTheDocument();
    expect(screen.getByText('Atendimento')).toBeInTheDocument();
  });

  it('nao mostra badge nenhum quando o ramal nao tem vinculo', async () => {
    montar(null);

    expect(await screen.findByLabelText('Colaborador do DP')).toBeInTheDocument();
    expect(screen.queryByText('Analista de Suporte')).not.toBeInTheDocument();
    expect(screen.queryByText(/Vínculo órfão/)).not.toBeInTheDocument();
  });

  it('omite o departamento quando o DP nao preencheu', async () => {
    mocks.linhas = [colaborador({ departamento: null })];
    montar('o1');

    expect(await screen.findByText('Analista de Suporte')).toBeInTheDocument();
    expect(screen.queryByText('Atendimento')).not.toBeInTheDocument();
  });

  it('marca status diferente de ativo', async () => {
    mocks.linhas = [colaborador({ status: 'ferias' })];
    montar('o1');

    expect(await screen.findByText('Férias')).toBeInTheDocument();
  });

  it('avisa quando o vinculo aponta para colaborador desligado', async () => {
    mocks.linhas = [colaborador({ status: 'desligado' })];
    montar('o1');

    expect(await screen.findByText('Desligado')).toBeInTheDocument();
    expect(screen.getByText(/Colaborador desligado no DP/)).toBeInTheDocument();
  });

  it('avisa quando o id vinculado sumiu do espelho do DP', async () => {
    mocks.linhas = [colaborador({ origem_id: 'outro' })];
    montar('o1');

    expect(await screen.findByText(/Vínculo órfão/)).toBeInTheDocument();
  });

  it('nao acusa vinculo orfao enquanto o espelho esta carregando', async () => {
    mocks.nuncaResolve = true;
    montar('o1');

    expect(await screen.findByLabelText('Colaborador do DP')).toBeInTheDocument();
    expect(screen.queryByText(/Vínculo órfão/)).not.toBeInTheDocument();
  });

  // Regressao: o mapa de status usava a chave 'admissao', que nao existe no enum do DP
  // (medido em 2026-12-17: ativo, ferias, afastado, desligado, pendente). Com isso o badge
  // renderizava o valor cru 'pendente' em vez do rotulo.
  it('traduz o status pendente em vez de mostrar o valor cru do enum', async () => {
    mocks.linhas = [colaborador({ status: 'pendente' })];
    montar('o1');

    expect(await screen.findByText('Em admissão')).toBeInTheDocument();
    expect(screen.queryByText('pendente')).not.toBeInTheDocument();
  });

  it('mostra o erro do espelho em vez dos badges', async () => {
    mocks.erro = { message: 'falha' };
    montar('o1');

    expect(await screen.findByText('Erro ao carregar colaboradores do DP')).toBeInTheDocument();
    expect(screen.queryByText('Analista de Suporte')).not.toBeInTheDocument();
  });
});
