import type { Coord, MapBlueprint, RoadKind } from './types'

export interface BoardState {
  cols: number
  rows: number
  portals: Coord[]
  fortress: Coord
  routes: Coord[][]
  pads: Coord[]
  occupiedPads: Set<string>
}

export interface RoadOffer {
  id: string
  kind: RoadKind
  title: string
  blurb: string
  routeIndex: number
  insertAt: number
  added: Coord[]
  pads: Coord[]
  previousLength: number
  previewLength: number
  snap: Coord
}

const DIRS: Coord[] = [
  { c: 0, r: -1 },
  { c: 1, r: 0 },
  { c: 0, r: 1 },
  { c: -1, r: 0 },
]

export function cellKey(c: number, r: number): string {
  return `${c},${r}`
}

export function sameCell(a: Coord, b: Coord): boolean {
  return a.c === b.c && a.r === b.r
}

export function adjacent(a: Coord, b: Coord): boolean {
  return Math.abs(a.c - b.c) + Math.abs(a.r - b.r) === 1
}

export function cloneBoard(board: BoardState): BoardState {
  return {
    cols: board.cols,
    rows: board.rows,
    portals: board.portals.map((p) => ({ ...p })),
    fortress: { ...board.fortress },
    routes: board.routes.map((route) => route.map((cell) => ({ ...cell }))),
    pads: board.pads.map((p) => ({ ...p })),
    occupiedPads: new Set(board.occupiedPads),
  }
}

export function boardFromMap(map: MapBlueprint): BoardState {
  return {
    cols: map.cols,
    rows: map.rows,
    portals: map.portals.map((p) => ({ ...p })),
    fortress: { ...map.fortress },
    routes: map.paths.map((path) => path.map((cell) => ({ ...cell }))),
    pads: map.pads.map((p) => ({ ...p })),
    occupiedPads: new Set(),
  }
}

export function roadKeys(board: BoardState): Set<string> {
  const keys = new Set<string>()
  for (const route of board.routes) {
    for (const cell of route) keys.add(cellKey(cell.c, cell.r))
  }
  return keys
}

export function padKeys(board: BoardState): Set<string> {
  return new Set(board.pads.map((p) => cellKey(p.c, p.r)))
}

function inBounds(board: BoardState, cell: Coord): boolean {
  return cell.c >= 0 && cell.r >= 0 && cell.c < board.cols && cell.r < board.rows
}

export function routeLength(route: Coord[]): number {
  return Math.max(0, route.length - 1)
}

export function pathIsContinuous(route: Coord[], portal: Coord, fortress: Coord): boolean {
  if (route.length < 2) return false
  if (!sameCell(route[0] as Coord, portal)) return false
  if (!sameCell(route[route.length - 1] as Coord, fortress)) return false
  for (let i = 1; i < route.length; i += 1) {
    if (!adjacent(route[i - 1] as Coord, route[i] as Coord)) return false
  }
  return true
}

export function allPortalsReachFortress(board: BoardState): boolean {
  if (board.routes.length !== board.portals.length) return false
  return board.routes.every((route, index) => pathIsContinuous(route, board.portals[index] as Coord, board.fortress))
}

export function hasIllegalOverlap(board: BoardState): boolean {
  const roads = roadKeys(board)
  for (const pad of board.pads) {
    if (roads.has(cellKey(pad.c, pad.r))) return true
  }
  const padSeen = new Set<string>()
  for (const pad of board.pads) {
    const key = cellKey(pad.c, pad.r)
    if (padSeen.has(key)) return true
    padSeen.add(key)
  }
  return false
}

export function validateBoard(board: BoardState): { ok: boolean; reason: string } {
  if (!allPortalsReachFortress(board)) return { ok: false, reason: 'A portal cannot reach the Fortress.' }
  if (hasIllegalOverlap(board)) return { ok: false, reason: 'Road and pad overlap.' }
  for (const route of board.routes) {
    const seen = new Set<string>()
    for (const cell of route) {
      const key = cellKey(cell.c, cell.r)
      if (seen.has(key)) return { ok: false, reason: 'A route loops onto itself.' }
      seen.add(key)
    }
  }
  return { ok: true, reason: 'ok' }
}

