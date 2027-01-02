import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import type { AlertSoundConfig } from '@/hooks/useCriticalAlertNotifications';
import { AlertSoundSettings } from '../AlertSoundSettings';
import { SoundProfileManager } from '../SoundProfileManager';

const config: AlertSoundConfig = {
  warningFrequency: 660, warningPattern: 'triple', warningVolume: 0.35,
  criticalFrequency: 440, criticalPattern: 'double', criticalVolume: 0.9,
};

describe('sons do supervisor', () => {
  beforeEach(() => {
    localStorage.clear();
    // O jsdom nao tem ResizeObserver, usado pelo controle de volume.
    vi.stubGlobal('ResizeObserver', class { observe() {} unobserve() {} disconnect() {} });
  });

  it('cria, aplica e exclui um perfil proprio, que fica guardado', () => {
    const aplicar = vi.fn();
    const { unmount } = render(<SoundProfileManager currentConfig={config} onApplyProfile={aplicar} />);
    fireEvent.click(screen.getByLabelText('Escolher o perfil de som'));
    fireEvent.change(screen.getByLabelText('Nome do novo perfil'), { target: { value: 'Noturno' } });
    fireEvent.click(screen.getByLabelText('Criar perfil'));
    expect(screen.getByRole('button', { name: 'Noturno' })).toHaveAttribute('aria-pressed', 'true');
    unmount();

    render(<SoundProfileManager currentConfig={{ ...config, warningVolume: 0 }} onApplyProfile={aplicar} />);
    fireEvent.click(screen.getByLabelText('Escolher o perfil de som'));
    fireEvent.click(screen.getByRole('button', { name: 'Noturno' }));
    expect(aplicar).toHaveBeenCalledWith(config);
    fireEvent.click(screen.getByLabelText('Excluir o perfil Noturno'));
    // E527: o perfil so sai depois de confirmar.
    expect(localStorage.getItem('supervisor-sound-profiles')).not.toBe('[]');
    fireEvent.click(screen.getByRole('button', { name: 'Excluir' }));
    expect(screen.queryByRole('button', { name: 'Noturno' })).toBeNull();
    expect(localStorage.getItem('supervisor-sound-profiles')).toBe('[]');
  });

  it('perfil guardado incompleto nao derruba a tela', () => {
    localStorage.setItem('supervisor-sound-profiles', '[null,{"id":"x","name":"Quebrado"}]');
    render(<SoundProfileManager currentConfig={config} onApplyProfile={vi.fn()} />);
    fireEvent.click(screen.getByLabelText('Escolher o perfil de som'));
    expect(screen.getByRole('button', { name: 'Normal' })).toBeInTheDocument();
    expect(screen.queryByText('Quebrado')).toBeNull();
  });

  it('mostra tom e toque de cada gravidade e toca o teste', () => {
    const ouvir = vi.fn();
    render(<AlertSoundSettings config={config} onConfigChange={vi.fn()} onTestSound={ouvir} />);
    fireEvent.click(screen.getByLabelText('Configurar o som dos alertas'));
    expect(screen.getAllByLabelText('Tom').map((e) => e.textContent)).toEqual(['Médio', 'Grave']);
    expect(screen.getAllByLabelText('Toque').map((e) => e.textContent)).toEqual(['Triplo', 'Duplo']);
    fireEvent.click(screen.getByRole('button', { name: 'Ouvir alerta crítico' }));
    expect(ouvir).toHaveBeenCalledWith('critical');
  });
});
