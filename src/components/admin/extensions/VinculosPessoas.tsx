import { useMemo, useState } from 'react';
import { ptBR } from 'date-fns/locale';
import { toast } from 'sonner';
import {
  AlertDialog, AlertDialogAction, AlertDialogCancel, AlertDialogContent, AlertDialogDescription,
  AlertDialogFooter, AlertDialogHeader, AlertDialogTitle,
} from '@/components/ui/alert-dialog';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card';
import { EmptyState } from '@/components/ui/empty-state';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Skeleton } from '@/components/ui/skeleton';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { useColaboradores, useEstadoEspelhoColaboradores } from '@/hooks/useColaboradores';
import {
  mensagemDoErro, PEDE_CONFIRMACAO, pessoaEfetiva, situacaoDoVinculo, useVincularLogin, useVinculosPessoas,
  type LoginVinculo, type SituacaoVinculo,
} from '@/hooks/useVinculosPessoas';
import { safeFormatDistanceToNow } from '@/lib/safe-date';

const NENHUM = 'nenhum';

const SITUACAO: Record<SituacaoVinculo, { rotulo: string; variante: 'subtle-success' | 'subtle-warning' | 'subtle-destructive' }> = {
  completo: { rotulo: 'Completo', variante: 'subtle-success' },
  falta_ramal: { rotulo: 'Falta o ramal', variante: 'subtle-warning' },
  falta_pessoa: { rotulo: 'Falta a pessoa', variante: 'subtle-warning' },
  sem_vinculo: { rotulo: 'Sem vínculo', variante: 'subtle-warning' },
  desligado: { rotulo: 'Desligado no DP', variante: 'subtle-destructive' },
  fora_do_dp: { rotulo: 'Fora do DP', variante: 'subtle-destructive' },
};

type Escolha = { ramalId: string | null; pessoaId: string | null };

