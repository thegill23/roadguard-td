import { describe, expect, it } from 'vitest'
import { starScale, towerDps } from '../src/game/catalog'
import { GameSim } from '../src/game/sim'
import { selectTarget } from '../src/game/targeting'
import { chapterById } from '../src/game/chapters'
import { PRESET_LOADOUTS } from '../src/game/catalog'

describe('tower targeting, merging, and star scaling', () => {
  it('scales damage, range, and fire rate from 1★ to 4★', () => {
    expect(starScale(1).damage).toBe(1)
    expect(starScale(4).damage).toBeGreaterThan(starScale(2).damage)
    expect(starScale(4).range).toBeGreaterThan(starScale(1).range)
    expect(towerDps('valkyrie', 4)).toBeGreaterThan(towerDps('valkyrie', 1))
  })

  it('honors targeting modes', () => {
    const enemies = [
      { id: 1, x: 10, y: 0, hp: 20, maxHp: 20, air: false, progress: 0.9, alive: true },
      { id: 2, x: 2, y: 0, hp: 80, maxHp: 80, air: false, progress: 0.2, alive: true },
      { id: 3, x: 6, y: 0, hp: 30, maxHp: 30, air: true, progress: 0.4, alive: true },
    ]
    const tower = { x: 0, y: 0, range: 20, hitsGround: true, hitsAir: true, airPriority: false }
    expect(selectTarget(tower, enemies, 'first')?.id).toBe(1)
    expect(selectTarget(tower, enemies, 'strongest')?.id).toBe(2)
    expect(selectTarget(tower, enemies, 'closest')?.id).toBe(2)
    expect(selectTarget(tower, enemies, 'air')?.id).toBe(3)
  })

  it('merges a matching tower up to 4 stars', () => {
    const preset = PRESET_LOADOUTS.balanced!
    const sim = new GameSim({
      mode: 'campaign',
      chapter: chapterById(1),
      seed: 7,
      loadout: { towers: [...preset.towers], skills: [...preset.skills], hero: preset.hero },
    })
    sim.layout(32)
    const pad = sim.board.pads[0]!
    const tower = sim.addTower('valkyrie', pad.c, pad.r)
    sim.mergeTower('valkyrie')
    expect(tower.star).toBe(2)
    sim.mergeTower('valkyrie')
    sim.mergeTower('valkyrie')
    expect(tower.star).toBe(4)
    sim.mergeTower('valkyrie')
    expect(tower.star).toBe(4)
  })
})
