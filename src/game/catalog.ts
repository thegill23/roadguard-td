import type { CombatClass, EnemyKind, HeroId, SkillId, TargetingMode, TowerId } from './types'

export interface TowerDef {
  id: TowerId
  name: string
  classId: CombatClass
  role: string
  blurb: string
  damage: number
  fireRate: number
  range: number
  splash: number
  hitsGround: boolean
  hitsAir: boolean
  airPriority: boolean
  color: string
  defaultTarget: TargetingMode
}

export interface SkillDef {
  id: SkillId
  name: string
  blurb: string
  cooldown: number
  radius: number
  color: string
}

export interface HeroDef {
  id: HeroId
  name: string
  classId: CombatClass
  blurb: string
  damage: number
  fireRate: number
  range: number
  color: string
}

export interface EnemyDef {
  kind: EnemyKind
  name: string
  classId: CombatClass
  air: boolean
  hp: number
  speed: number
  armor: number
  shield: number
  leak: number
  xp: number
  radius: number
  color: string
}

export const TOWERS: Record<TowerId, TowerDef> = {
  valkyrie: {
    id: 'valkyrie', name: 'Valkyrie Vulcan', classId: 'swift', role: 'Rapid crit',
    blurb: 'Fast twin guns that crit often. Hits ground and air.',
    damage: 7, fireRate: 5.4, range: 2.45, splash: 0, hitsGround: true, hitsAir: true, airPriority: false,
    color: '#3ee0d0', defaultTarget: 'first',
  },
  prism: {
    id: 'prism', name: 'Prism Laser', classId: 'elemental', role: 'Boss melter',
    blurb: 'A ramping beam that grows hotter the longer it stays on one target.',
    damage: 9, fireRate: 4.2, range: 2.8, splash: 0, hitsGround: true, hitsAir: true, airPriority: false,
    color: '#d56bff', defaultTarget: 'strongest',
  },
  mortar: {
    id: 'mortar', name: 'Siege Mortar', classId: 'vanguard', role: 'Splash artillery',
    blurb: 'Lobs heavy shells that burst across packed ground lanes.',
    damage: 26, fireRate: 0.62, range: 3.15, splash: 1.15, hitsGround: true, hitsAir: false, airPriority: false,
    color: '#f5b942', defaultTarget: 'first',
  },
  arc: {
    id: 'arc', name: 'Arc Coil', classId: 'elemental', role: 'Chain lightning',
    blurb: 'Lightning jumps between nearby foes on the ground or in the air.',
    damage: 13, fireRate: 1.15, range: 2.55, splash: 0, hitsGround: true, hitsAir: true, airPriority: false,
    color: '#b388ff', defaultTarget: 'closest',
  },
  cryo: {
    id: 'cryo', name: 'Cryo Blower', classId: 'elemental', role: 'Slow cone',
    blurb: 'A frost cone that chips health and slows everything it touches.',
    damage: 5, fireRate: 2.1, range: 2.25, splash: 0.9, hitsGround: true, hitsAir: true, airPriority: false,
    color: '#8be9ff', defaultTarget: 'first',
  },
  skyhawk: {
    id: 'skyhawk', name: 'Skyhawk Rail', classId: 'vanguard', role: 'Anti-air rail',
    blurb: 'Long-range rail shots prefer aircraft and fall back to ground targets.',
    damage: 38, fireRate: 0.72, range: 4.3, splash: 0, hitsGround: true, hitsAir: true, airPriority: true,
    color: '#ffd27a', defaultTarget: 'air',
  },
  dronebay: {
    id: 'dronebay', name: 'Pulse Drone Bay', classId: 'swift', role: 'Interceptor drones',
    blurb: 'Launches escort drones that chase ground and air targets.',
    damage: 8, fireRate: 1.4, range: 3.05, splash: 0, hitsGround: true, hitsAir: true, airPriority: false,
    color: '#5dffb1', defaultTarget: 'closest',
  },
  mechguard: {
    id: 'mechguard', name: 'Mech Guard Post', classId: 'vanguard', role: 'Road blockers',
    blurb: 'Deploys armored mechs that stall ground units on the road.',
    damage: 16, fireRate: 0.9, range: 1.7, splash: 0, hitsGround: true, hitsAir: false, airPriority: false,
    color: '#ffb347', defaultTarget: 'closest',
  },
  relay: {
    id: 'relay', name: 'Command Relay', classId: 'support', role: 'Adjacent buffs',
    blurb: 'Tethers nearby towers and raises their damage, fire rate, and range.',
    damage: 0, fireRate: 0, range: 1.85, splash: 0, hitsGround: false, hitsAir: false, airPriority: false,
    color: '#9ad0ff', defaultTarget: 'first',
  },
  inferno: {
    id: 'inferno', name: 'Inferno Cannon', classId: 'elemental', role: 'Burn cone',
    blurb: 'A flame cone that leaves ground enemies burning over time.',
    damage: 11, fireRate: 1.35, range: 2.35, splash: 0.95, hitsGround: true, hitsAir: false, airPriority: false,
    color: '#ff7a59', defaultTarget: 'first',
  },
}

