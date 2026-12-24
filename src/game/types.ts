export type CombatClass = 'vanguard' | 'swift' | 'elemental' | 'support'
export type TargetingMode = 'first' | 'strongest' | 'closest' | 'air'
export type TowerId =
  | 'valkyrie'
  | 'prism'
  | 'mortar'
  | 'arc'
  | 'cryo'
  | 'skyhawk'
  | 'dronebay'
  | 'mechguard'
  | 'relay'
  | 'inferno'
export type SkillId = 'orbital' | 'freeze' | 'shock' | 'barrier' | 'overdrive'
export type HeroId = 'jax' | 'nova' | 'volt'
export type EnemyKind =
  | 'grunt'
  | 'bruiser'
  | 'sprinter'
  | 'shieldbot'
  | 'drone'
  | 'interceptor'
  | 'splitter'
  | 'shard'
  | 'midboss'
  | 'finalboss'
export type GameMode = 'campaign' | 'brawl' | 'daily' | 'endless'
export type RoadKind = 'straight' | 'corner' | 'branch' | 'pads'
export type DraftPhase = 'none' | 'road' | 'card' | 'place'
export type RunPhase = 'prep' | 'combat' | 'draft' | 'victory' | 'defeat'

export interface Coord {
  c: number
  r: number
}

export interface DeckLoadout {
  towers: TowerId[]
  skills: SkillId[]
  hero: HeroId
}

export interface ChapterDef {
  id: number
  name: string
  biome: string
  waves: number
  groundPct: number
  airPct: number
  classMix: { vanguard: number; swift: number; elemental: number }
  colors: BiomeColors
  map: MapBlueprint
}

export interface BiomeColors {
  sky: string
  ground: string
  groundAlt: string
  road: string
  roadEdge: string
  pad: string
  accent: string
  scenery: string
}

export interface MapBlueprint {
  cols: number
  rows: number
  portals: Coord[]
  fortress: Coord
  paths: Coord[][]
  pads: Coord[]
  scenery: Coord[]
}

export interface DailyModifier {
  id: string
  name: string
  kind: 'buff' | 'modifier'
  blurb: string
}

export interface DailyChallenge {
  dateKey: string
  seed: number
  chapterId: number
  buff: DailyModifier
  modifiers: DailyModifier[]
}

export interface WaveSpawn {
  kind: EnemyKind
  count: number
  interval: number
  delay: number
  portal: number
}

export interface WaveDef {
  index: number
  spawns: WaveSpawn[]
  boss: boolean
}
