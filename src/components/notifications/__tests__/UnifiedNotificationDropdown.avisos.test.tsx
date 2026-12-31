import { describe, it, expect, vi, beforeEach } from 'vitest';
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router-dom';

const espera = vi.hoisted(() => ({
  isEnabled: true, browserNotificationsGranted: false, recentAlerts: [], unreadCount: 0,
  toggleNotifications: vi.fn(), requestBrowserNotifications: vi.fn(), markAllAsRead: vi.fn(),
}));
vi.mock('@/hooks/useRealtimeHoldAlerts', () => ({ useRealtimeHoldAlerts: () => espera }));
vi.mock('@/hooks/useAlerts', () => ({
  useAlertasDoPainel: () => ({ callAlerts: [], contactAlerts: [], callUnreadCount: 0, contactUnreadCount: 0, fetchAllAlerts: vi.fn() }),
}));
vi.mock('@/hooks/useNotifications', () => ({ useNotifications: () => ({ notifications: [], unreadCount: 0 }) }));

import { UnifiedNotificationDropdown } from '../UnifiedNotificationDropdown';

function abrirSistema() {
  render(<MemoryRouter><UnifiedNotificationDropdown /></MemoryRouter>);
  fireEvent.click(screen.getByRole('button', { name: /^Notificações/ }));
  fireEvent.mouseDown(screen.getByRole('tab', { name: /sistema/i }), { button: 0 });
}

describe('sino: controles de aviso', () => {
  beforeEach(() => { vi.clearAllMocks(); espera.browserNotificationsGranted = false; });

  it('liga e desliga os alertas de espera', () => {
    abrirSistema();
    fireEvent.click(screen.getByRole('switch', { name: 'Alertas de tempo em espera' }));
    expect(espera.toggleNotifications).toHaveBeenCalledTimes(1);
  });

  it('pede a permissao do navegador', () => {
    abrirSistema();
    fireEvent.click(screen.getByRole('button', { name: 'Ativar notificações do navegador' }));
    expect(espera.requestBrowserNotifications).toHaveBeenCalledTimes(1);
  });

  it('some com o botao quando a permissao ja existe', () => {
    espera.browserNotificationsGranted = true;
    abrirSistema();
    expect(screen.getByRole('switch', { name: 'Alertas de tempo em espera' })).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: 'Ativar notificações do navegador' })).toBeNull();
  });
});
