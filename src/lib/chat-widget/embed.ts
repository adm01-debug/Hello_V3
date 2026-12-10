/**
 * Código que o cliente cola no site para incorporar o widget.
 *
 * É um iframe apontando para a página pública `/chat-widget` em vez de um script
 * embutido: o chat roda na origem do próprio sistema, então não depende de CORS
 * do site do cliente nem expõe nada além da conversa.
 */
export function montarSnippet(origem: string): string {
  return `<iframe
  src="${origem}/chat-widget"
  title="Chat com o atendimento"
  style="width:100%;max-width:420px;height:600px;border:0;border-radius:12px"
  allow="clipboard-write"
></iframe>`;
}