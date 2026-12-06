/**
 * ✅ SCHEMAS DE VALIDAÇÃO - CALL SESSION
 * Garante que dados inválidos nunca entrem no banco
 */

import { z } from 'zod'

// ✅ Schema para criação de sessão
export const CallSessionCreateSchema = z.object({
  caller_name: z.string()
    .min(2, 'Nome deve ter no mínimo 2 caracteres')
    .max(100, 'Nome muito longo'),
  
  caller_phone: z.string()
    .regex(/^\+?[1-9]\d{1,14}$/, 'Telefone inválido (use formato E.164)'),
  
  agent_name: z.string()
    .min(2)
    .max(100)
    .optional(),
  
  status: z.enum(['active', 'completed', 'missed', 'abandoned'])
    .default('active'),
})

// ✅ Schema para transcrição
export const TranscriptionCreateSchema = z.object({
  call_session_id: z.string().uuid(),
  speaker: z.enum(['agent', 'customer']),
  text: z.string().min(1).max(5000),
  start_time: z.number().nonnegative().optional(),
  end_time: z.number().nonnegative().optional(),
})

// ✅ Schema para análise
export const AnalysisCreateSchema = z.object({
  call_session_id: z.string().uuid(),
  sentiment: z.enum(['positive', 'neutral', 'negative']).optional(),
  urgency: z.enum(['low', 'medium', 'high', 'critical']).optional(),
  emotion: z.enum(['happy', 'frustrated', 'angry', 'neutral', 'confused']).optional(),
  suggestion: z.string().max(500).optional(),
  risk_alert: z.string().max(500).optional(),
  message_analyzed: z.string().max(1000).optional(),
  speaker_role: z.enum(['agent', 'customer']).optional(),
})

// ✅ Types inferidos dos schemas
export type CallSessionCreate = z.infer<typeof CallSessionCreateSchema>
export type TranscriptionCreate = z.infer<typeof TranscriptionCreateSchema>
export type AnalysisCreate = z.infer<typeof AnalysisCreateSchema>

// ✅ Helper para parsing seguro
export function safeParse<T>(schema: z.ZodSchema<T>, data: unknown): 
  { success: true; data: T } | { success: false; error: z.ZodError } {
  const result = schema.safeParse(data)
  if (result.success) {
    return { success: true, data: result.data }
  }
  return { success: false, error: result.error }
}
