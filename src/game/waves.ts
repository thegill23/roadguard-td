import { ENEMIES } from './catalog'
import { Rng } from './rng'
import type { ChapterDef, DailyChallenge, EnemyKind, GameMode, WaveDef, WaveSpawn } from './types'

export interface WavePlanInput {
  mode: GameMode
  chapter: ChapterDef
  seed: number
  waveCount: number
  daily?: DailyChallenge
  endlessFrom?: number
}

function hasMod(daily: DailyChallenge | undefined, id: string): boolean {
  return Boolean(daily?.modifiers.some((mod) => mod.id === id))
}

function pickClassKind(rng: Rng, air: boolean, chapter: ChapterDef): EnemyKind {
  const roll = rng.next() * 100
  const { vanguard, swift } = chapter.classMix
  if (air) return roll < 55 ? 'drone' : 'interceptor'
  if (roll < vanguard) return rng.chance(0.35) ? 'bruiser' : 'grunt'
  if (roll < vanguard + swift) return 'sprinter'
  return rng.chance(0.5) ? 'shieldbot' : 'splitter'
}

export function generateWaves(input: WavePlanInput): WaveDef[] {
  const rng = new Rng(input.seed ^ (input.chapter.id * 9973))
  const waves: WaveDef[] = []
  const start = input.endlessFrom ?? 1
  const count = input.waveCount
  const airBias = hasMod(input.daily, 'heavy-air') ? 18 : 0
  const sprinterBias = hasMod(input.daily, 'sprinter-surge') ? 3 : 0
  const shieldBias = hasMod(input.daily, 'shield-line')
  const splitBias = hasMod(input.daily, 'split-season')

  for (let n = 0; n < count; n += 1) {
    const index = start + n
    const last = n === count - 1 && input.mode !== 'endless'
    const mid = input.mode !== 'brawl' && n === Math.floor(count / 2) - 1
    const bossWave = input.mode === 'brawl' ? n >= 6 || last : mid || last
    const spawns: WaveSpawn[] = []
    const portalCount = input.chapter.map.portals.length
    const pack = 4 + Math.floor(index * 0.7) + (input.mode === 'brawl' ? 2 : 0)
    const airChance = Math.min(0.75, input.chapter.airPct / 100 + airBias / 100)

    if (bossWave) {
      spawns.push({
        kind: last || input.mode === 'brawl' && n >= 8 ? 'finalboss' : 'midboss',
        count: 1,
        interval: 0.4,
        delay: 0.6,
        portal: rng.int(portalCount),
      })
    }

    const groups = 2 + (index > 6 ? 1 : 0)
    for (let g = 0; g < groups; g += 1) {
      const air = rng.chance(airChance)
      let kind = pickClassKind(rng, air, input.chapter)
      if (sprinterBias && !air && rng.chance(0.45)) kind = 'sprinter'
      if (shieldBias && !air && rng.chance(0.35)) kind = 'shieldbot'
      if (splitBias && !air && rng.chance(0.35)) kind = 'splitter'
      spawns.push({
        kind,
        count: pack + g + (kind === 'sprinter' ? sprinterBias : 0),
        interval: kind === 'sprinter' ? 0.28 : 0.42,
        delay: 0.4 + g * 1.6,
        portal: (g + index) % portalCount,
      })
    }

    waves.push({ index, spawns, boss: bossWave })
  }
  return waves
}

export function scaledEnemyHp(kind: EnemyKind, chapterId: number, wave: number, armoredBosses: boolean): number {
  const base = ENEMIES[kind].hp
  const chapterScale = 1 + (chapterId - 1) * 0.16
  const waveScale = 1 + (wave - 1) * 0.08
  const bossBump = (kind === 'midboss' || kind === 'finalboss') && armoredBosses ? 1.35 : 1
  return Math.round(base * chapterScale * waveScale * bossBump)
}

export function wavePreview(waves: WaveDef[]): { ground: number; air: number; bosses: number } {
  let ground = 0
  let air = 0
  let bosses = 0
  for (const wave of waves) {
    for (const spawn of wave.spawns) {
      if (ENEMIES[spawn.kind].air) air += spawn.count
      else ground += spawn.count
      if (spawn.kind === 'midboss' || spawn.kind === 'finalboss') bosses += spawn.count
    }
  }
  return { ground, air, bosses }
}
