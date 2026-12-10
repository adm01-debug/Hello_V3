import { describe, expect, it } from 'vitest';
import { montarSnippet } from '../embed';

describe('snippet do widget', () => {
  it('aponta o iframe para a página pública do próprio sistema', () => {
    const snippet = montarSnippet('https://hello-v3.vercel.app');
    expect(snippet).toContain('src="https://hello-v3.vercel.app/chat-widget"');
    expect(snippet).not.toContain('undefined');
  });
});