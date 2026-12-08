/**
 * Colaboradores da Promo Brindes — leitura do espelho do Departamento Pessoal V3.
 *
 * Nada nesta tela e editavel: o DP e o dono. Mostrar aqui com um selo de origem
 * evita que alguem recadastre a mesma pessoa em dois lugares.
 */
import { useMemo, useState } from 'react';
import { Card, CardContent } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { AlertTriangle, Search, Users } from 'lucide-react';
import { NeonPageLayout } from '@/components/layout/NeonPageLayout';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useColaboradores, useEstadoEspelhoColaboradores } from '@/hooks/useColaboradores';

const ROTULO_STATUS: Record<string, string> = {
  ativo: 'Ativo',
  ferias: 'Férias',
  afastado: 'Afastado',
  admissao: 'Em admissão',
  desligado: 'Desligado',
};

function varianteStatus(status: string): 'default' | 'secondary' | 'destructive' | 'outline' {
  if (status === 'ativo') return 'default';
  if (status === 'desligado') return 'destructive';
  if (status === 'ferias' || status === 'afastado') return 'secondary';
  return 'outline';
}

export default function Colaboradores() {
  usePageTitle('Colaboradores');
  const { data, isLoading, isError, error } = useColaboradores();
  const { data: estado } = useEstadoEspelhoColaboradores();
  const [busca, setBusca] = useState('');
  const [departamento, setDepartamento] = useState('todos');
  const [status, setStatus] = useState('todos');

  const departamentos = useMemo(
    () => Array.from(new Set((data ?? []).map((c) => c.departamento).filter(Boolean) as string[])).sort(),
    [data],
  );

  const linhas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return (data ?? []).filter((c) => {
      if (departamento !== 'todos' && c.departamento !== departamento) return false;
      if (status !== 'todos' && c.status !== status) return false;
      if (!termo) return true;
      return [c.nome, c.cargo, c.email, c.matricula]
        .filter(Boolean)
        .some((v) => String(v).toLowerCase().includes(termo));
    });
  }, [data, busca, departamento, status]);

  const ativos = (data ?? []).filter((c) => c.status === 'ativo').length;
  const ultimaSync = estado?.sincronizado_em
    ? new Date(estado.sincronizado_em).toLocaleString('pt-BR')
    : null;

  return (
    <NeonPageLayout>
      <div className="flex items-center justify-between gap-4 flex-wrap">
        <div>
          <h1 className="text-3xl font-bold">Colaboradores</h1>
          <p className="text-muted-foreground">
            Efetivo e cargos vindos do Departamento Pessoal — somente leitura
          </p>
        </div>
        <div className="flex flex-col items-end gap-1">
          <Badge variant="outline" className="gap-1">
            <Users className="h-3 w-3" /> {ativos} ativos de {data?.length ?? 0}
          </Badge>
          <span className="text-xs text-muted-foreground">
            {ultimaSync ? `Sincronizado com o DP em ${ultimaSync}` : 'Ainda sem sincronização registrada'}
          </span>
        </div>
      </div>

      {estado?.ultimo_erro && (
        <Card className="border-amber-500/40">
          <CardContent className="pt-6 flex items-start gap-2 text-sm">
            <AlertTriangle className="h-4 w-4 mt-0.5 text-amber-500" />
            <span>
              A última sincronização com o Departamento Pessoal falhou: {estado.ultimo_erro}
            </span>
          </CardContent>
        </Card>
      )}

      <div className="grid gap-3 md:grid-cols-[1fr_auto_auto]">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-muted-foreground" />
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome, cargo, e-mail ou matrícula"
            className="pl-9"
            aria-label="Buscar colaborador"
          />
        </div>
        <Select value={departamento} onValueChange={setDepartamento}>
          <SelectTrigger className="w-[200px]" aria-label="Departamento">
            <SelectValue placeholder="Departamento" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Todos os departamentos</SelectItem>
            {departamentos.map((d) => (
              <SelectItem key={d} value={d}>{d}</SelectItem>
            ))}
          </SelectContent>
        </Select>
        <Select value={status} onValueChange={setStatus}>
          <SelectTrigger className="w-[170px]" aria-label="Situação">
            <SelectValue placeholder="Situação" />
          </SelectTrigger>
          <SelectContent>
            <SelectItem value="todos">Toda situação</SelectItem>
            {Object.entries(ROTULO_STATUS).map(([valor, rotulo]) => (
              <SelectItem key={valor} value={valor}>{rotulo}</SelectItem>
            ))}
          </SelectContent>
        </Select>
      </div>

      {isError && (
        <Card className="border-destructive/40">
          <CardContent className="pt-6 flex items-center gap-2 text-destructive">
            <AlertTriangle className="h-4 w-4" />
            Não foi possível carregar os colaboradores: {(error as Error)?.message ?? 'erro desconhecido'}
          </CardContent>
        </Card>
      )}

      {isLoading && <p className="text-muted-foreground">Carregando colaboradores…</p>}

      {!isLoading && !isError && linhas.length === 0 && (
        <Card>
          <CardContent className="pt-6 text-muted-foreground">
            Nenhum colaborador encontrado. Se a lista deveria ter gente, a sincronização
            com o Departamento Pessoal ainda não rodou.
          </CardContent>
        </Card>
      )}

      {linhas.length > 0 && (
        <div className="rounded-lg border overflow-x-auto">
          <table className="w-full text-sm">
            <thead className="bg-muted/40 text-left">
              <tr>
                <th className="p-3 font-medium">Colaborador</th>
                <th className="p-3 font-medium">Cargo</th>
                <th className="p-3 font-medium">Departamento</th>
                <th className="p-3 font-medium">Matrícula</th>
                <th className="p-3 font-medium">Admissão</th>
                <th className="p-3 font-medium">Situação</th>
              </tr>
            </thead>
            <tbody>
              {linhas.map((c) => (
                <tr key={c.origem_id} className="border-t">
                  <td className="p-3">
                    <div className="font-medium">{c.nome}</div>
                    <div className="text-xs text-muted-foreground">{c.email ?? '—'}</div>
                  </td>
                  <td className="p-3">
                    {c.cargo}
                    {c.cargo_cbo && <div className="text-xs text-muted-foreground">CBO {c.cargo_cbo}</div>}
                  </td>
                  <td className="p-3">{c.departamento ?? '—'}</td>
                  <td className="p-3">{c.matricula ?? '—'}</td>
                  <td className="p-3">
                    {c.data_admissao ? new Date(c.data_admissao).toLocaleDateString('pt-BR') : '—'}
                  </td>
                  <td className="p-3">
                    <Badge variant={varianteStatus(c.status)}>
                      {ROTULO_STATUS[c.status] ?? c.status}
                    </Badge>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
    </NeonPageLayout>
  );
}
