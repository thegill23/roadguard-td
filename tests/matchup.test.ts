import { describe, expect, it } from 'vitest'
import { classMultiplier } from '../src/game/matchup'

describe('class matchup math', () => {
  it('gives +20% when the attacker class is strong', () => {
    expect(classMultiplier('vanguard', 'swift')).toBe(1.2)
    expect(classMultiplier('swift', 'elemental')).toBe(1.2)
    expect(classMultiplier('elemental', 'vanguard')).toBe(1.2)
  })

  it('gives -20% when the attacker class is weak', () => {
    expect(classMultiplier('swift', 'vanguard')).toBe(0.8)
    expect(classMultiplier('elemental', 'swift')).toBe(0.8)
    expect(classMultiplier('vanguard', 'elemental')).toBe(0.8)
  })

  it('is neutral for the same class or support', () => {
    expect(classMultiplier('vanguard', 'vanguard')).toBe(1)
    expect(classMultiplier('support', 'swift')).toBe(1)
    expect(classMultiplier('elemental', 'support')).toBe(1)
  })
})
