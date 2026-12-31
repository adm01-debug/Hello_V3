import { supabase } from '@/integrations/supabase/client';

/**
 * Cabecalho de autorizacao de edge function com o token do usuario logado.
 * A chave publicavel do projeto e publica: mandala como `Authorization` fazia a
 * funcao rodar sem usuario (o `auth.uid()` nao existia) e qualquer um podia
 * chama-la. Sem sessao nao ha chamada.
 */
export async function cabecalhoDoUsuario(): Promise<Record<string, string>> {
  const { data: { session } } = await supabase.auth.getSession();
  if (!session?.access_token) throw new Error('Sessao expirada: entre de novo para usar este recurso.');
  return { Authorization: `Bearer ${session.access_token}` };
}
