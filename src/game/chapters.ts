import type { ChapterDef, Coord, MapBlueprint } from './types'

function pathFrom(points: Coord[]): Coord[] {
  const cells: Coord[] = []
  for (let i = 0; i < points.length - 1; i += 1) {
    const a = points[i] as Coord
    const b = points[i + 1] as Coord
    const dc = Math.sign(b.c - a.c)
    const dr = Math.sign(b.r - a.r)
    let c = a.c
    let r = a.r
    if (cells.length === 0) cells.push({ c, r })
    while (c !== b.c || r !== b.r) {
      if (c !== b.c) c += dc
      else r += dr
      cells.push({ c, r })
    }
  }
  return cells
}

function padsNear(path: Coord[], extras: Coord[], cols: number, rows: number): Coord[] {
  const blocked = new Set(path.map((p) => `${p.c},${p.r}`))
  const pads: Coord[] = []
  const tryAdd = (c: number, r: number) => {
    if (c < 0 || r < 0 || c >= cols || r >= rows) return
    const key = `${c},${r}`
    if (blocked.has(key)) return
    blocked.add(key)
    pads.push({ c, r })
  }
  for (const cell of path) {
    tryAdd(cell.c - 1, cell.r)
    tryAdd(cell.c + 1, cell.r)
  }
  for (const extra of extras) tryAdd(extra.c, extra.r)
  return pads
}

function mapOf(cols: number, rows: number, portals: Coord[], fortress: Coord, routes: Coord[][], extraPads: Coord[] = []): MapBlueprint {
  const paths = routes.map(pathFrom)
  const road = paths.flat()
  return {
    cols,
    rows,
    portals,
    fortress,
    paths,
    pads: padsNear(road, extraPads, cols, rows),
    scenery: [],
  }
}

export const CHAPTERS: ChapterDef[] = [
  {
    id: 1,
    name: 'Sunridge Outpost',
    biome: 'Sunlit ridge',
    waves: 10,
    groundPct: 78,
    airPct: 22,
    classMix: { vanguard: 50, swift: 30, elemental: 20 },
    colors: { sky: '#7ec8ff', ground: '#f0c36a', groundAlt: '#e2ae4d', road: '#c9843a', roadEdge: '#8a5420', pad: '#ffe08a', accent: '#ff8a3d', scenery: '#d97706' },
    map: mapOf(9, 14, [{ c: 4, r: 0 }], { c: 4, r: 13 }, [[{ c: 4, r: 0 }, { c: 4, r: 4 }, { c: 2, r: 4 }, { c: 2, r: 8 }, { c: 6, r: 8 }, { c: 6, r: 11 }, { c: 4, r: 11 }, { c: 4, r: 13 }]]),
  },
  {
    id: 2,
    name: 'Redrock Canyon',
    biome: 'Red canyon',
    waves: 12,
    groundPct: 70,
    airPct: 30,
    classMix: { vanguard: 40, swift: 35, elemental: 25 },
    colors: { sky: '#ffb086', ground: '#d4653a', groundAlt: '#b84b2a', road: '#8a341c', roadEdge: '#5c2010', pad: '#ffc09a', accent: '#ff6b3d', scenery: '#7f1d1d' },
    map: mapOf(9, 14, [{ c: 1, r: 0 }], { c: 7, r: 13 }, [[{ c: 1, r: 0 }, { c: 1, r: 3 }, { c: 5, r: 3 }, { c: 5, r: 6 }, { c: 2, r: 6 }, { c: 2, r: 10 }, { c: 7, r: 10 }, { c: 7, r: 13 }]]),
  },
  {
    id: 3,
    name: 'Harbor Bay',
    biome: 'Coastal bay',
    waves: 13,
    groundPct: 62,
    airPct: 38,
    classMix: { vanguard: 30, swift: 45, elemental: 25 },
    colors: { sky: '#67d4ff', ground: '#3aa0b8', groundAlt: '#2b8498', road: '#d9c08a', roadEdge: '#8a7040', pad: '#b8f0ff', accent: '#22d3ee', scenery: '#0e7490' },
    map: mapOf(9, 14, [{ c: 7, r: 0 }], { c: 1, r: 13 }, [[{ c: 7, r: 0 }, { c: 7, r: 2 }, { c: 3, r: 2 }, { c: 3, r: 5 }, { c: 6, r: 5 }, { c: 6, r: 9 }, { c: 2, r: 9 }, { c: 2, r: 12 }, { c: 1, r: 12 }, { c: 1, r: 13 }]]),
  },
  {
    id: 4,
    name: 'Frostline Base',
    biome: 'Frozen line',
    waves: 15,
    groundPct: 68,
    airPct: 32,
    classMix: { vanguard: 35, swift: 25, elemental: 40 },
    colors: { sky: '#dbeafe', ground: '#c7e7f5', groundAlt: '#a9d4ea', road: '#7aa0c4', roadEdge: '#3d5f82', pad: '#eef8ff', accent: '#38bdf8', scenery: '#1e3a5f' },
    map: mapOf(9, 14, [{ c: 4, r: 0 }], { c: 4, r: 13 }, [[{ c: 4, r: 0 }, { c: 4, r: 2 }, { c: 1, r: 2 }, { c: 1, r: 6 }, { c: 7, r: 6 }, { c: 7, r: 9 }, { c: 2, r: 9 }, { c: 2, r: 12 }, { c: 4, r: 12 }, { c: 4, r: 13 }]]),
  },
  {
    id: 5,
    name: 'Neon Spire',
    biome: 'Neon city',
    waves: 16,
    groundPct: 55,
    airPct: 45,
    classMix: { vanguard: 25, swift: 40, elemental: 35 },
    colors: { sky: '#1b1140', ground: '#2a1b5c', groundAlt: '#22164c', road: '#ff4fd8', roadEdge: '#7a1d78', pad: '#5b3dff', accent: '#22d3ee', scenery: '#0f172a' },
    map: mapOf(9, 14, [{ c: 1, r: 0 }, { c: 7, r: 0 }], { c: 4, r: 13 }, [
      [{ c: 1, r: 0 }, { c: 1, r: 4 }, { c: 4, r: 4 }, { c: 4, r: 8 }, { c: 4, r: 13 }],
      [{ c: 7, r: 0 }, { c: 7, r: 4 }, { c: 4, r: 4 }, { c: 4, r: 13 }],
    ]),
  },
  {
    id: 6,
    name: 'Starport Citadel',
    biome: 'Orbital starport',
    waves: 18,
    groundPct: 50,
    airPct: 50,
    classMix: { vanguard: 34, swift: 33, elemental: 33 },
    colors: { sky: '#050816', ground: '#1e293b', groundAlt: '#162032', road: '#94a3b8', roadEdge: '#475569', pad: '#fbbf24', accent: '#a78bfa', scenery: '#0f172a' },
    map: mapOf(9, 14, [{ c: 0, r: 1 }, { c: 8, r: 1 }], { c: 4, r: 13 }, [
      [{ c: 0, r: 1 }, { c: 2, r: 1 }, { c: 2, r: 5 }, { c: 4, r: 5 }, { c: 4, r: 9 }, { c: 4, r: 13 }],
      [{ c: 8, r: 1 }, { c: 6, r: 1 }, { c: 6, r: 5 }, { c: 4, r: 5 }, { c: 4, r: 13 }],
    ]),
  },
]

export function chapterById(id: number): ChapterDef {
  return CHAPTERS.find((chapter) => chapter.id === id) ?? CHAPTERS[0]!
}
