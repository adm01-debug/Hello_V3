import { toast } from 'sonner';
import type { ExtensionOverview } from '@/hooks/useExtensionsOverview';
import { useColaborador, useColaboradores, useVincularColaborador } from '@/hooks/useColaboradores';
import { Badge } from '@/components/ui/badge';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';

const SEM_VINCULO = 'sem-vinculo';

/**
 * Valores possíveis de `status`, medidos no enum do DP em 2026-12-17:
 * `ativo, ferias, afastado, desligado, pendente`. O espelho copia o valor sem traduzir
 * (`rh_colaboradores_espelho.status` é TEXT e a sync grava `c.status` cru), então a chave
 * aqui precisa ser a do enum de origem — `admissao` nunca existiu e caía no valor cru.
 */
/** Status do DP que o seletor esconde das opções — ver `opcoes` abaixo. */
const STATUS_FORA_DA_LISTA = new Set(['desligado']);

const STATUS_VARIANTE: Record<string, 'subtle-success' | 'subtle-warning' | 'subtle-destructive'> = {
  ativo: 'subtle-success',
  ferias: 'subtle-warning',
  afastado: 'subtle-warning',
  pendente: 'subtle-warning',
  desligado: 'subtle-destructive',
};

const STATUS_ROTULO: Record<string, string> = {
  ativo: 'Ativo',
  ferias: 'Férias',
  afastado: 'Afastado',
  pendente: 'Em admissão',
  desligado: 'Desligado',
};

export default function SeletorColaborador({ extension }: { extension: ExtensionOverview }) {
  const { data: colaboradores, isLoading, isError } = useColaboradores();
  const { colaborador } = useColaborador(extension.colaborador_origem_id);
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

  // Vínculo que o seletor não consegue mostrar: ou o colaborador saiu do espelho do DP,
  // ou está num status que `opcoes` esconde. Sem este aviso a linha parece "sem vínculo".
  const vinculoForaDaLista =
    !isLoading &&
    extension.colaborador_origem_id !== null &&
    (colaborador === null || STATUS_FORA_DA_LISTA.has(colaborador.status));

  return (
    <div className="flex flex-col gap-1">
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

      {colaborador !== null && (
        <div className="flex flex-wrap items-center gap-1">
          <Badge variant="subtle" className="text-[10px]">
            {colaborador.cargo}
          </Badge>
          {colaborador.departamento !== null && colaborador.departamento !== '' && (
            <Badge variant="outline" className="text-[10px]">
              {colaborador.departamento}
            </Badge>
          )}
          {colaborador.status !== 'ativo' && (
            <Badge
              variant={STATUS_VARIANTE[colaborador.status] ?? 'subtle-warning'}
              className="text-[10px]"
            >
              {STATUS_ROTULO[colaborador.status] ?? colaborador.status}
            </Badge>
          )}
        </div>
      )}

      {vinculoForaDaLista && (
        <span className="text-destructive text-[10px]">
          {colaborador === null
            ? 'Vínculo órfão: este id não está mais no espelho do DP'
            : 'Colaborador desligado no DP — revise o vínculo'}
        </span>
      )}
    </div>
  );
}
