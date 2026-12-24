import { PRESET_LOADOUTS } from '../game/catalog'
import type { DeckLoadout } from '../game/types'

export interface CampaignBest {
  stars: number
  wave: number
  time: number
}

export interface BrawlBest {
  score: number
  time: number
  wave: number
}

export interface DailyBest {
  score: number
  time: number
  dateKey: string
}

export interface PlayerProfile {
  id: string
  name: string
  avatar: string
  color: string
  loadout: DeckLoadout
  presets: Record<string, DeckLoadout>
  settings: { muted: boolean; speed: number; autoNext: boolean }
  campaign: Record<string, CampaignBest>
  brawl: BrawlBest
  daily: Record<string, DailyBest>
}

export interface SaveData {
  version: 1
  activeProfileId: string
  profiles: PlayerProfile[]
}

const KEY = 'roadguard-td-save-v1'
export const AVATARS = ['🛡️', '🚀', '⭐', '🛠️', '🎯', '🧊', '🔥', '🛸']
export const COLORS = ['#f5b942', '#3ee0d0', '#d56bff', '#ff7a59', '#5dffb1', '#60a5fa']

function defaultLoadout(): DeckLoadout {
  const preset = PRESET_LOADOUTS.balanced!
  return { towers: [...preset.towers], skills: [...preset.skills], hero: preset.hero }
}

export function makeProfile(name: string, avatar = '🛡️', color = '#f5b942'): PlayerProfile {
  return {
    id: `p-${Math.random().toString(36).slice(2, 10)}`,
    name,
    avatar,
    color,
    loadout: defaultLoadout(),
    presets: {
      balanced: defaultLoadout(),
      boss: { towers: [...PRESET_LOADOUTS.boss!.towers], skills: [...PRESET_LOADOUTS.boss!.skills], hero: PRESET_LOADOUTS.boss!.hero },
      crowd: { towers: [...PRESET_LOADOUTS.crowd!.towers], skills: [...PRESET_LOADOUTS.crowd!.skills], hero: PRESET_LOADOUTS.crowd!.hero },
    },
    settings: { muted: false, speed: 1, autoNext: false },
    campaign: {},
    brawl: { score: 0, time: 0, wave: 0 },
    daily: {},
  }
}

export function freshSave(): SaveData {
  const profile = makeProfile('Player 1')
  return { version: 1, activeProfileId: profile.id, profiles: [profile] }
}

export function loadSave(): SaveData {
  try {
    const raw = localStorage.getItem(KEY)
    if (!raw) {
      const save = freshSave()
      persist(save)
      return save
    }
    const parsed = JSON.parse(raw) as SaveData
    if (!parsed.profiles?.length) return freshSave()
    return parsed
  } catch {
    return freshSave()
  }
}

export function persist(save: SaveData): void {
  localStorage.setItem(KEY, JSON.stringify(save))
}

export function exportSave(save: SaveData): string {
  return JSON.stringify(save, null, 2)
}

export function importSave(text: string): SaveData {
  const parsed = JSON.parse(text) as SaveData
  if (parsed.version !== 1 || !Array.isArray(parsed.profiles) || parsed.profiles.length === 0) {
    throw new Error('That backup is not a RoadGuard TD save.')
  }
  persist(parsed)
  return parsed
}

export function activeProfile(save: SaveData): PlayerProfile {
  return save.profiles.find((profile) => profile.id === save.activeProfileId) ?? save.profiles[0]!
}
