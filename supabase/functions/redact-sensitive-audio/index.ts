// `Deno.serve` no lugar do `serve` do std: o teste de acesso que a main trouxe
// (`__tests__/acesso.test.ts:6`) pega o handler por `capturarHandler`, que so enxerga
// o que foi registrado via `Deno.serve` — com o `serve` do std ele subia porta de
// verdade e o teste falhava com "nenhum handler registrado".
import { handler } from "./handler.ts";

Deno.serve(handler);
