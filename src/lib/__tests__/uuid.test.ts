import { describe, it, expect } from 'vitest';
import { cleanUuid, UUID_RE } from '../uuid';

describe('cleanUuid', () => {
  it('aceita UUID e normaliza para minusculo', () => {
    expect(cleanUuid('3F0E1C1A-9D2B-4B7E-8F6A-1C2D3E4F5A6B')).toBe('3f0e1c1a-9d2b-4b7e-8f6a-1c2d3e4f5a6b');
    expect(cleanUuid('  3f0e1c1a-9d2b-4b7e-8f6a-1c2d3e4f5a6b  ')).toBe('3f0e1c1a-9d2b-4b7e-8f6a-1c2d3e4f5a6b');
  });

  it('rejeita ids sinteticos do softphone', () => {
    expect(cleanUuid('sip-1765490000000')).toBeNull();
    expect(cleanUuid('sip-in-1765490000000')).toBeNull();
  });

  it('rejeita vazio, nulo e tipos errados', () => {
    expect(cleanUuid('')).toBeNull();
    expect(cleanUuid(null)).toBeNull();
    expect(cleanUuid(undefined)).toBeNull();
    expect(cleanUuid(42)).toBeNull();
    expect(cleanUuid({})).toBeNull();
  });

  it('UUID_RE nao aceita uuid truncado', () => {
    expect(UUID_RE.test('3f0e1c1a-9d2b-4b7e-8f6a')).toBe(false);
  });
});
