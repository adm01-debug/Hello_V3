import { ReactNode } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { useAuthContext } from '@/contexts/AuthContext';
import { useSessionExpiry } from '@/contexts/SessionExpiryContext';
import { Loader2 } from 'lucide-react';

type UserRole = 'admin' | 'supervisor' | 'agent' | 'viewer';

interface ProtectedRouteProps {
  children: ReactNode;
  requiredRoles?: UserRole[];
}

export function ProtectedRoute({ children, requiredRoles }: ProtectedRouteProps) {
  const { isAuthenticated, loading, hasRole } = useAuthContext();
  const { expired } = useSessionExpiry();
  const location = useLocation();

  if (loading) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-background">
        <div className="flex flex-col items-center gap-4">
          <Loader2 className="h-8 w-8 animate-spin text-primary-text" />
          <p className="text-muted-foreground">Carregando...</p>
        </div>
      </div>
    );
  }

  // Sessão expirada: a tela (e o rascunho do usuário) fica montada enquanto o
  // diálogo pede a senha. Redirecionar aqui é o que fazia o usuário perder o
  // que tinha digitado.
  if (!isAuthenticated && !expired) {
    return <Navigate to="/login" state={{ from: location }} replace />;
  }

  if (requiredRoles && requiredRoles.length > 0 && !hasRole(requiredRoles)) {
    // Etapa 279: a tela de "sem permissão" precisa dizer o que fazer. Ela recebe
    // qual tela foi tentada e qual papel abriria a porta — nunca a lista toda.
    return (
      <Navigate
        to="/unauthorized"
        state={{ fromPath: location.pathname, requiredRoles }}
        replace
      />
    );
  }

  return <>{children}</>;
}
