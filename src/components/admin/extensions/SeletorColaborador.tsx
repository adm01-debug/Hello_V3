import { toast } from 'sonner';
import type { ExtensionOverview } from '@/hooks/useExtensionsOverview';
import { useColaboradores, useVincularColaborador } from '@/hooks/useColaboradores';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const SEM_VINCULO = 'sem-vinculo';

export default function SeletorColaborador({ extension }: { extension: ExtensionOverview }) {
  const { data: colaboradores, isLoading, isError } = useColaboradores();
  const vincular = useVincularColaborador();

  // Ativos e afastados continuam vinculáveis: quem volta das férias não perde o ramal.
  const opcoes = (colaboradores ?? []).filter((c) => c.status !== 'desligado');
  const valorAtual = extension.colaborador_origem_id ?? SEM_VINCULO;

  const alterar = (valor: string) => {
    const origemId = valor === SEM_VINCULO ? null : valor;
    const rotulo = origemId
      ? opcoes.find((c) => c.origem_id === origemId)?.nome ?? origemId
      : extension.name;
    vincular.mutate(
      { agentId: extension.agent_id, origemId, rotulo },
      {
        onSuccess: () =>
          toast.success(origemId ? 'Ramal vinculado ao colaborador do DP' : 'Vínculo com o DP removido'),
        onError: (err) => toast.error('Falha ao vincular', { description: (err as Error).message }),
      },
    );
  };

  if (isError) {
    return <span className="text-destructive text-xs">Erro ao carregar colaboradores do DP</span>;
  }

  return (
    <Select value={valorAtual} onValueChange={alterar} disabled={isLoading || vincular.isPending}>
      <SelectTrigger className="h-8 w-[220px]" aria-label="Colaborador do DP">
        <SelectValue placeholder={isLoading ? 'Carregando…' : 'Selecionar colaborador'} />
      </SelectTrigger>
      <SelectContent>
        <SelectItem value={SEM_VINCULO}>Sem vínculo</SelectItem>
        {opcoes.map((c) => (
          <SelectItem key={c.origem_id} value={c.origem_id}>
            {c.nome} — {c.cargo}
          </SelectItem>
        ))}
      </SelectContent>
    </Select>
  );
}