function occupiedKeys(board: BoardState, allowPads: boolean): Set<string> {
  const keys = roadKeys(board)
  for (const key of board.occupiedPads) keys.add(key)
  if (!allowPads) {
    for (const pad of board.pads) keys.add(cellKey(pad.c, pad.r))
  }
  return keys
}

function freeCell(board: BoardState, cell: Coord, taken: Set<string>): boolean {
  return inBounds(board, cell) && !taken.has(cellKey(cell.c, cell.r))
}

function detourStraight(a: Coord, b: Coord): Coord[][] {
  const dc = b.c - a.c
  const dr = b.r - a.r
  const options: Coord[][] = []
  if (dc !== 0 && dr === 0) {
    for (const side of [-1, 1]) {
      options.push([
        { c: a.c, r: a.r + side },
        { c: b.c, r: b.r + side },
      ])
    }
  } else if (dr !== 0 && dc === 0) {
    for (const side of [-1, 1]) {
      options.push([
        { c: a.c + side, r: a.r },
        { c: b.c + side, r: b.r },
      ])
    }
  }
  return options
}

function detourCorner(a: Coord, b: Coord): Coord[][] {
  const dc = b.c - a.c
  const dr = b.r - a.r
  const options: Coord[][] = []
  if (dc !== 0 && dr === 0) {
    for (const side of [-1, 1]) {
      options.push([
        { c: a.c, r: a.r + side },
        { c: a.c, r: a.r + side * 2 },
        { c: b.c, r: b.r + side * 2 },
        { c: b.c, r: b.r + side },
      ])
    }
  } else if (dr !== 0 && dc === 0) {
    for (const side of [-1, 1]) {
      options.push([
        { c: a.c + side, r: a.r },
        { c: a.c + side * 2, r: a.r },
        { c: b.c + side * 2, r: b.r },
        { c: b.c + side, r: b.r },
      ])
    }
  }
  return options
}

function detourBranch(a: Coord, b: Coord): Coord[][] {
  const dc = b.c - a.c
  const dr = b.r - a.r
  const options: Coord[][] = []
  if (dc !== 0 && dr === 0) {
    for (const side of [-1, 1]) {
      options.push([
        { c: a.c, r: a.r + side },
        { c: a.c + dc, r: a.r + side },
        { c: b.c, r: b.r + side },
      ])
    }
  } else if (dr !== 0 && dc === 0) {
    for (const side of [-1, 1]) {
      options.push([
        { c: a.c + side, r: a.r },
        { c: a.c + side, r: a.r + dr },
        { c: b.c + side, r: b.r },
      ])
    }
  }
  return options
}

function cellsFit(board: BoardState, cells: Coord[], taken: Set<string>): boolean {
  const local = new Set<string>()
  for (const cell of cells) {
    const key = cellKey(cell.c, cell.r)
    if (!freeCell(board, cell, taken) || local.has(key)) return false
    local.add(key)
  }
  for (let i = 1; i < cells.length; i += 1) {
    if (!adjacent(cells[i - 1] as Coord, cells[i] as Coord)) return false
  }
  return true
}

function applyAdded(board: BoardState, offer: RoadOffer): BoardState {
  const next = cloneBoard(board)
  if (offer.kind === 'pads') {
    next.pads.push(...offer.pads.map((p) => ({ ...p })))
    return next
  }
  const route = next.routes[offer.routeIndex]
  if (!route) return next
  const insertAt = offer.insertAt
  route.splice(insertAt + 1, 0, ...offer.added.map((cell) => ({ ...cell })))
  const paved = new Set(offer.added.map((cell) => cellKey(cell.c, cell.r)))
  next.pads = next.pads.filter((pad) => !paved.has(cellKey(pad.c, pad.r)))
  return next
}

export function applyRoadOffer(board: BoardState, offer: RoadOffer): BoardState {
  const next = applyAdded(board, offer)
  const check = validateBoard(next)
  if (!check.ok) throw new Error(check.reason)
  return next
}

