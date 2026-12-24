import { describe, expect, it } from 'vitest'
import { chapterById } from '../src/game/chapters'
import { dailyChallenge } from '../src/game/daily'
import { generateWaves, scaledEnemyHp, wavePreview } from '../src/game/waves'

describe('enemy wave generation', () => {
  it('builds the requested number of campaign waves with a final boss', () => {
    const chapter = chapterById(1)
    const waves = generateWaves({ mode: 'campaign', chapter, seed: 99, waveCount: chapter.waves })
    expect(waves).toHaveLength(10)
    expect(waves[waves.length - 1]?.boss).toBe(true)
    expect(waves[waves.length - 1]?.spawns.some((spawn) => spawn.kind === 'finalboss')).toBe(true)
    const preview = wavePreview(waves)
    expect(preview.ground + preview.air).toBeGreaterThan(20)
  })

  it('is deterministic for the same seed and changes with the seed', () => {
    const chapter = chapterById(3)
    const a = generateWaves({ mode: 'campaign', chapter, seed: 1234, waveCount: 13 })
    const b = generateWaves({ mode: 'campaign', chapter, seed: 1234, waveCount: 13 })
    const c = generateWaves({ mode: 'campaign', chapter, seed: 9999, waveCount: 13 })
    expect(a).toEqual(b)
    expect(a).not.toEqual(c)
  })

  it('builds a 10-wave boss brawl and scales armored daily bosses', () => {
    const chapter = chapterById(6)
    const waves = generateWaves({ mode: 'brawl', chapter, seed: 5, waveCount: 10 })
    expect(waves).toHaveLength(10)
    expect(waves.filter((wave) => wave.boss).length).toBeGreaterThan(2)
    const daily = dailyChallenge('2026-12-24')
    const plain = scaledEnemyHp('finalboss', 2, 8, false)
    const armored = scaledEnemyHp('finalboss', 2, 8, true)
    expect(armored).toBeGreaterThan(plain)
    expect(daily.seed).toBeGreaterThan(0)
  })
})