export const SKILLS: Record<SkillId, SkillDef> = {
  orbital: { id: 'orbital', name: 'Orbital Strike', blurb: 'Call a heavy blast onto a marked circle.', cooldown: 18, radius: 1.7, color: '#ff8a4c' },
  freeze: { id: 'freeze', name: 'Deep Freeze', blurb: 'Lock enemies in a frost ring.', cooldown: 16, radius: 1.9, color: '#8be9ff' },
  shock: { id: 'shock', name: 'Shock Grid', blurb: 'Electrify a lane and stun the pack.', cooldown: 15, radius: 1.8, color: '#d56bff' },
  barrier: { id: 'barrier', name: 'Barrier Wall', blurb: 'Raise a short wall that blocks ground and air.', cooldown: 20, radius: 1.35, color: '#f5b942' },
  overdrive: { id: 'overdrive', name: 'Overdrive', blurb: 'Boost fire rate and crits across the board.', cooldown: 22, radius: 0, color: '#5dffb1' },
}

export const HEROES: Record<HeroId, HeroDef> = {
  jax: { id: 'jax', name: 'Cmdr. Jax', classId: 'vanguard', blurb: 'Heavy shots and a tougher Fortress shield.', damage: 18, fireRate: 1.1, range: 2.6, color: '#f5b942' },
  nova: { id: 'nova', name: 'Nova', classId: 'swift', blurb: 'Quick fire and faster skill cooldowns.', damage: 11, fireRate: 2.2, range: 2.8, color: '#3ee0d0' },
  volt: { id: 'volt', name: 'Volt', classId: 'elemental', blurb: 'Shock bolts that slow, plus shield synergy.', damage: 14, fireRate: 1.4, range: 2.7, color: '#d56bff' },
}

export const ENEMIES: Record<EnemyKind, EnemyDef> = {
  grunt: { kind: 'grunt', name: 'Ridge Grunt', classId: 'vanguard', air: false, hp: 42, speed: 1.15, armor: 0, shield: 0, leak: 1, xp: 6, radius: 0.28, color: '#f0c36a' },
  bruiser: { kind: 'bruiser', name: 'Plate Bruiser', classId: 'vanguard', air: false, hp: 120, speed: 0.72, armor: 6, shield: 0, leak: 2, xp: 12, radius: 0.36, color: '#d9893b' },
  sprinter: { kind: 'sprinter', name: 'Lane Sprinter', classId: 'swift', air: false, hp: 34, speed: 1.85, armor: 0, shield: 0, leak: 1, xp: 7, radius: 0.24, color: '#3ee0d0' },
  shieldbot: { kind: 'shieldbot', name: 'Aegis Bot', classId: 'elemental', air: false, hp: 70, speed: 0.95, armor: 2, shield: 40, leak: 2, xp: 11, radius: 0.32, color: '#c084fc' },
  drone: { kind: 'drone', name: 'Sky Drone', classId: 'swift', air: true, hp: 38, speed: 1.45, armor: 0, shield: 0, leak: 1, xp: 8, radius: 0.26, color: '#7dd3fc' },
  interceptor: { kind: 'interceptor', name: 'Needle Interceptor', classId: 'swift', air: true, hp: 52, speed: 1.7, armor: 1, shield: 0, leak: 1, xp: 10, radius: 0.27, color: '#67e8f9' },
  splitter: { kind: 'splitter', name: 'Split Core', classId: 'elemental', air: false, hp: 64, speed: 1.0, armor: 1, shield: 0, leak: 1, xp: 10, radius: 0.3, color: '#e879f9' },
  shard: { kind: 'shard', name: 'Core Shard', classId: 'elemental', air: false, hp: 22, speed: 1.35, armor: 0, shield: 0, leak: 1, xp: 3, radius: 0.2, color: '#f0abfc' },
  midboss: { kind: 'midboss', name: 'Gatecrusher', classId: 'vanguard', air: false, hp: 780, speed: 0.62, armor: 8, shield: 80, leak: 8, xp: 40, radius: 0.5, color: '#fb7185' },
  finalboss: { kind: 'finalboss', name: 'Citadel Tyrant', classId: 'elemental', air: false, hp: 1400, speed: 0.55, armor: 10, shield: 140, leak: 12, xp: 70, radius: 0.58, color: '#f472b6' },
}

export const ALL_TOWERS = Object.keys(TOWERS) as TowerId[]
export const ALL_SKILLS = Object.keys(SKILLS) as SkillId[]
export const ALL_HEROES = Object.keys(HEROES) as HeroId[]

export const PRESET_LOADOUTS: Record<string, { name: string; towers: TowerId[]; skills: SkillId[]; hero: HeroId }> = {
  balanced: {
    name: 'Balanced',
    towers: ['valkyrie', 'mortar', 'arc', 'cryo', 'skyhawk', 'relay'],
    skills: ['orbital', 'freeze', 'overdrive'],
    hero: 'jax',
  },
  boss: {
    name: 'Boss Melter',
    towers: ['prism', 'skyhawk', 'valkyrie', 'arc', 'inferno', 'relay'],
    skills: ['orbital', 'shock', 'overdrive'],
    hero: 'volt',
  },
  crowd: {
    name: 'Crowd Control',
    towers: ['mortar', 'cryo', 'arc', 'inferno', 'mechguard', 'dronebay'],
    skills: ['freeze', 'shock', 'barrier'],
    hero: 'nova',
  },
}

export function starScale(star: number): { damage: number; range: number; fireRate: number } {
  const s = Math.max(1, Math.min(4, star))
  return {
    damage: 1 + (s - 1) * 0.55,
    range: 1 + (s - 1) * 0.08,
    fireRate: 1 + (s - 1) * 0.1,
  }
}

export function towerDps(id: TowerId, star: number): number {
  const def = TOWERS[id]
  const scale = starScale(star)
  if (id === 'relay') return 0
  return def.damage * scale.damage * def.fireRate * scale.fireRate
}
