import { hashString, Rng } from './rng'
import type { DailyChallenge, DailyModifier } from './types'

export const DAILY_BUFFS: DailyModifier[] = [
  { id: 'turbo-fire', name: 'Turbo Fire', kind: 'buff', blurb: 'All towers fire 20% faster.' },
  { id: 'critical-overload', name: 'Critical Overload', kind: 'buff', blurb: 'Crit chance and crit damage rise for every tower.' },
  { id: 'fortress-plating', name: 'Fortress Plating', kind: 'buff', blurb: 'The Fortress starts with a thicker shield.' },
]

export const DAILY_MODIFIERS: DailyModifier[] = [
  { id: 'heavy-air', name: 'Heavy Air Wing', kind: 'modifier', blurb: 'More flying enemies enter every wave.' },
  { id: 'armored-bosses', name: 'Armored Bosses', kind: 'modifier', blurb: 'Bosses gain extra armor and a larger health pool.' },
  { id: 'sprinter-surge', name: 'Sprinter Surge', kind: 'modifier', blurb: 'Fast ground units arrive in bigger packs.' },
  { id: 'double-land', name: 'Double Land Picks', kind: 'modifier', blurb: 'Each level-up lets you confirm two road or land tiles.' },
  { id: 'shield-line', name: 'Shield Line', kind: 'modifier', blurb: 'Shield bots appear earlier and more often.' },
  { id: 'split-season', name: 'Split Season', kind: 'modifier', blurb: 'Splitters show up in greater numbers.' },
]

export function chicagoDateKey(date: Date = new Date()): string {
  return new Intl.DateTimeFormat('en-CA', {
    timeZone: 'America/Chicago',
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
  }).format(date)
}

export function dailySeed(dateKey: string): number {
  return hashString(`roadguard-daily:${dateKey}`)
}

export function dailyChallenge(dateKey: string = chicagoDateKey()): DailyChallenge {
  const seed = dailySeed(dateKey)
  const rng = new Rng(seed)
  const buff = rng.pick(DAILY_BUFFS)
  const pool = rng.shuffle(DAILY_MODIFIERS)
  const count = 2 + rng.int(2)
  return {
    dateKey,
    seed,
    chapterId: 1 + rng.int(6),
    buff,
    modifiers: pool.slice(0, count),
  }
}

export function msUntilNextChicagoMidnight(now: Date = new Date()): number {
  const today = chicagoDateKey(now)
  let lo = now.getTime()
  let hi = lo + 26 * 60 * 60 * 1000
  while (hi - lo > 200) {
    const mid = Math.floor((lo + hi) / 2)
    if (chicagoDateKey(new Date(mid)) === today) lo = mid
    else hi = mid
  }
  return Math.max(0, hi - now.getTime())
}

export function formatCountdown(ms: number): string {
  const total = Math.max(0, Math.floor(ms / 1000))
  const h = Math.floor(total / 3600)
  const m = Math.floor((total % 3600) / 60)
  const s = total % 60
  return `${String(h).padStart(2, '0')}:${String(m).padStart(2, '0')}:${String(s).padStart(2, '0')}`
}
