// Edge `eventos-despachante`: entrega a outbox aos destinos, assinada.
// Chamada pelo cron (pg_cron + pg_net) a cada minuto com `x-cron-secret`.
// O dono do segredo do cron é o Vault (`promo_eventos_cron_secret`), como nos demais
// crons do Hello (_shared/cron-db-token.ts): a edge pergunta a public.token_cron_valido()
// se o valor recebido vale, então não há par Vault + env var para ficar fora de sincronia.
// PROMO_EVENTOS_CRON_SECRET, se existir, continua aceito.
// Segredos de destino: um por destino (nome em evento_destinos.segredo_env).
// O segredo do destino pode guardar várias chaves com nome ({"ativa":"...","proxima":"..."});
// a usada é a de evento_destinos.nome_chave.
// Deploy com verify_jwt = false (a autenticação é o x-cron-secret).
import { createClient } from 'npm:@supabase/supabase-js@2';
import { criarFilaSupabase, criarHandlerDespachante } from '../_shared/promo-tarefas/eventos.ts';
import { tokenCronValido } from '../_shared/cron-db-token.ts';

/** Nome, no Vault, do segredo que o cron hello-eventos-despachante-1min manda. */
export const SEGREDO_CRON_VAULT = 'promo_eventos_cron_secret';

// Só variáveis com o prefixo do kit podem ser lidas como segredo de destino.
const segredoDe = (nome: string) => (nome.startsWith('PROMO_EVENTOS_') ? Deno.env.get(nome) : undefined);

// Dentro do guarda: assim o módulo pode ser importado em teste sem subir porta
// nem exigir SUPABASE_URL (EX-03).
if (import.meta.main) {
  const supabase = createClient(Deno.env.get('SUPABASE_URL')!, Deno.env.get('SUPABASE_SERVICE_ROLE_KEY')!, {
    auth: { persistSession: false },
  });
  const fila = criarFilaSupabase(supabase);
  const segredoEnv = Deno.env.get('PROMO_EVENTOS_CRON_SECRET');

  Deno.serve(async (req) => {
    const token = req.headers.get('x-cron-secret');
    const valeNoVault = req.method === 'POST' && (await tokenCronValido(supabase, token, SEGREDO_CRON_VAULT));
    if (req.method === 'POST' && !valeNoVault && !segredoEnv) {
      return Response.json({ erro: 'nao_autorizado' }, { status: 401 });
    }
    return criarHandlerDespachante({ segredoCron: valeNoVault ? token! : segredoEnv, fila, segredoDe })(req);
  });
}
