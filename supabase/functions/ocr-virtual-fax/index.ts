// `Deno.serve` no lugar do `serve` do std: o harness de teste (`capturarHandler`) so
// enxerga o handler registrado por `Deno.serve`, e a main passou a usar isso aqui
// (#946). Com o `serve` do std o import subiria porta de verdade.
import { handler } from "./handler.ts";

Deno.serve(handler);
