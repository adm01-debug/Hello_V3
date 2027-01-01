import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';
import { render, screen, fireEvent, cleanup } from '@testing-library/react';
import fs from 'fs';
import path from 'path';

const root = path.resolve(__dirname, '../../../..');
const read = (rel: string) => fs.readFileSync(path.join(root, rel), 'utf8');

describe('Exclusao no fluxo real da tela (E527)', () => {
  it('notificacao: abrir exclusao e cancelar nao apaga', async () => {
    const { NotificationList } = await import('@/components/notification-center/NotificationList');
    const onDelete = vi.fn();
    render(
      <NotificationList
        notifications={[
          {
            id: 'n1',
            title: 'Ligacao perdida',
            message: 'Uma ligacao da fila Comercial nao foi atendida',
            category: 'call',
            severity: 'warning',
            is_read: false,
            is_archived: false,
            created_at: new Date().toISOString(),
          } as never,
        ]}
        isLoading={false}
        onMarkRead={vi.fn()}
        onArchive={vi.fn()}
        onDelete={onDelete}
      />,
    );
    fireEvent.click(screen.getByRole('button', { name: 'Excluir a notificação' }));
    expect(await screen.findByText('Excluir a notificação?')).toBeTruthy();
    expect(onDelete).not.toHaveBeenCalled();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onDelete).not.toHaveBeenCalled();

    fireEvent.click(screen.getByRole('button', { name: 'Excluir a notificação' }));
    fireEvent.click(await screen.findByRole('button', { name: 'Excluir' }));
    expect(onDelete).toHaveBeenCalledTimes(1);
    expect(onDelete).toHaveBeenCalledWith('n1');
  });
});

describe('Toda exclusao de tela passa por AlertDialog (E527)', () => {
  const telas: Array<[string, string]> = [
    ['src/components/notification-center/NotificationList.tsx', 'Excluir a notificação?'],
    ['src/components/alerts/ContactAlertsList.tsx', 'Excluir o alerta?'],
    ['src/pages/RoutingRules.tsx', 'Excluir a regra de roteamento?'],
    ['src/pages/GeoBlocking.tsx', 'Remover o país da lista?'],
    ['src/components/dashboard/DashboardGoalsSettings.tsx', 'Excluir esta meta?'],
    ['src/pages/Contacts.tsx', 'Remover o contato?'],
    ['src/components/queues/QueueAudioLibrary.tsx', 'Remover este audio da biblioteca?'],
    ['src/components/callbacks/ScheduledCallbacksList.tsx', 'Excluir este callback?'],
  ];

  it.each(telas)('%s pede confirmacao antes de apagar', (file, titulo) => {
    const source = read(file);
    expect(source).toContain('<AlertDialog');
    expect(source).toContain(titulo);
    expect(source).toContain('<AlertDialogCancel>Cancelar</AlertDialogCancel>');
    expect(source).not.toMatch(/if \(confirm\(/);
  });
});
