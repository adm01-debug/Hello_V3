// Etapa 091 — `viewer` nao e atribuivel: o banco nao distingue esse papel de `agent`
// em policy nenhuma, entao a interface nao pode oferece-lo. Cobre a regra central:
// aparecer na lista de atribuiveis e o que promete a restricao inexistente.
import { describe, expect, it } from 'vitest';
import { render, screen } from '@testing-library/react';
import { ROLES_ATRIBUIVEIS, ROLE_LABELS } from '../types';
import { RoleStatsCards } from '../RoleStatsCards';

describe('etapa 091 — papel viewer', () => {
  it('nao esta na lista de papeis atribuiveis', () => {
    expect(ROLES_ATRIBUIVEIS as readonly string[]).not.toContain('viewer');
    expect(ROLES_ATRIBUIVEIS).toEqual(['admin', 'supervisor', 'agent']);
  });

  it('todo papel atribuivel tem rotulo', () => {
    ROLES_ATRIBUIVEIS.forEach((r) => expect(ROLE_LABELS[r]).toBeDefined());
  });

  it('o rotulo do viewer se declara legado', () => {
    expect(ROLE_LABELS.viewer.label).toMatch(/legado/i);
  });

  it('o card de viewer nao aparece quando ninguem tem o papel', () => {
    render(<RoleStatsCards userRoles={[]} />);
    expect(screen.queryByText(/Visualizador/i)).toBeNull();
  });

  it('o card de viewer aparece para exibir uma linha legada', () => {
    render(
      <RoleStatsCards
        userRoles={[
          {
            id: '1',
            user_id: 'u1',
            role: 'viewer',
            is_active: true,
            granted_at: null,
            expires_at: null,
          },
        ]}
      />,
    );
    expect(screen.getByText(/Visualizador \(legado\)/i)).toBeInTheDocument();
  });
});
