/**
 * ✅ TESTE: Schemas Zod
 */

import { describe, it, expect } from 'vitest'
import { CallSessionCreateSchema, safeParse } from '@/lib/schemas/call.schema'

describe('CallSessionCreateSchema', () => {
  it('should validate valid call session', () => {
    const valid = {
      caller_name: 'João Silva',
      caller_phone: '+5562999999999',
      agent_name: 'Maria Santos',
    }

    const result = safeParse(CallSessionCreateSchema, valid)
    expect(result.success).toBe(true)
  })

  it('should reject invalid phone', () => {
    const invalid = {
      caller_name: 'João Silva',
      caller_phone: '123',
      agent_name: 'Maria Santos',
    }

    const result = safeParse(CallSessionCreateSchema, invalid)
    expect(result.success).toBe(false)
  })

  it('should reject short name', () => {
    const invalid = {
      caller_name: 'J',
      caller_phone: '+5562999999999',
    }

    const result = safeParse(CallSessionCreateSchema, invalid)
    expect(result.success).toBe(false)
  })
})
