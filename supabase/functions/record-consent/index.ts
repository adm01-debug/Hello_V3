// Transporte do record-consent: o corpo vive em `handler.ts`, que e importavel em teste
// (o `serve()` no topo do modulo nao pode ser importado sem subir uma porta).
import { serve } from "https://deno.land/std@0.168.0/http/server.ts";
import { handler } from "./handler.ts";

serve(handler);
