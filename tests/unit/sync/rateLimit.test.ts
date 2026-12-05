import { describe, expect, it } from 'vitest'
import { createRateLimiter } from '../../../server/utils/rateLimit'

describe('rate limiter', () => {
  it('allows up to the limit and then refuses', () => {
    const t = 0
    const limiter = createRateLimiter(3, 1000, () => t)
    expect([1, 2, 3, 4].map(() => limiter.allow('a'))).toEqual([true, true, true, false])
  })

  it('counts each key on its own', () => {
    const limiter = createRateLimiter(1, 1000, () => 0)
    expect(limiter.allow('a')).toBe(true)
    expect(limiter.allow('b')).toBe(true)
    expect(limiter.allow('a')).toBe(false)
  })

  it('allows again once the window has passed', () => {
    let t = 0
    const limiter = createRateLimiter(1, 1000, () => t)
    expect(limiter.allow('a')).toBe(true)
    t = 500
    expect(limiter.allow('a')).toBe(false)
    t = 1001
    expect(limiter.allow('a')).toBe(true)
  })
})
