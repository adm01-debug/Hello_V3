// Prova em producao: a resposta da funcao de configuracao do ramal NAO pode trazer a senha do tronco.
// Roda em .github/workflows/prova-ramal.yml, com a conta de teste, pelo mesmo caminho da tela.
//
// O registro do GitHub e publico. Por isso este script so escreve frases fixas daqui de dentro:
// nunca a sessao, o corpo da resposta nem a mensagem de um erro.
import { appendFileSync } from 'node:fs';
import { pathToFileURL } from 'node:url';

/** Campos que podem carregar a senha do tronco. Qualquer um deles no corpo e falha. */
const CAMPOS_DE_SENHA = ['password', 'senha', 'sip_password', 'secret', 'token'];
const PRAZO_MS = 15_000;

/** Percorre o corpo inteiro (inclusive aninhado) atras de um valor de senha. */
export function achouSenha(valor, caminho = '') {
  if (valor === null || typeof valor !== 'object') return null;
  for (const [chave, filho] of Object.entries(valor)) {
    const aqui = caminho ? `${caminho}.${chave}` : chave;
    if (CAMPOS_DE_SENHA.includes(chave.toLowerCase()) && typeof filho === 'string' && filho.length > 0) return aqui;
    const fundo = achouSenha(filho, aqui);
    if (fundo) return fundo;
  }
  return null;
}

export async function provarRamal(env, buscar = fetch) {
  const recusa = (frase) => ({ seguro: false, frase: `não provado: ${frase}` });
  const faltam = ['SUPABASE_URL', 'CHAVE_PUBLICA', 'EMAIL', 'SENHA', 'ORIGEM'].filter((n) => !env[n]);
  if (faltam.length) return recusa(`falta configurar ${faltam.join(', ')}`);

  const base = env.SUPABASE_URL.replace(/\/+$/, '');
  const pedir = (url, opcoes) => buscar(url, { ...opcoes, signal: AbortSignal.timeout(PRAZO_MS) });

  const loginUrl = `${base}/functions/v1/login-attempt`;
  const login = await pedir(loginUrl, {
    method: 'POST',
    headers: { apikey: env.CHAVE_PUBLICA, origin: env.ORIGEM, authorization: `Bearer ${env.CHAVE_PUBLICA}`, 'content-type': 'application/json' },
    body: JSON.stringify({ action: 'login', email: env.EMAIL.trim().toLowerCase(), password: env.SENHA }),
  });
  const corpoLogin = (await login.json().catch(() => null)) ?? {};
  const sessao = corpoLogin.access_token ? corpoLogin : (corpoLogin.session ?? {});
  if (!login.ok || !sessao.access_token) return recusa(`o login da conta de teste falhou (resposta ${login.status})`);

  const cabecalhos = { apikey: env.CHAVE_PUBLICA, origin: env.ORIGEM, authorization: `Bearer ${sessao.access_token}`, 'content-type': 'application/json' };
  try {
    const ramal = await pedir(`${base}/functions/v1/sip-config`, { method: 'POST', headers: cabecalhos, body: JSON.stringify({ action: 'check' }) });
    const corpo = (await ramal.json().catch(() => null)) ?? {};

    // So esta sessao (scope=local): as outras da conta de teste continuam.
    await pedir(`${base}/auth/v1/logout?scope=local`, { method: 'POST', headers: cabecalhos }).catch(() => null);

    if (!ramal.ok) return recusa(`a função respondeu ${ramal.status}`);
    const onde = achouSenha(corpo);
    if (onde) return { seguro: false, frase: `a resposta ainda traz a senha do tronco (campo ${onde})` };
    return { seguro: true, frase: 'a resposta não traz a senha do tronco' };
  } catch {
    await pedir(`${base}/auth/v1/logout?scope=local`, { method: 'POST', headers: cabecalhos }).catch(() => null);
    return recusa('sem resposta em 15 segundos, ou resposta ilegível');
  }
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { seguro, frase } = await provarRamal(process.env);
  console.log(frase);
  if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, `Prova do ramal: **${frase}**\n`);
  process.exitCode = seguro ? 0 : 1;
}