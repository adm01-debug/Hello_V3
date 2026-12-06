/**
 * ✅ TESTE: useCallSession Hook
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { renderHook, waitFor } from '@testing-library/react'
import { useCallSession } from '@/hooks/useCallSession'
import { supabase } from '@/integrations/supabase/client'

describe('useCallSession', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should start a new call session successfully', async () => {
    // Arrange
    const mockSession = {
      id: '123e4567-e89b-12d3-a456-426614174000',
      caller_name: 'João Silva',
      caller_phone: '+5562999999999',
      agent_name: 'Maria Santos',
      started_at: new Date().toISOString(),
    }

    vi.mocked(supabase.from).mockReturnValue({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ data: mockSession, error: null })),
        })),
      })),
    } as any)

    // Act
    const { result } = renderHook(() => useCallSession())
    
    let session: any
    await waitFor(async () => {
      session = await result.current.startSession(
        'João Silva',
        '+5562999999999',
        'Maria Santos'
      )
    })

    // Assert
    expect(session).toBeDefined()
    expect(session.callerName).toBe('João Silva')
    expect(session.id).toBe(mockSession.id)
  })

  it('should handle session creation failure gracefully', async () => {
    // Arrange
    vi.mocked(supabase.from).mockReturnValue({
      insert: vi.fn(() => ({
        select: vi.fn(() => ({
          single: vi.fn(() => Promise.resolve({ 
            data: null, 
            error: new Error('Database error') 
          })),
        })),
      })),
    } as any)

    // Act
    const { result } = renderHook(() => useCallSession())
    
    let session: any
    await waitFor(async () => {
      session = await result.current.startSession(
        'João Silva',
        '+5562999999999'
      )
    })

    // Assert
    expect(session).toBeNull()
  })

  it('should batch transcripts before saving', async () => {
    // TODO: Implementar teste de batching
    expect(true).toBe(true)
  })
})
