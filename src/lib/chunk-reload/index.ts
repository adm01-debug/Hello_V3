/**
 * Falha de carregamento de chunk: acontece quando um deploy novo troca os
 * arquivos com hash e o chunk que o usuário tinha em memória deixa de existir.
 * Renderizar de novo não resolve — só baixar o HTML novo resolve.
 */
export function ehFalhaDeChunk(error: Error | null | undefined): boolean {
  if (!error) return false;
  const msg = error.message ?? '';
  return (
    error.name === 'ChunkLoadError' ||
    /Loading chunk \d+ failed/i.test(msg) ||
    /Loading CSS chunk/i.test(msg) ||
    /Failed to fetch dynamically imported module/i.test(msg) ||
    /Importing a module script failed/i.test(msg) ||
    /error loading dynamically imported module/i.test(msg)
  );
}

const CHAVE_RECARGA = 'chunk-reload-em';

/**
 * Recarrega uma única vez por minuto. Se o chunk continuar falhando depois da
 * recarga, um recarregamento automático em loop esconderia o erro real.
 */
export function tentarRecarregarPorChunk(): boolean {
  try {
    const ultima = Number(sessionStorage.getItem(CHAVE_RECARGA) ?? 0);
    if (Date.now() - ultima < 60_000) return false;
    sessionStorage.setItem(CHAVE_RECARGA, String(Date.now()));
  } catch {
    // sessionStorage indisponível (modo restrito): recarrega mesmo assim
  }
  window.location.reload();
  return true;
}
