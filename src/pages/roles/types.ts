import { Crown, Shield, User, Eye } from 'lucide-react';

export interface UserRoleRow {
  id: string;
  user_id: string;
  role: string;
  is_active: boolean;
  granted_at: string | null;
  expires_at: string | null;
  granted_by?: string | null;
  user_email?: string;
  user_name?: string | null;
  [key: string]: unknown;
}

export const ROLE_LABELS: Record<string, { label: string; icon: React.ComponentType<{ className?: string }>; color: string }> = {
  admin: { label: 'Administrador', icon: Crown, color: 'bg-destructive' },
  supervisor: { label: 'Supervisor', icon: Shield, color: 'bg-info' },
  agent: { label: 'Agente', icon: User, color: 'bg-success' },
  // Legado: o banco nao distingue `viewer` de `agent` em policy nenhuma (etapa 091,
  // ver docs/agentes/banco.md). O rotulo existe so para exibir uma linha antiga;
  // nao e oferecido na atribuicao — ver ROLES_ATRIBUIVEIS.
  viewer: { label: 'Visualizador (legado)', icon: Eye, color: 'bg-muted-foreground' },
};

/** Papeis que a interface pode atribuir. `viewer` fica de fora de proposito. */
export const ROLES_ATRIBUIVEIS = ['admin', 'supervisor', 'agent'] as const;

export type PapelAtribuivel = (typeof ROLES_ATRIBUIVEIS)[number];
