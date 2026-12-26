import { z } from 'https://deno.land/x/zod@v3.22.4/mod.ts';

// ATENCAO, lido no index.ts inteiro em 25/12/2026: esta edge NAO le nenhum campo
// do corpo. Ela decide tudo pelos secrets (MS_TENANT_ID, MS_CLIENT_ID,
// MS_CLIENT_SECRET) e pelo JWT da sessao; o unico chamador do repo manda `{}`
// (src/pages/ExternalRecordingsImport.tsx:31).
//
// Logo nao existe campo obrigatorio para declarar aqui, e inventar um
// (`team_id`, `meeting_id`, ...) criaria contrato fantasma: o handler ignoraria.
// O contrato honesto e so a FORMA do corpo — objeto JSON, opcional. Chave extra
// segue ignorada (schema nao-estrito, igual aos outros schemas do repo), porque
// recusa-la passaria a quebrar chamador que hoje funciona.
export const TeamsFetchRecordingsBodySchema = z.object({});

export type TeamsFetchRecordingsBody = z.infer<typeof TeamsFetchRecordingsBodySchema>;
