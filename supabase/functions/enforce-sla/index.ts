// Transporte da enforce-sla: o corpo vive em `handler.ts`, que e importavel em teste
// (o `serve()` no topo do modulo nao pode ser importado sem subir uma porta).
import { handler } from "./handler.ts";

export { pickPolicy, STATUS_AVALIADOS } from "./handler.ts";

Deno.serve(handler);
