import { Link, useLocation } from 'react-router-dom';
import { Button } from '@/components/ui/button';
import { ShieldX, Home, ArrowLeft, LogIn } from 'lucide-react';
import { usePageTitle } from '@/hooks/usePageTitle';
import { useAuthContext } from '@/contexts/AuthContext';
import { rotuloPapel, rotuloPapeis, rotuloRota } from '@/lib/labels';

interface OrigemBloqueio {
  fromPath?: string;
  requiredRoles?: string[];
}

export default function Unauthorized() {
  usePageTitle('Acesso negado');
  const location = useLocation();
  const { profile, isAuthenticated } = useAuthContext();
  const origem = (location.state ?? {}) as OrigemBloqueio;

  const tela = rotuloRota(origem.fromPath);
  const papelNecessario = origem.requiredRoles?.length
    ? rotuloPapeis(origem.requiredRoles)
    : null;

  return (
    <div className="flex min-h-screen items-center justify-center bg-background px-4">
      <div className="w-full max-w-lg space-y-6">
        <div className="flex justify-center">
          <div className="flex h-20 w-20 items-center justify-center rounded-full bg-destructive/10">
            <ShieldX className="h-10 w-10 text-destructive" aria-hidden="true" />
          </div>
        </div>

        <div className="space-y-2 text-center">
          <h1 className="text-3xl font-bold tracking-tight">Acesso negado</h1>
          <p className="text-muted-foreground">
            Você tentou abrir <strong className="text-foreground">{tela}</strong> e o
            seu perfil não tem permissão para essa tela.
          </p>
        </div>

        {/* O que falta e o que se tem — sem listar as outras telas do sistema. */}
        <div className="rounded-lg border bg-muted/40 p-4 text-sm">
          <dl className="space-y-2">
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Tela solicitada</dt>
              <dd className="text-right font-medium">{tela}</dd>
            </div>
            {papelNecessario && (
              <div className="flex justify-between gap-4">
                <dt className="text-muted-foreground">Perfil necessário</dt>
                <dd className="text-right font-medium">{papelNecessario}</dd>
              </div>
            )}
            <div className="flex justify-between gap-4">
              <dt className="text-muted-foreground">Seu perfil</dt>
              <dd className="text-right font-medium">
                {isAuthenticated ? rotuloPapel(profile?.role) : 'não identificado'}
              </dd>
            </div>
          </dl>
        </div>

        <p className="text-center text-sm text-muted-foreground">
          Se essa tela faz parte do seu trabalho, peça a um administrador para
          incluir o perfil <strong>{papelNecessario ?? 'necessário'}</strong> na sua
          conta. Enquanto isso, você continua com acesso a tudo o que já usava.
        </p>

        <div className="flex flex-col justify-center gap-2 sm:flex-row">
          {!isAuthenticated ? (
            <Button asChild>
              <Link to="/login">
                <LogIn className="mr-2 h-4 w-4" aria-hidden="true" />
                Entrar
              </Link>
            </Button>
          ) : (
            <Button asChild>
              <Link to="/discador">
                <Home className="mr-2 h-4 w-4" aria-hidden="true" />
                Ir para o painel inicial
              </Link>
            </Button>
          )}
          <Button variant="outline" asChild>
            <Link to="/" onClick={() => window.history.length > 1 && window.history.back()}>
              <ArrowLeft className="mr-2 h-4 w-4" aria-hidden="true" />
              Voltar para a tela anterior
            </Link>
          </Button>
        </div>
      </div>
    </div>
  );
}