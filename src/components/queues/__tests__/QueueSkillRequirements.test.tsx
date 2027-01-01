import { describe, it, expect, vi } from 'vitest';
import { render, screen, fireEvent } from '@testing-library/react';
import { QueueSkillRequirements } from '../QueueSkillRequirements';

const skills = [
  { id: 's1', name: 'Ingles', category: 'idioma' },
  { id: 's2', name: 'Retencao', category: 'comercial' },
];

const requirement = {
  id: 'r1',
  queue_name: 'Suporte',
  skill_id: 's1',
  min_proficiency: 4,
  weight: 2,
};

describe('QueueSkillRequirements', () => {
  it('mostra o nome da habilidade e o vazio quando nao ha requisito', () => {
    render(
      <QueueSkillRequirements
        queueName="Suporte"
        requirements={[]}
        skillOptions={skills}
        canManage
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText(/Nenhuma habilidade exigida ainda/)).toBeInTheDocument();
    expect(screen.getByText(/Habilidades exigidas por/i)).toBeInTheDocument();
  });

  it('lista requisito com proficiencia e peso e remove pelo botao', () => {
    const onRemove = vi.fn();
    render(
      <QueueSkillRequirements
        queueName="Suporte"
        requirements={[requirement]}
        skillOptions={skills}
        canManage
        onAdd={vi.fn()}
        onRemove={onRemove}
      />,
    );
    expect(screen.getByText('Ingles')).toBeInTheDocument();
    expect(screen.getByText(/proficiencia minima 4\/5/)).toBeInTheDocument();
    fireEvent.click(screen.getByLabelText('Remover requisito de Ingles'));
    expect(onRemove).not.toHaveBeenCalled();
    expect(screen.getByRole('alertdialog')).toBeInTheDocument();
    fireEvent.click(screen.getByRole('button', { name: 'Cancelar' }));
    expect(onRemove).not.toHaveBeenCalled();
    fireEvent.click(screen.getByLabelText('Remover requisito de Ingles'));
    fireEvent.click(screen.getByRole('button', { name: 'Remover' }));
    expect(onRemove).toHaveBeenCalledWith('r1');
  });

  it('nao deixa adicionar sem escolher habilidade', () => {
    const onAdd = vi.fn();
    render(
      <QueueSkillRequirements
        queueName="Suporte"
        requirements={[]}
        skillOptions={skills}
        canManage
        onAdd={onAdd}
        onRemove={vi.fn()}
      />,
    );
    const add = screen.getByRole('button', { name: /Adicionar/i });
    expect(add).toBeDisabled();
    expect(onAdd).not.toHaveBeenCalled();
  });

  it('avisa quando o catalogo esta vazio', () => {
    render(
      <QueueSkillRequirements
        queueName="Suporte"
        requirements={[]}
        skillOptions={[]}
        canManage
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText(/catalogo de habilidades esta vazio/i)).toBeInTheDocument();
  });

  it('mostra erro de leitura', () => {
    render(
      <QueueSkillRequirements
        queueName="Suporte"
        requirements={[]}
        skillOptions={skills}
        canManage
        error
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText(/Nao foi possivel carregar os requisitos/i)).toBeInTheDocument();
  });

  it('usuario sem permissao nao ve o formulario de adicao', () => {
    render(
      <QueueSkillRequirements
        queueName="Suporte"
        requirements={[requirement]}
        skillOptions={skills}
        canManage={false}
        onAdd={vi.fn()}
        onRemove={vi.fn()}
      />,
    );
    expect(screen.getByText('Ingles')).toBeInTheDocument();
    expect(screen.queryByRole('button', { name: /Adicionar/i })).not.toBeInTheDocument();
  });
});