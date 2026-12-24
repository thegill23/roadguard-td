import type { CombatClass } from './types'

const BEATS: Record<Exclude<CombatClass, 'support'>, Exclude<CombatClass, 'support'>> = {
  vanguard: 'swift',
  swift: 'elemental',
  elemental: 'vanguard',
}

export function classMultiplier(attacker: CombatClass, defender: CombatClass): number {
  if (attacker === 'support' || defender === 'support') return 1
  if (attacker === defender) return 1
  if (BEATS[attacker] === defender) return 1.2
  if (BEATS[defender] === attacker) return 0.8
  return 1
}

export function matchupLabel(attacker: CombatClass, defender: CombatClass): string {
  const mult = classMultiplier(attacker, defender)
  if (mult > 1) return 'Strong +20%'
  if (mult < 1) return 'Weak -20%'
  return 'Neutral'
}

export const CLASS_META: Record<CombatClass, { name: string; color: string; icon: string }> = {
  vanguard: { name: 'Vanguard', color: '#f5b942', icon: '🛡️' },
  swift: { name: 'Swift', color: '#3ee0d0', icon: '⚡' },
  elemental: { name: 'Elemental', color: '#d56bff', icon: '🔮' },
  support: { name: 'Support', color: '#9ad0ff', icon: '📡' },
}
