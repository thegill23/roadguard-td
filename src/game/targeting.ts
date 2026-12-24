import type { TargetingMode } from './types'

export interface Targetable {
  id: number
  x: number
  y: number
  hp: number
  maxHp: number
  air: boolean
  progress: number
  alive: boolean
}

export function canHit(hitsGround: boolean, hitsAir: boolean, air: boolean): boolean {
  return air ? hitsAir : hitsGround
}

export function selectTarget(
  tower: { x: number; y: number; range: number; hitsGround: boolean; hitsAir: boolean; airPriority: boolean },
  enemies: Targetable[],
  mode: TargetingMode,
): Targetable | null {
  const inRange = enemies.filter((enemy) => {
    if (!enemy.alive) return false
    if (!canHit(tower.hitsGround, tower.hitsAir, enemy.air)) return false
    const dx = enemy.x - tower.x
    const dy = enemy.y - tower.y
    return dx * dx + dy * dy <= tower.range * tower.range
  })
  if (inRange.length === 0) return null

  const preferAir = mode === 'air' || tower.airPriority
  const pool = preferAir && inRange.some((enemy) => enemy.air) ? inRange.filter((enemy) => enemy.air) : inRange

  const sorted = pool.slice().sort((a, b) => {
    if (mode === 'strongest') return b.hp - a.hp || b.maxHp - a.maxHp
    if (mode === 'closest') {
      const da = (a.x - tower.x) ** 2 + (a.y - tower.y) ** 2
      const db = (b.x - tower.x) ** 2 + (b.y - tower.y) ** 2
      return da - db
    }
    return b.progress - a.progress
  })
  return sorted[0] ?? null
}
