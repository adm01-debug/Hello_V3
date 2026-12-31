import { z } from "https://deno.land/x/zod@v3.22.4/mod.ts";
import { buildCorsHeaders } from "./cors.ts";
import { createClient } from "https://esm.sh/@supabase/supabase-js@2";
import { trackMetric } from "./observability.ts";
import { chaveServico } from "./chaves.ts";
import {
  type ContractFieldError,
  fieldErrorsFromZod,
  INVALID_JSON_CODE,
  INVALID_JSON_MESSAGE,
  VALIDATION_ERROR_CODE,
  VALIDATION_ERROR_MESSAGE,
} from "./contract.ts";

// Um unico modulo de validacao para as edge functions. Os helpers declarativos
// (string/optional/oneOf/validate) nasceram em _shared/validator.ts; ficam aqui
// para nao existirem duas geracoes do mesmo utilitario. Os 34 consumidores
// antigos continuam importando o mesmo contrato { ok, data } | { ok, errors }.
export {
  string,
  uuid,
  number,
  boolean,
  optional,
  array,
  oneOf,
  validate,
} from "./validate-schema.ts";

// O formato de campo vem de `contract.ts`: `{ field, message, error }`. So `error`
// (como era aqui) faz `src/lib/edgeError.ts:78` descartar o campo, e a tela mostra
// "Confira os campos destacados" sem destacar nenhum.
export type ValidationError = ContractFieldError;

export type StandardErrorResponse = {
  code: string;
  message: string;
  fields?: ValidationError[];
};

export const createErrorResponse = (
  message: string,
  code = "INTERNAL_ERROR",
  fields?: ValidationError[],
  status = 400,
  corsHeaders: Record<string, string> = {}
) => {
  const body: StandardErrorResponse = { code, message };
  if (fields) body.fields = fields;

  return new Response(JSON.stringify(body), {
    status,
    headers: { ...corsHeaders, "Content-Type": "application/json" },
  });
};

const logValidationError = async (
  req: Request,
  endpoint: string,
  fields: ValidationError[],
  userId?: string
) => {
  try {
    const supabaseUrl = Deno.env.get('SUPABASE_URL')!;
    const supabaseServiceKey = chaveServico();
    const supabase = createClient(supabaseUrl, supabaseServiceKey);

    const forwarded = req.headers.get('x-forwarded-for');
    const ip = forwarded ? forwarded.split(',')[0].trim() : '0.0.0.0';

    await supabase.from('audit_logs').insert({
      action: 'VALIDATION_ERROR',
      resource_type: 'api_endpoint',
      resource_id: endpoint,
      user_id: userId,
      ip_address: ip,
      details: {
        fields,
        url: req.url,
        method: req.method,
        userAgent: req.headers.get('user-agent')
      }
    });
  } catch (err) {
    console.error('[validator] Audit log failed:', err);
  }
};

export const validateBody = async <T>(
  req: Request,
  schema: z.ZodSchema<T>,
  corsHeaders: Record<string, string> = {},
  options: { endpoint?: string; userId?: string; audit?: boolean; rawBody?: string } = {}
): Promise<{ data?: T; errorResponse?: Response }> => {
  try {
    // rawBody permite validar HMAC sobre o corpo cru: req.json() ja consumiu o stream.
    const body = options.rawBody === undefined ? await req.json() : JSON.parse(options.rawBody);
    const result = schema.safeParse(body);

    if (!result.success) {
      // Uma implementacao so do mapeamento issue->campo: `fieldErrorsFromZod` ja
      // garante o fallback "_body" e que `fields` nunca saia vazio.
      const fields = fieldErrorsFromZod(result.error);

      if (options.audit && options.endpoint) {
        // Run audit logging in background
        logValidationError(req, options.endpoint, fields, options.userId).catch(console.error);
        trackMetric('validation_error_422', 1, { endpoint: options.endpoint }).catch(console.error);
      }

      return {
        errorResponse: createErrorResponse(
          VALIDATION_ERROR_MESSAGE,
          VALIDATION_ERROR_CODE,
          fields,
          422,
          corsHeaders
        ),
      };
    }

    return { data: result.data };
  } catch (err) {
    return {
      errorResponse: createErrorResponse(
        INVALID_JSON_MESSAGE,
        INVALID_JSON_CODE,
        undefined,
        400,
        corsHeaders
      ),
    };
  }
};
