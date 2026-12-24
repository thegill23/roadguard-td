import { describe, expect, it } from 'vitest'
import { chicagoDateKey, dailyChallenge, dailySeed, msUntilNextChicagoMidnight } from '../src/game/daily'

describe('America/Chicago daily seed', () => {
  it('formats the Chicago calendar date, not UTC', () => {
    const lateUtc = new Date('2026-12-25T04:30:00.000Z')
    expect(chicagoDateKey(lateUtc)).toBe('2026-12-24')
    const afterMidnightChicago = new Date('2026-12-25T06:30:00.000Z')
    expect(chicagoDateKey(afterMidnightChicago)).toBe('2026-12-25')
  })

  it('is deterministic for a given Chicago date and changes the next day', () => {
    const a = dailyChallenge('2026-12-24')
    const b = dailyChallenge('2026-12-24')
    const c = dailyChallenge('2026-12-25')
    expect(a).toEqual(b)
    expect(dailySeed('2026-12-24')).toBe(a.seed)
    expect(c.seed).not.toBe(a.seed)
    expect(a.modifiers.length).toBeGreaterThanOrEqual(2)
    expect(a.modifiers.length).toBeLessThanOrEqual(3)
    expect(a.buff.kind).toBe('buff')
  })

  it('counts down toward the next Chicago midnight', () => {
    const now = new Date('2026-12-24T18:00:00.000Z')
    const ms = msUntilNextChicagoMidnight(now)
    expect(ms).toBeGreaterThan(0)
    expect(ms).toBeLessThanOrEqual(26 * 60 * 60 * 1000)
    const later = new Date(now.getTime() + ms + 1000)
    expect(chicagoDateKey(later)).not.toBe(chicagoDateKey(now))
  })
})