/** Liga cada login ao ramal que usa e à pessoa do Departamento Pessoal. */
export function VinculosPessoas() {
  const vinculos = useVinculosPessoas();
  const colaboradores = useColaboradores();
  const { data: espelho } = useEstadoEspelhoColaboradores();
  const vincular = useVincularLogin();

  const [busca, setBusca] = useState('');
  const [soPendentes, setSoPendentes] = useState(false);
  const [escolhas, setEscolhas] = useState<Record<string, Escolha>>({});
  const [confirmar, setConfirmar] = useState<{ login: LoginVinculo; escolha: Escolha; aviso: string } | null>(null);

  const logins = useMemo(() => vinculos.data?.logins ?? [], [vinculos.data]);
  const ramais = useMemo(() => vinculos.data?.ramais ?? [], [vinculos.data]);
  const pessoas = useMemo(() => colaboradores.data ?? [], [colaboradores.data]);

  const linhas = useMemo(() => {
    const termo = busca.trim().toLowerCase();
    return logins
      .map((login) => ({ login, situacao: situacaoDoVinculo(login, ramais, pessoas) }))
      .filter(({ login, situacao }) =>
        (!soPendentes || situacao !== 'completo') &&
        (!termo || login.nome.toLowerCase().includes(termo) || login.email.toLowerCase().includes(termo)));
  }, [logins, ramais, pessoas, busca, soPendentes]);
  const pendentes = logins.filter((l) => situacaoDoVinculo(l, ramais, pessoas) !== 'completo').length;

  if (vinculos.isError || colaboradores.isError) {
    return (
      <EmptyState
        variant="error"
        iconType="error"
        title="Não foi possível carregar as pessoas"
        description="A lista de logins, ramais ou colaboradores não respondeu."
        action={{ label: 'Tentar de novo', onClick: () => { vinculos.refetch(); colaboradores.refetch(); } }}
      />
    );
  }

  const salvo = (login: LoginVinculo): Escolha => ({ ramalId: login.ramalId, pessoaId: pessoaEfetiva(login, ramais) });
  const atual = (login: LoginVinculo): Escolha => escolhas[login.id] ?? salvo(login);
  const mudou = (login: LoginVinculo) => {
    const a = atual(login);
    const s = salvo(login);
    return a.ramalId !== s.ramalId || a.pessoaId !== s.pessoaId;
  };
  const escolher = (login: LoginVinculo, parte: Partial<Escolha>) =>
    setEscolhas((antes) => {
      const nova = { ...atual(login), ...parte };
      // Ramal que já tem pessoa traz a pessoa junto.
      if (parte.ramalId && !nova.pessoaId) nova.pessoaId = ramais.find((r) => r.id === parte.ramalId)?.pessoaId ?? null;
      return { ...antes, [login.id]: nova };
    });

  const salvar = (login: LoginVinculo, escolha: Escolha, confirmado = false) =>
    vincular.mutate({ loginId: login.id, ...escolha, confirmar: confirmado }, {
      onSuccess: () => {
        setEscolhas(({ [login.id]: _feito, ...resto }) => resto);
        toast.success(`Vínculo de ${login.nome} salvo`);
      },
      onError: (e) => {
        const erro = e as { code?: string; message?: string };
        if (erro.code === PEDE_CONFIRMACAO) setConfirmar({ login, escolha, aviso: erro.message ?? '' });
        else toast.error('O vínculo não foi salvo', { description: mensagemDoErro(erro) });
      },
    });

  const donoDoRamal = (id: string, menos: string) => logins.find((l) => l.ramalId === id && l.id !== menos);
  const donoDaPessoa = (id: string, menos: string) => logins.find((l) => l.pessoaId === id && l.id !== menos);

  return (
    <Card className="border-primary/10 shadow-sm bg-card/50 backdrop-blur-sm">
      <CardHeader className="pb-3">
        <CardTitle>Pessoas</CardTitle>
        <CardDescription>
          Liga cada login ao ramal e à pessoa do Departamento Pessoal. É essa ligação que define quem ouve cada gravação.
        </CardDescription>
        {!colaboradores.isLoading && (
          <p className="text-xs text-muted-foreground">
            {pessoas.length} {pessoas.length === 1 ? 'pessoa veio' : 'pessoas vieram'} do Departamento Pessoal
            {espelho?.sincronizado_em && `, ${safeFormatDistanceToNow(espelho.sincronizado_em, { addSuffix: true, locale: ptBR })}`}.
            Quem falta na lista precisa ser cadastrado lá; o Hello não cria pessoa.
          </p>
        )}
        {espelho?.ultimo_erro && (
          <p className="text-xs text-destructive">A última atualização das pessoas falhou. A lista pode estar velha.</p>
        )}
      </CardHeader>
      <CardContent className="space-y-4">
        <div className="flex flex-wrap items-center gap-2">
          <Input
            value={busca}
            onChange={(e) => setBusca(e.target.value)}
            placeholder="Buscar por nome ou e-mail"
            aria-label="Buscar login"
            className="max-w-xs"
          />
          <Button variant={soPendentes ? 'default' : 'outline'} size="sm" aria-pressed={soPendentes} onClick={() => setSoPendentes((v) => !v)}>
            Só pendentes ({pendentes})
          </Button>
        </div>

        {vinculos.isLoading || colaboradores.isLoading ? (
          <div className="space-y-2" aria-label="Carregando pessoas">
            {[0, 1, 2].map((i) => <Skeleton key={i} className="h-12 w-full" />)}
          </div>
        ) : linhas.length === 0 ? (
          <EmptyState
            iconType="users"
            title={logins.length === 0 ? 'Nenhum login' : 'Nenhum login neste filtro'}
            description={logins.length === 0 ? 'Os logins aparecem aqui depois do primeiro acesso.' : 'Mude a busca ou mostre todos.'}
          />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Login</TableHead>
                <TableHead>Ramal</TableHead>
                <TableHead>Pessoa do DP</TableHead>
                <TableHead>Situação</TableHead>
                <TableHead className="w-24" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {linhas.map(({ login, situacao }) => {
                const escolha = atual(login);
                const salvando = vincular.isPending && vincular.variables?.loginId === login.id;
                return (
                  <TableRow key={login.id}>
                    <TableCell>
                      <p className="font-medium">{login.nome}</p>
                      {login.email !== login.nome && <p className="text-xs text-muted-foreground">{login.email}</p>}
                    </TableCell>
                    <TableCell>
                      <Select value={escolha.ramalId ?? NENHUM} disabled={salvando} onValueChange={(v) => escolher(login, { ramalId: v === NENHUM ? null : v })}>
                        <SelectTrigger className="h-9 w-[200px]" aria-label={`Ramal de ${login.nome}`}><SelectValue /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NENHUM}>Sem ramal</SelectItem>
                          {ramais.map((r) => {
                            const dono = donoDoRamal(r.id, login.id);
                            return (
                              <SelectItem key={r.id} value={r.id} disabled={!!dono}>
                                {r.numero} · {r.nome}{dono ? ` (com ${dono.nome})` : ''}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell>
                      <Select value={escolha.pessoaId ?? NENHUM} disabled={salvando} onValueChange={(v) => escolher(login, { pessoaId: v === NENHUM ? null : v })}>
                        <SelectTrigger className="h-9 w-[260px]" aria-label={`Pessoa do DP de ${login.nome}`}><SelectValue placeholder="Fora da lista do DP" /></SelectTrigger>
                        <SelectContent>
                          <SelectItem value={NENHUM}>Sem pessoa</SelectItem>
                          {pessoas.filter((p) => p.status !== 'desligado' || p.origem_id === escolha.pessoaId).map((p) => {
                            const dono = donoDaPessoa(p.origem_id, login.id);
                            return (
                              <SelectItem key={p.origem_id} value={p.origem_id} disabled={!!dono}>
                                {p.nome} · {p.cargo}{dono ? ` (com ${dono.nome})` : ''}
                              </SelectItem>
                            );
                          })}
                        </SelectContent>
                      </Select>
                    </TableCell>
                    <TableCell><Badge variant={SITUACAO[situacao].variante}>{SITUACAO[situacao].rotulo}</Badge></TableCell>
                    <TableCell>
                      <Button size="sm" disabled={!mudou(login) || salvando} aria-label={`Salvar ${login.nome}`} onClick={() => salvar(login, escolha)}>
                        {salvando ? 'Salvando' : 'Salvar'}
                      </Button>
                    </TableCell>
                  </TableRow>
                );
              })}
            </TableBody>
          </Table>
        )}
      </CardContent>

      <AlertDialog open={!!confirmar} onOpenChange={(aberto) => !aberto && setConfirmar(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Este ramal já tem gravações</AlertDialogTitle>
            <AlertDialogDescription>
              Se continuar, {confirmar?.login.nome} passa a ouvir as gravações que já foram feitas neste ramal
              {/\d+/.test(confirmar?.aviso ?? '') && ` (${confirmar?.aviso.match(/\d+/)?.[0]})`}. Se o ramal era de outra
              pessoa, prefira um ramal novo.
            </AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancelar</AlertDialogCancel>
            <AlertDialogAction onClick={() => { if (confirmar) salvar(confirmar.login, confirmar.escolha, true); setConfirmar(null); }}>
              Ligar mesmo assim
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </Card>
  );
}
