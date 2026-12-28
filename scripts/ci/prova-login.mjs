// Prova de login em producao: entra UMA vez com a conta de teste, pelo mesmo caminho da tela, confere que a sessao vale
// e a encerra. Usada por .github/workflows/prova-login.yml.
//
// O registro do GitHub e publico. Por isso este script so escreve frases fixas daqui de dentro: nunca o e-mail, a senha,
// a sessao, a resposta da funcao ou a mensagem de um erro.
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Codigos que a funcao pode devolver, e o que cada um quer dizer. Codigo fora da lista nao e escrito. */
const RECUSAS = {
  INVALID_CREDENTIALS: 'a função respondeu "senha incorreta": confira os segredos da conta de teste antes de suspeitar da função',
  ACCOUNT_LOCKED: 'a conta de teste está bloqueada por tentativas erradas',
  RATE_LIMITED: 'houve tentativas demais deste endereço',
  AUTH_UNAVAILABLE: 'o serviço de login está fora do ar',
};
/** Cabecalhos que o supabase-js manda do navegador. */
const CABECALHOS = ['authorization', 'apikey', 'content-type', 'x-client-info'];
/** Igual ao da tela: login que demora mais do que isso tambem falha para a pessoa. */
const PRAZO_MS = 15_000;

/** Devolve { entrou, frase }. Faz uma tentativa so: repetir com senha errada bloquearia a conta de teste. */
export async function provarLogin(env, buscar = fetch) {
  const nao = (frase) => ({ entrou: false, frase: `não entrou: ${frase}` });
  const faltam = ['SUPABASE_URL', 'CHAVE_PUBLICA', 'EMAIL', 'SENHA', 'FUNCAO', 'ORIGEM'].filter((n) => !env[n]);
  if (faltam.length) return nao(`falta configurar ${faltam.join(', ')}`);

  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const funcao = `${base}/functions/v1/${env.FUNCAO}`;
  const comum = { apikey: env.CHAVE_PUBLICA, origin: env.ORIGEM };
  const pedir = (url, opcoes) => buscar(url, { ...opcoes, signal: AbortSignal.timeout(PRAZO_MS) });
  const aceitaOrigem = (r) => ['*', env.ORIGEM].includes(r.headers.get('access-control-allow-origin'));

  let passo = 'a permissão para o navegador chamar a função';
  try {
    const previa = await pedir(funcao, {
      method: 'OPTIONS',
      headers: { origin: env.ORIGEM, 'access-control-request-method': 'POST', 'access-control-request-headers': CABECALHOS.join(',') },
    });
    const aceitos = (previa.headers.get('access-control-allow-headers') ?? '').toLowerCase().split(',').map((c) => c.trim());
    if (!previa.ok || !aceitaOrigem(previa) || CABECALHOS.some((c) => !aceitos.includes(c))) {
      return nao('o navegador não teria permissão para chamar a função a partir do endereço do sistema');
    }

    passo = 'o login';
    const login = await pedir(funcao, {
      method: 'POST',
      headers: { ...comum, authorization: `Bearer ${env.CHAVE_PUBLICA}`, 'content-type': 'application/json' },
      body: JSON.stringify({ ...JSON.parse(env.CORPO_FIXO || '{}'), email: env.EMAIL.trim().toLowerCase(), password: env.SENHA }),
    });
    const corpo = (await login.json().catch(() => null)) ?? {};
    if (!login.ok) {
      const recusa = Object.hasOwn(RECUSAS, corpo.code) ? RECUSAS[corpo.code] : 'a função recusou por outro motivo';
      return nao(`${recusa} (resposta ${login.status})`);
    }
    if (!aceitaOrigem(login)) return nao('o navegador não conseguiria ler a resposta da função');
    const sessao = corpo.access_token ? corpo : (corpo.session ?? {});
    if (!sessao.access_token || !sessao.refresh_token) return nao('a função aceitou a senha, mas não devolveu a sessão');

    passo = 'a conferência da sessão';
    const comSessao = { ...comum, authorization: `Bearer ${sessao.access_token}` };
    const pessoa = await pedir(`${base}/auth/v1/user`, { headers: comSessao });
    const valeu = pessoa.ok && Boolean((await pessoa.json().catch(() => null))?.id);

    // So esta sessao (scope=local): as outras da conta de teste continuam.
    const saida = await pedir(`${base}/auth/v1/logout?scope=local`, { method: 'POST', headers: comSessao }).catch(() => null);
    if (!valeu) return nao(`a função devolveu uma sessão que o sistema não aceita (resposta ${pessoa.status})`);
    return { entrou: true, frase: saida?.ok ? 'entrou' : 'entrou (mas a sessão da prova não foi encerrada)' };
  } catch {
    return nao(`sem resposta em 15 segundos, ou resposta ilegível, durante ${passo}`);
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { entrou, frase } = await provarLogin(process.env);
  console.log(frase);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Prova de login: **${frase}**\n`);
  process.exitCode = entrou ? 0 : 1;
}
