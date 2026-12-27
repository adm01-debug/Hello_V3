// `Deno.serve`, e nao o `serve` do std: o teste de acesso pega o handler por `capturarHandler`.
import { handler } from "./handler.ts";

Deno.serve(handler);
