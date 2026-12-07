import { describe, it, expect, beforeEach } from 'vitest';
import { act, renderHook } from '@testing-library/react';
import { useOnboardingProgress } from '../useOnboardingProgress';

const KEY = 'onboarding:concluidos';

describe('useOnboardingProgress', () => {
  beforeEach(() => { window.localStorage.clear(); });

  it('comeca vazio sem progresso salvo', () => {
    const { result } = renderHook(() => useOnboardingProgress('u1'));
    expect(result.current.completed.size).toBe(0);
  });

  it('marca e desmarca o passo gravando no localStorage', () => {
    const { result } = renderHook(() => useOnboardingProgress('u1'));
    act(() => result.current.toggle('trunk'));
    expect([...result.current.completed]).toEqual(['trunk']);
    expect(JSON.parse(window.localStorage.getItem(`${KEY}:u1`) ?? '[]')).toEqual(['trunk']);

    act(() => result.current.toggle('trunk'));
    expect(result.current.completed.size).toBe(0);
    expect(JSON.parse(window.localStorage.getItem(`${KEY}:u1`) ?? 'null')).toEqual([]);
  });

  it('rele o progresso salvo ao montar de novo', () => {
    window.localStorage.setItem(`${KEY}:u1`, JSON.stringify(['trunk', 'ramais']));
    const { result } = renderHook(() => useOnboardingProgress('u1'));
    expect([...result.current.completed].sort()).toEqual(['ramais', 'trunk']);
  });

  it('separa o progresso por usuario', () => {
    window.localStorage.setItem(`${KEY}:u1`, JSON.stringify(['trunk']));
    const outro = renderHook(() => useOnboardingProgress('u2'));
    expect(outro.result.current.completed.size).toBe(0);
  });

  it('ignora conteudo corrompido em vez de quebrar a tela', () => {
    window.localStorage.setItem(`${KEY}:u1`, 'nao-e-json');
    const { result } = renderHook(() => useOnboardingProgress('u1'));
    expect(result.current.completed.size).toBe(0);
  });

  it('reiniciar apaga o progresso', () => {
    const { result } = renderHook(() => useOnboardingProgress('u1'));
    act(() => result.current.toggle('trunk'));
    act(() => result.current.reset());
    expect(result.current.completed.size).toBe(0);
    expect(JSON.parse(window.localStorage.getItem(`${KEY}:u1`) ?? 'null')).toEqual([]);
  });
});
