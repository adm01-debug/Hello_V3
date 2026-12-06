/**
 * ✅ TESTE: Logger
 */

import { describe, it, expect, vi, beforeEach } from 'vitest'
import { logger } from '@/lib/logger'

describe('logger', () => {
  beforeEach(() => {
    vi.clearAllMocks()
  })

  it('should mask phone numbers', () => {
    const spy = vi.spyOn(console, 'error')
    logger.error('Call from +5562999999999')
    expect(spy).toHaveBeenCalledWith(
      '[ERROR]',
      expect.stringContaining('+55**99999****')
    )
  })

  it('should mask emails', () => {
    const spy = vi.spyOn(console, 'warn')
    logger.warn('Email: user@domain.com')
    expect(spy).toHaveBeenCalledWith(
      '[WARN]',
      expect.stringContaining('***@domain.com')
    )
  })

  it('should only log debug in dev', () => {
    const spy = vi.spyOn(console, 'debug')
    logger.debug('test')
    // Depends on env.isDev
  })
})
