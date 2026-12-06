/**
 * ✅ TESTE: Utils Helpers
 */

import { describe, it, expect } from 'vitest'
import { formatPhoneNumber, formatDuration, truncate } from '@/lib/utils-helpers'

describe('formatPhoneNumber', () => {
  it('should format Brazilian phone', () => {
    expect(formatPhoneNumber('62999999999')).toBe('(62) 99999-9999')
  })

  it('should return original if invalid', () => {
    expect(formatPhoneNumber('123')).toBe('123')
  })
})

describe('formatDuration', () => {
  it('should format seconds', () => {
    expect(formatDuration(45)).toBe('45s')
  })

  it('should format minutes', () => {
    expect(formatDuration(125)).toBe('2m 5s')
  })

  it('should format hours', () => {
    expect(formatDuration(3665)).toBe('1h 1m 5s')
  })
})

describe('truncate', () => {
  it('should truncate long string', () => {
    expect(truncate('Hello World Test', 10)).toBe('Hello Worl...')
  })

  it('should not truncate short string', () => {
    expect(truncate('Hello', 10)).toBe('Hello')
  })
})
