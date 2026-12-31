import { createClient } from 'https://esm.sh/@supabase/supabase-js@2.57.4';
import { buildCorsHeaders } from '../_shared/cors.ts';
import { invalidJsonResponse, parseContract } from '../_shared/contract.ts';
import { ComputeBestTimeBodySchema } from './schema.ts';
import { getCorrelationId, internalErrorResponse } from '../_shared/errors.ts';
import { fusoDaOperacao } from '../_shared/fuso-operacao.ts';
import { patternFromRows, type PatternRow } from '../_shared/call-patterns.ts';
import { chaveServico } from "../_shared/chaves.ts";

// Histórico considerado por contato, igual ao `.limit(500)` que existia por contato.
const SESSIONS_PER_CONTACT = 500;
// Fuso da operação para hora e dia (etapas 116/248). A coluna `timezone` guarda o usado.
const OPERATION_TIME_ZONE = fusoDaOperacao();

Deno.serve(async (req) => {
  const cors = buildCorsHeaders(req);
  if (req.method === 'OPTIONS') return new Response(null, { headers: cors });

  try {
    const authHeader = req.headers.get('Authorization');
    if (!authHeader) return json({ error: 'Missing auth' }, 401, cors);

    const supabase = createClient(
      Deno.env.get('SUPABASE_URL')!,
      chaveServico()!,
      { global: { headers: { Authorization: authHeader } } }
    );

    const { data: { user } } = await supabase.auth.getUser();
    if (!user) return json({ error: 'Unauthorized' }, 401, cors);

    // Corpo VAZIO segue sendo chamada valida (recalcula todos os contatos): era o
    // que o `.catch(() => ({}))` daqui garantia, e `invoke` sem `body` nao manda
    // nada. So o corpo que CHEGA e nao e JSON passa a cair no 400 INVALID_JSON do
    // contrato unico, em vez de ser lido como `{}` em silencio.
    const corpoCru = (await req.text()).trim();
    let body: unknown = {};
    if (corpoCru !== '') {
      try {
        body = JSON.parse(corpoCru);
      } catch {
        return invalidJsonResponse(cors);
      }
    }

    const result = parseContract(ComputeBestTimeBodySchema, body, cors);
    if (!result.ok) return result.response;

    const targetContactId = result.data.contact_id;

    // Buscar contatos a processar
    let contactQuery = supabase.from('contacts').select('id, phone');
    if (targetContactId) contactQuery = contactQuery.eq('id', targetContactId);
    else contactQuery = contactQuery.limit(200);

    const { data: contacts, error: contactsError } = await contactQuery;
    if (contactsError) return json({ error: contactsError.message }, 500, cors);

    const contactList = contacts ?? [];
    if (contactList.length === 0) return json({ success: true, processed: 0, results: [] }, 200, cors);

    // Uma consulta agrupada para todos os contatos (antes: uma por contato, até 200).
    const { data: rows, error: rowsError } = await supabase.rpc('call_patterns_by_contact', {
      p_contact_ids: contactList.map((c) => c.id),
      p_per_contact: SESSIONS_PER_CONTACT,
      p_timezone: OPERATION_TIME_ZONE,
    });
    if (rowsError) return json({ error: rowsError.message }, 500, cors);

    const byContact = new Map<string, PatternRow[]>();
    for (const row of (rows ?? []) as PatternRow[]) {
      if (!row.contact_id) continue;
      const list = byContact.get(row.contact_id) ?? [];
      list.push(row);
      byContact.set(row.contact_id, list);
    }

    const computedAt = new Date().toISOString();
    const patterns = contactList
      .map((contact) =>
        patternFromRows(contact.id, byContact.get(contact.id) ?? [], OPERATION_TIME_ZONE, computedAt)
      )
      .filter((pattern): pattern is NonNullable<typeof pattern> => pattern !== null);

    if (patterns.length === 0) return json({ success: true, processed: 0, results: [] }, 200, cors);

    const { error: upsertErr } = await supabase
      .from('contact_engagement_patterns')
      .upsert(patterns, { onConflict: 'contact_id' });

    if (upsertErr) return json({ error: upsertErr.message }, 500, cors);

    const results = patterns.map((p) => ({
      contact_id: p.contact_id,
      best_hour: p.best_hour,
      answer_rate: p.answer_rate,
    }));

    return json({ success: true, processed: patterns.length, results }, 200, cors);
  } catch (err) {
    return internalErrorResponse(err, getCorrelationId(req), cors, { fn: 'compute-best-time' });
  }
});

function json(payload: unknown, status: number, cors: Record<string, string>) {
  return new Response(JSON.stringify(payload), { status, headers: { ...cors, 'Content-Type': 'application/json' } });
}