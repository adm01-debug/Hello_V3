import { render, screen, fireEvent } from '@testing-library/react';
import { useState } from 'react';
import { describe, it, expect } from 'vitest';
import { ContactAlertsList } from '@/components/alerts/ContactAlertsList';

describe('debug2', () => {
  it('dialogo abre', async () => {
    const W = () => {
      const [aberto, setAberto] = useState(false);
      return (
        <div>
          <button onClick={() => setAberto(true)}>Abrir</button>
          <ContactAlertsList
            alerts={{
              filteredContactAlerts: [{ id: 'ca-1', severity: 'critical', title: 'Sinal de compra', message: 'x', is_read: false, is_actioned: false, alert_type: 'buying_signal', created_at: '2026-12-01T10:00:00.000Z' }],
              selectedContactAlerts: new Set<string>(),
              isLoading: false,
              toggleContactAlertSelection: () => {},
              selectAllContactAlerts: () => {},
              batchMarkContactAlertsAsRead: () => {},
              batchMarkContactAlertsAsActioned: () => {},
              batchDeleteContactAlerts: () => {},
              markContactAlertAsRead: () => {},
              markContactAlertAsActioned: () => {},
              deleteContactAlert: () => {},
            } as never}
            dialogoAberto={aberto}
            aoFecharDialogo={() => setAberto(false)}
          />
        </div>
      );
    };
    render(<W />);
    fireEvent.click(screen.getByText('Abrir'));
    await new Promise((r) => setTimeout(r, 100));
    console.log('BOTOES', screen.getAllByRole('button').map((b) => b.textContent));
    expect(true).toBe(true);
  });
});
