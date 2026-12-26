import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";

// Contrato de corpo de analyze-contact-profile.
//
// A regra saiu do validador declarativo que estava embutido no handler
// (antes desta etapa, `index.ts:35`): `validate(body, { contactId: uuid() })`.
// `contactId` e o unico campo do corpo que o handler le (hoje `handler.ts`,
// trecho do `const contactId`) e e obrigatorio de fato: sem ele a edge nao sabe
// qual contato buscar.
//
// O regex e o do `uuid()` legado (`../_shared/validate-schema.ts:20-22`) e NAO o
// `z.string().uuid()`: o do Zod exige versao 1-5 e variante 8/9/a/b, entao trocar
// recusaria com 422 id que hoje a edge aceita (UUID v7, ids de teste como
// `11111111-1111-1111-1111-111111111111`).
//
// NAO e estrito: `validate` (`../_shared/validate-schema.ts:78-103`) ignorava
// chave extra, e virar estrito recusaria payload que hoje responde 200.
const UUID_LEGADO = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

export const AnalyzeContactProfileBodySchema = z.object({
  contactId: z
    .string({ required_error: "Expected string", invalid_type_error: "Expected string" })
    .regex(UUID_LEGADO, "Invalid format"),
});

export type AnalyzeContactProfileBody = z.infer<typeof AnalyzeContactProfileBodySchema>;