function titleFor(kind: RoadKind): { title: string; blurb: string } {
  if (kind === 'straight') return { title: 'Straight Cut', blurb: 'Jog the lane sideways and add two road cells.' }
  if (kind === 'corner') return { title: 'Corner Turn', blurb: 'Bend the road out and back for a longer kill zone.' }
  if (kind === 'branch') return { title: 'Branch Bend', blurb: 'Push a T-style bulge that keeps the route continuous.' }
  return { title: 'Build Pads', blurb: 'Open adjacent pads so new towers can cover the lane.' }
}

function padOffers(board: BoardState): RoadOffer[] {
  const taken = occupiedKeys(board, false)
  const roads = roadKeys(board)
  const candidates: Coord[] = []
  for (const key of roads) {
    const [c, r] = key.split(',').map(Number)
    for (const dir of DIRS) {
      const cell = { c: (c ?? 0) + dir.c, r: (r ?? 0) + dir.r }
      if (freeCell(board, cell, taken) && !candidates.some((p) => sameCell(p, cell))) candidates.push(cell)
    }
  }
  const offers: RoadOffer[] = []
  for (let i = 0; i < candidates.length && offers.length < 4; i += 1) {
    const first = candidates[i] as Coord
    const pads = [first]
    const neighbor = candidates.find((cell) => adjacent(cell, first) && !sameCell(cell, first))
    if (neighbor) pads.push(neighbor)
    const previous = routeLength(board.routes[0] ?? [])
    offers.push({
      id: `pads-${first.c}-${first.r}`,
      kind: 'pads',
      ...titleFor('pads'),
      routeIndex: 0,
      insertAt: 0,
      added: [],
      pads,
      previousLength: previous,
      previewLength: previous,
      snap: first,
    })
  }
  return offers
}

export function generateRoadOffers(board: BoardState, limit = 3): RoadOffer[] {
  const taken = occupiedKeys(board, true)
  const found: RoadOffer[] = []
  const kinds: RoadKind[] = ['straight', 'corner', 'branch']

  for (const kind of kinds) {
    let chosen: RoadOffer | null = null
    for (let routeIndex = 0; routeIndex < board.routes.length && !chosen; routeIndex += 1) {
      const route = board.routes[routeIndex] as Coord[]
      for (let insertAt = 1; insertAt < route.length - 2 && !chosen; insertAt += 1) {
        const a = route[insertAt] as Coord
        const b = route[insertAt + 1] as Coord
        const shapes = kind === 'straight' ? detourStraight(a, b) : kind === 'corner' ? detourCorner(a, b) : detourBranch(a, b)
        for (const added of shapes) {
          if (!cellsFit(board, added, taken)) continue
          if (!adjacent(a, added[0] as Coord) || !adjacent(b, added[added.length - 1] as Coord)) continue
          const previousLength = routeLength(route)
          const previewLength = previousLength + added.length
          const offer: RoadOffer = {
            id: `${kind}-${routeIndex}-${insertAt}-${added[0]?.c}-${added[0]?.r}`,
            kind,
            ...titleFor(kind),
            routeIndex,
            insertAt,
            added,
            pads: [],
            previousLength,
            previewLength,
            snap: added[0] as Coord,
          }
          const next = applyAdded(board, offer)
          if (validateBoard(next).ok) {
            chosen = offer
            break
          }
        }
      }
    }
    if (chosen) found.push(chosen)
  }

  const pads = padOffers(board)
  if (pads[0]) found.push(pads[0])
  if (found.length < limit && pads[1]) found.push(pads[1])

  const unique: RoadOffer[] = []
  for (const offer of found) {
    if (!unique.some((item) => item.id === offer.id)) unique.push(offer)
  }
  return unique.slice(0, Math.max(limit, 1))
}

export function previewBoard(board: BoardState, offer: RoadOffer): BoardState {
  return applyAdded(board, offer)
}

export function worldCenter(cell: Coord, cellSize: number, originX: number, originY: number): { x: number; y: number } {
  return {
    x: originX + (cell.c + 0.5) * cellSize,
    y: originY + (cell.r + 0.5) * cellSize,
  }
}
