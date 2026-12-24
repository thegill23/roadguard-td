import { ENEMIES, HEROES, TOWERS } from './catalog'
import { cellKey, roadKeys, type BoardState } from './roads'
import type { GameSim, SimEnemy, SimProjectile, SimTower } from './sim'
import type { ChapterDef, HeroId, TowerId } from './types'

export function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  const radius = Math.max(0, Math.min(r, w / 2, h / 2))
  ctx.beginPath()
  ctx.moveTo(x + radius, y)
  ctx.arcTo(x + w, y, x + w, y + h, radius)
  ctx.arcTo(x + w, y + h, x, y + h, radius)
  ctx.arcTo(x, y + h, x, y, radius)
  ctx.arcTo(x, y, x + w, y, radius)
  ctx.closePath()
}

function hash(c: number, r: number, salt = 0): number {
  return ((c * 73856093) ^ (r * 19349663) ^ (salt * 83492791)) >>> 0
}

function outline(ctx: CanvasRenderingContext2D, width = 2.4): void {
  ctx.strokeStyle = '#1a120c'
  ctx.lineWidth = width
  ctx.lineJoin = 'round'
  ctx.lineCap = 'round'
  ctx.stroke()
}

function shade(hex: string, amount: number): string {
  const n = hex.replace('#', '')
  const num = Number.parseInt(n.length === 3 ? n.split('').map((ch) => ch + ch).join('') : n, 16)
  const clamp = (v: number) => Math.max(0, Math.min(255, v))
  const r = clamp(((num >> 16) & 255) + amount)
  const g = clamp(((num >> 8) & 255) + amount)
  const b = clamp((num & 255) + amount)
  return `rgb(${r},${g},${b})`
}

interface BiomePaint {
  skyTop: string
  skyBot: string
  tile: string
  tileAlt: string
  bevel: string
  shade: string
  accent: string
  road: string
  roadEdge: string
  curb: string
  glow: string
  pad: string
  padDark: string
  cliff: string
}

const BIOMES: Record<number, BiomePaint> = {
  1: { skyTop: '#7ed0ff', skyBot: '#f6d27a', tile: '#6fbf4a', tileAlt: '#63b242', bevel: '#b6ef7a', shade: '#3f8a32', accent: '#f0c14a', road: '#6a7180', roadEdge: '#3a414c', curb: '#e4e9f2', glow: '#ffe08a', pad: '#f4c453', padDark: '#b8862a', cliff: '#8a5a32' },
  2: { skyTop: '#ffb27a', skyBot: '#e36a3a', tile: '#d98448', tileAlt: '#cc7840', bevel: '#ffc48a', shade: '#8a3e1c', accent: '#ffd27a', road: '#8a5a3a', roadEdge: '#5a3420', curb: '#f0c9a0', glow: '#ffb347', pad: '#ffd0a0', padDark: '#c47a3a', cliff: '#7a3418' },
  3: { skyTop: '#7ad7ff', skyBot: '#d7f4ff', tile: '#d2c09a', tileAlt: '#c8b48e', bevel: '#f3e6c8', shade: '#8d7a58', accent: '#3ec6e0', road: '#7f8796', roadEdge: '#454d5c', curb: '#eef3f8', glow: '#7af0ff', pad: '#9be7f5', padDark: '#2f8ea3', cliff: '#2a8aaa' },
  4: { skyTop: '#d7f1ff', skyBot: '#8fb7d8', tile: '#e8f4fc', tileAlt: '#dceef8', bevel: '#ffffff', shade: '#8eabc4', accent: '#7ad7ff', road: '#8eabc0', roadEdge: '#547088', curb: '#f7fbff', glow: '#b9f3ff', pad: '#d7f4ff', padDark: '#6aa0c4', cliff: '#9ec4dc' },
  5: { skyTop: '#2a1860', skyBot: '#12082c', tile: '#2a2058', tileAlt: '#261c50', bevel: '#5b46b0', shade: '#140c30', accent: '#ff4fd8', road: '#3a2a78', roadEdge: '#1a1040', curb: '#ff8ae8', glow: '#22d3ee', pad: '#6d5cff', padDark: '#2a1d80', cliff: '#1a1040' },
  6: { skyTop: '#0b1224', skyBot: '#1c2740', tile: '#3c4860', tileAlt: '#364258', bevel: '#7a8aa4', shade: '#1a2230', accent: '#f5c542', road: '#5c6b82', roadEdge: '#2a3344', curb: '#d5deea', glow: '#f5c542', pad: '#f0c14a', padDark: '#8a6a20', cliff: '#243044' },
}

export function biomeOf(chapter: ChapterDef): BiomePaint {
  return BIOMES[chapter.id] ?? BIOMES[1]!
}

export function drawAtmosphere(ctx: CanvasRenderingContext2D, chapter: ChapterDef, w: number, h: number, time: number): void {
  const biome = biomeOf(chapter)
  const sky = ctx.createLinearGradient(0, 0, 0, h)
  sky.addColorStop(0, biome.skyTop)
  sky.addColorStop(1, biome.skyBot)
  ctx.fillStyle = sky
  ctx.fillRect(0, 0, w, h)
  ctx.save()
  const night = chapter.id >= 5
  for (let i = 0; i < 9; i += 1) {
    const x = ((time * (10 + i * 2.4) + i * 160) % (w + 90)) - 45
    const y = 16 + (i % 4) * 18
    ctx.globalAlpha = night ? 0.16 : 0.38
    ctx.fillStyle = night ? biome.accent : '#ffffff'
    ctx.beginPath()
    ctx.ellipse(x, y, 34, 12, 0, 0, Math.PI * 2)
    ctx.ellipse(x + 18, y + 3, 20, 9, 0, 0, Math.PI * 2)
    ctx.fill()
  }
  for (let i = 0; i < 18; i += 1) {
    const x = ((time * (18 + (i % 5) * 6) + i * 47) % (w + 20)) - 10
    const y = 40 + ((i * 37) % Math.max(40, h - 50))
    ctx.globalAlpha = night ? 0.35 : 0.22
    ctx.fillStyle = chapter.id === 2 ? '#f0c9a0' : night ? biome.glow : '#fff6d0'
    ctx.beginPath()
    ctx.arc(x, y + Math.sin(time * 2 + i) * 4, chapter.id === 4 ? 1.6 : 1.2, 0, Math.PI * 2)
    ctx.fill()
  }
  ctx.restore()
}

export function drawTerrainTile(
  ctx: CanvasRenderingContext2D,
  chapter: ChapterDef,
  c: number,
  r: number,
  x: number,
  y: number,
  cell: number,
  time: number,
  cols = 9,
  rows = 14,
): void {
  const biome = biomeOf(chapter)
  const wobble = (hash(c, r, chapter.id) % 9) - 4
  ctx.fillStyle = shade(biome.tile, wobble)
  ctx.fillRect(x, y, cell + 0.6, cell + 0.6)

  const lip = Math.max(1.5, cell * 0.06)
  ctx.fillStyle = biome.bevel
  ctx.globalAlpha = 0.16
  ctx.fillRect(x, y, cell, lip)
  ctx.fillRect(x, y, lip, cell)
  ctx.globalAlpha = 0.14
  ctx.fillStyle = biome.shade
  ctx.fillRect(x, y + cell - lip, cell, lip)
  ctx.fillRect(x + cell - lip, y, lip, cell)
  ctx.globalAlpha = 1

  if (chapter.id === 1) {
    ctx.strokeStyle = 'rgba(36, 108, 34, 0.5)'
    ctx.lineWidth = 1.2
    const n = 3 + (hash(c, r) % 3)
    for (let i = 0; i < n; i += 1) {
      const gx = x + 5 + ((hash(c, r, i) % 80) / 100) * (cell - 10)
      const gy = y + cell - 4
      ctx.beginPath()
      ctx.moveTo(gx, gy)
      ctx.quadraticCurveTo(gx + 2.4, gy - 7, gx - 1.2, gy - 11)
      ctx.stroke()
    }
    if (hash(c, r, 3) % 7 === 0) {
      ctx.fillStyle = '#f6d36a'
      ctx.beginPath()
      ctx.arc(x + cell * 0.7, y + cell * 0.35, 1.8, 0, Math.PI * 2)
      ctx.fill()
    }
    if (c === 0 || c === cols - 1 || r === rows - 1) {
      ctx.fillStyle = 'rgba(122, 74, 38, 0.28)'
      ctx.fillRect(x, y + cell * 0.72, cell, cell * 0.28)
    }
  } else if (chapter.id === 2) {
    const band = (r % 3) * 0.08
    ctx.fillStyle = `rgba(255, 196, 120, ${0.12 + band})`
    ctx.fillRect(x, y + cell * 0.18, cell, cell * 0.16)
    ctx.fillStyle = 'rgba(90, 36, 14, 0.22)'
    ctx.fillRect(x, y + cell * 0.62, cell, cell * 0.12)
    ctx.strokeStyle = 'rgba(120, 52, 22, 0.4)'
    ctx.lineWidth = 1.2
    ctx.beginPath()
    ctx.moveTo(x + 3, y + cell * 0.34)
    ctx.lineTo(x + cell - 3, y + cell * 0.4)
    ctx.moveTo(x + 4, y + cell * 0.7)
    ctx.lineTo(x + cell - 4, y + cell * 0.64)
    ctx.stroke()
  } else if (chapter.id === 3) {
    ctx.strokeStyle = 'rgba(90, 78, 54, 0.28)'
    ctx.lineWidth = 1
    ctx.strokeRect(x + 1.5, y + 1.5, cell - 3, cell - 3)
    if (c === 0 || c === cols - 1) {
      ctx.fillStyle = `rgba(28, 156, 198, ${0.55 + Math.sin(time * 3 + r) * 0.08})`
      ctx.fillRect(x, y, cell, cell)
      ctx.fillStyle = 'rgba(255,255,255,0.7)'
      const spark = (time * 28 + r * 11 + c * 5) % cell
      ctx.fillRect(x + 4, y + spark, cell - 8, 2)
      ctx.beginPath()
      ctx.arc(x + cell * 0.35, y + ((spark + cell * 0.4) % cell), 1.6, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (chapter.id === 4) {
    ctx.fillStyle = 'rgba(255,255,255,0.55)'
    ctx.beginPath()
    ctx.ellipse(x + cell * 0.3, y + cell * 0.28, cell * 0.16, cell * 0.08, -0.3, 0, Math.PI * 2)
    ctx.fill()
    if (hash(c, r) % 4 === 0) {
      ctx.strokeStyle = 'rgba(120, 190, 230, 0.75)'
      ctx.lineWidth = 1.2
      ctx.beginPath()
      ctx.moveTo(x + cell * 0.28, y + cell * 0.22)
      ctx.lineTo(x + cell * 0.5, y + cell * 0.55)
      ctx.lineTo(x + cell * 0.42, y + cell * 0.78)
      ctx.stroke()
    }
    if (hash(c, r, 8) % 9 === 0) {
      ctx.fillStyle = `rgba(180, 230, 255, ${0.35 + Math.sin(time * 4 + c) * 0.15})`
      ctx.beginPath()
      ctx.ellipse(x + cell * 0.62, y + cell * 0.58, cell * 0.1, cell * 0.16, 0, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (chapter.id === 5) {
    ctx.strokeStyle = 'rgba(255, 79, 216, 0.32)'
    ctx.lineWidth = 1.2
    ctx.strokeRect(x + 3, y + 3, cell - 6, cell - 6)
    ctx.fillStyle = `rgba(34, 211, 238, ${0.28 + Math.sin(time * 4 + c + r) * 0.16})`
    ctx.fillRect(x + cell * 0.46, y + 2, 2.4, cell - 4)
    ctx.fillRect(x + 2, y + cell * 0.46, cell - 4, 2.4)
  } else if (chapter.id === 6) {
    ctx.strokeStyle = 'rgba(20, 28, 42, 0.45)'
    ctx.lineWidth = 1.4
    ctx.strokeRect(x + 2, y + 2, cell - 4, cell - 4)
    ctx.fillStyle = '#d5deea'
    for (const [rx, ry] of [[0.16, 0.16], [0.84, 0.16], [0.16, 0.84], [0.84, 0.84]]) {
      ctx.beginPath()
      ctx.arc(x + cell * rx, y + cell * ry, 1.5, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.strokeStyle = 'rgba(245, 197, 66, 0.42)'
    ctx.setLineDash([5, 6])
    ctx.beginPath()
    ctx.moveTo(x + cell * 0.5, y + 4)
    ctx.lineTo(x + cell * 0.5, y + cell - 4)
    ctx.stroke()
    ctx.setLineDash([])
  }
}

export function drawProp(ctx: CanvasRenderingContext2D, chapter: ChapterDef, c: number, r: number, x: number, y: number, cell: number, time: number): void {
  if (hash(c, r, chapter.id + 4) % 5 === 0) return
  const kind = hash(c, r, chapter.id) % 6
  const px = x + cell * 0.5
  const py = y + cell * 0.64
  ctx.save()
  ctx.translate(px, py)
  ctx.fillStyle = 'rgba(20, 16, 12, 0.22)'
  ctx.beginPath()
  ctx.ellipse(1, cell * 0.12, cell * 0.18, cell * 0.06, 0, 0, Math.PI * 2)
  ctx.fill()

  if (chapter.id === 1) {
    if (kind < 3) drawPine(ctx, cell, '#2f8a3a', '#246e30')
    else if (kind === 3) drawRock(ctx, cell, '#8d8f86')
    else if (kind === 4) drawSolar(ctx, cell)
    else drawCrate(ctx, cell, '#c9843a')
  } else if (chapter.id === 2) {
    if (kind < 3) drawRock(ctx, cell, kind % 2 ? '#c46a38' : '#a34e28')
    else if (kind === 3) drawCrate(ctx, cell, '#d9a066')
    else drawBeacon(ctx, cell, time, '#ffb347')
  } else if (chapter.id === 3) {
    if (kind < 2) drawCrate(ctx, cell, '#f0c14a')
    else if (kind < 4) drawSolar(ctx, cell)
    else drawBeacon(ctx, cell, time, '#7af0ff')
  } else if (chapter.id === 4) {
    if (kind < 3) drawPine(ctx, cell, '#d9f2ff', '#b7d8ea')
    else if (kind === 3) drawRock(ctx, cell, '#c5d8e6')
    else drawVent(ctx, cell, time)
  } else if (chapter.id === 5) {
    if (kind < 3) drawBeacon(ctx, cell, time, kind % 2 ? '#ff4fd8' : '#22d3ee')
    else drawSolar(ctx, cell, '#3a2a78')
  } else if (kind < 2) {
    drawRadar(ctx, cell, time)
  } else if (kind < 4) {
    drawCrate(ctx, cell, '#8a93a6')
  } else {
    drawBeacon(ctx, cell, time, '#f5c542')
  }
  ctx.restore()
}

function drawPine(ctx: CanvasRenderingContext2D, cell: number, leaf: string, dark: string): void {
  ctx.fillStyle = '#6b4226'
  ctx.fillRect(-2.2, cell * 0.04, 4.4, cell * 0.14)
  ctx.fillStyle = dark
  ctx.beginPath()
  ctx.moveTo(0, -cell * 0.34)
  ctx.lineTo(cell * 0.2, cell * 0.02)
  ctx.lineTo(-cell * 0.2, cell * 0.02)
  ctx.closePath()
  ctx.fill()
  ctx.fillStyle = leaf
  ctx.beginPath()
  ctx.moveTo(0, -cell * 0.28)
  ctx.lineTo(cell * 0.16, cell * 0.08)
  ctx.lineTo(-cell * 0.16, cell * 0.08)
  ctx.closePath()
  ctx.fill()
  outline(ctx, 1.7)
}

function drawRock(ctx: CanvasRenderingContext2D, cell: number, color: string): void {
  ctx.fillStyle = color
  ctx.beginPath()
  ctx.ellipse(0, 0, cell * 0.18, cell * 0.12, 0.2, 0, Math.PI * 2)
  ctx.fill()
  outline(ctx, 1.7)
  ctx.fillStyle = 'rgba(255,255,255,0.28)'
  ctx.beginPath()
  ctx.ellipse(-cell * 0.04, -cell * 0.04, cell * 0.07, cell * 0.04, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawCrate(ctx: CanvasRenderingContext2D, cell: number, color: string): void {
  ctx.fillStyle = color
  roundRect(ctx, -cell * 0.16, -cell * 0.14, cell * 0.32, cell * 0.24, 3)
  ctx.fill()
  outline(ctx, 1.7)
  ctx.strokeStyle = '#1a120c'
  ctx.lineWidth = 1.2
  ctx.beginPath()
  ctx.moveTo(-cell * 0.16, 0)
  ctx.lineTo(cell * 0.16, 0)
  ctx.moveTo(0, -cell * 0.14)
  ctx.lineTo(0, cell * 0.1)
  ctx.stroke()
}

function drawSolar(ctx: CanvasRenderingContext2D, cell: number, panel = '#2f6f9a'): void {
  ctx.fillStyle = '#5c6778'
  ctx.fillRect(-2, 0, 4, cell * 0.12)
  ctx.fillStyle = panel
  roundRect(ctx, -cell * 0.18, -cell * 0.16, cell * 0.36, cell * 0.18, 3)
  ctx.fill()
  outline(ctx, 1.6)
  ctx.strokeStyle = '#9ad0ff'
  ctx.lineWidth = 1
  ctx.beginPath()
  ctx.moveTo(-cell * 0.06, -cell * 0.16)
  ctx.lineTo(-cell * 0.06, cell * 0.02)
  ctx.moveTo(cell * 0.06, -cell * 0.16)
  ctx.lineTo(cell * 0.06, cell * 0.02)
  ctx.stroke()
}

function drawBeacon(ctx: CanvasRenderingContext2D, cell: number, time: number, color: string): void {
  ctx.fillStyle = '#3d4450'
  roundRect(ctx, -cell * 0.08, -cell * 0.04, cell * 0.16, cell * 0.16, 3)
  ctx.fill()
  outline(ctx, 1.5)
  ctx.fillStyle = color
  ctx.globalAlpha = 0.55 + Math.sin(time * 6) * 0.3
  ctx.beginPath()
  ctx.arc(0, -cell * 0.12, cell * 0.07, 0, Math.PI * 2)
  ctx.fill()
  ctx.globalAlpha = 1
  outline(ctx, 1.4)
}

function drawVent(ctx: CanvasRenderingContext2D, cell: number, time: number): void {
  ctx.fillStyle = '#8eabc4'
  roundRect(ctx, -cell * 0.12, -cell * 0.06, cell * 0.24, cell * 0.14, 3)
  ctx.fill()
  outline(ctx, 1.5)
  ctx.fillStyle = `rgba(210, 240, 255, ${0.35 + Math.sin(time * 5) * 0.15})`
  ctx.beginPath()
  ctx.ellipse(0, -cell * 0.16, cell * 0.08, cell * 0.12, 0, 0, Math.PI * 2)
  ctx.fill()
}

function drawRadar(ctx: CanvasRenderingContext2D, cell: number, time: number): void {
  ctx.strokeStyle = '#d5deea'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, cell * 0.13, time, time + 4.2)
  ctx.stroke()
  ctx.fillStyle = '#f5c542'
  ctx.fillRect(-2, -cell * 0.2, 4, cell * 0.18)
  outline(ctx, 1.3)
}

function roadNeighbors(roads: Set<string>, c: number, r: number): { n: boolean; e: boolean; s: boolean; w: boolean } {
  return {
    n: roads.has(cellKey(c, r - 1)),
    e: roads.has(cellKey(c + 1, r)),
    s: roads.has(cellKey(c, r + 1)),
    w: roads.has(cellKey(c - 1, r)),
  }
}

function chevronAngle(board: BoardState, c: number, r: number): number {
  for (const route of board.routes) {
    const index = route.findIndex((cell) => cell.c === c && cell.r === r)
    if (index >= 0 && index < route.length - 1) {
      const next = route[index + 1]!
      return Math.atan2(next.r - r, next.c - c)
    }
  }
  return 0
}

export function drawRoads(ctx: CanvasRenderingContext2D, board: BoardState, chapter: ChapterDef, originX: number, originY: number, cell: number, time: number): void {
  const biome = biomeOf(chapter)
  const roads = roadKeys(board)
  for (const key of roads) {
    const [c, r] = key.split(',').map(Number) as [number, number]
    const x = originX + c * cell
    const y = originY + r * cell
    const link = roadNeighbors(roads, c, r)
    const inset = cell * 0.14
    ctx.fillStyle = 'rgba(20, 16, 12, 0.28)'
    roundRect(ctx, x + 3, y + 5, cell - 5, cell - 5, 9)
    ctx.fill()
    ctx.fillStyle = biome.roadEdge
    roundRect(ctx, x + 1, y + 2, cell - 3, cell - 4, 9)
    ctx.fill()
    ctx.fillStyle = biome.road
    const left = link.w ? x : x + inset
    const right = link.e ? x + cell : x + cell - inset
    const top = link.n ? y : y + inset
    const bot = link.s ? y + cell : y + cell - inset
    ctx.fillRect(left, y + inset * 0.62, right - left, cell - inset * 1.24)
    ctx.fillRect(x + inset * 0.62, top, cell - inset * 1.24, bot - top)
    ctx.fillStyle = shade(biome.road, 18)
    ctx.globalAlpha = 0.35
    ctx.fillRect(left, y + inset * 0.62, right - left, 3)
    ctx.globalAlpha = 1
    ctx.fillStyle = biome.curb
    if (!link.n) {
      roundRect(ctx, x + inset * 0.7, y + inset * 0.42, cell - inset * 1.4, 4, 2)
      ctx.fill()
    }
    if (!link.s) {
      roundRect(ctx, x + inset * 0.7, y + cell - inset * 0.7, cell - inset * 1.4, 4, 2)
      ctx.fill()
    }
    if (!link.w) {
      roundRect(ctx, x + inset * 0.42, y + inset * 0.7, 4, cell - inset * 1.4, 2)
      ctx.fill()
    }
    if (!link.e) {
      roundRect(ctx, x + cell - inset * 0.7, y + inset * 0.7, 4, cell - inset * 1.4, 2)
      ctx.fill()
    }
    ctx.fillStyle = biome.glow
    ctx.globalAlpha = 0.5 + Math.sin(time * 5 + c * 0.7 + r) * 0.22
    if (link.e || link.w) {
      ctx.fillRect(x + 5, y + cell * 0.2, cell - 10, 2.2)
      ctx.fillRect(x + 5, y + cell * 0.76, cell - 10, 2.2)
    }
    if (link.n || link.s) {
      ctx.fillRect(x + cell * 0.2, y + 5, 2.2, cell - 10)
      ctx.fillRect(x + cell * 0.76, y + 5, 2.2, cell - 10)
    }
    ctx.globalAlpha = 1
    const angle = chevronAngle(board, c, r)
    const flow = ((time * 1.4 + c * 0.35 + r * 0.2) % 1) * cell * 0.12
    ctx.save()
    ctx.translate(x + cell * 0.5, y + cell * 0.5)
    ctx.rotate(angle)
    ctx.fillStyle = 'rgba(255,255,255,0.72)'
    ctx.beginPath()
    ctx.moveTo(cell * 0.14 + flow * 0.2, 0)
    ctx.lineTo(-cell * 0.07 + flow * 0.2, -cell * 0.09)
    ctx.lineTo(-cell * 0.02 + flow * 0.2, 0)
    ctx.lineTo(-cell * 0.07 + flow * 0.2, cell * 0.09)
    ctx.closePath()
    ctx.fill()
    ctx.restore()
  }
}

export function drawPad(ctx: CanvasRenderingContext2D, chapter: ChapterDef, x: number, y: number, cell: number, selectable: boolean, time: number): void {
  const biome = biomeOf(chapter)
  ctx.fillStyle = 'rgba(20, 16, 12, 0.3)'
  roundRect(ctx, x + cell * 0.14, y + cell * 0.24, cell * 0.74, cell * 0.62, 9)
  ctx.fill()
  const grad = ctx.createLinearGradient(x, y, x, y + cell)
  grad.addColorStop(0, '#f7fbff')
  grad.addColorStop(0.42, biome.pad)
  grad.addColorStop(1, biome.padDark)
  ctx.fillStyle = grad
  roundRect(ctx, x + cell * 0.12, y + cell * 0.14, cell * 0.76, cell * 0.66, 9)
  ctx.fill()
  outline(ctx, 2.3)
  ctx.fillStyle = '#fff6d0'
  for (const [rx, ry] of [[0.24, 0.26], [0.76, 0.26], [0.24, 0.68], [0.76, 0.68]]) {
    ctx.beginPath()
    ctx.arc(x + cell * rx, y + cell * ry, 2.3, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1)
  }
  ctx.strokeStyle = selectable ? '#ffffff' : 'rgba(255,255,255,0.38)'
  ctx.lineWidth = selectable ? 3 : 1.6
  ctx.beginPath()
  ctx.arc(x + cell * 0.5, y + cell * 0.47, cell * (selectable ? 0.28 + Math.sin(time * 6) * 0.035 : 0.22), 0, Math.PI * 2)
  ctx.stroke()
  if (selectable) {
    ctx.strokeStyle = `rgba(255, 244, 180, ${0.45 + Math.sin(time * 7) * 0.25})`
    ctx.lineWidth = 2
    ctx.beginPath()
    ctx.arc(x + cell * 0.5, y + cell * 0.47, cell * (0.36 + Math.sin(time * 5) * 0.03), 0, Math.PI * 2)
    ctx.stroke()
  }
}

export function drawPortal(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, time: number): void {
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = 'rgba(20, 10, 40, 0.35)'
  ctx.beginPath()
  ctx.ellipse(0, cell * 0.2, cell * 0.34, cell * 0.12, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = '#5c4a78'
  ctx.beginPath()
  ctx.ellipse(0, cell * 0.08, cell * 0.36, cell * 0.16, 0, 0, Math.PI * 2)
  ctx.fill()
  outline(ctx, 2.2)
  for (let i = 0; i < 4; i += 1) {
    ctx.save()
    ctx.rotate(time * (1.2 + i * 0.45) + i * 0.7)
    ctx.strokeStyle = i % 2 ? '#f5d0fe' : '#a78bfa'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.ellipse(0, 0, cell * (0.3 - i * 0.045), cell * (0.18 - i * 0.028), 0.35, 0, Math.PI * 2)
    ctx.stroke()
    ctx.restore()
  }
  const core = ctx.createRadialGradient(0, 0, 2, 0, 0, cell * 0.24)
  core.addColorStop(0, '#ffffff')
  core.addColorStop(0.35, '#e879f9')
  core.addColorStop(1, 'rgba(88, 28, 135, 0.08)')
  ctx.fillStyle = core
  ctx.beginPath()
  ctx.arc(0, 0, cell * 0.22, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#1a120c'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.arc(0, 0, cell * 0.22, 0, Math.PI * 2)
  ctx.stroke()
  ctx.restore()
}

export function drawFortress(ctx: CanvasRenderingContext2D, x: number, y: number, cell: number, hp: number, maxHp: number, shield: number, shieldMax: number, time: number): void {
  const hurt = 1 - hp / Math.max(1, maxHp)
  const shieldHurt = 1 - shield / Math.max(1, shieldMax)
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = 'rgba(20, 16, 12, 0.32)'
  ctx.beginPath()
  ctx.ellipse(0, cell * 0.3, cell * 0.42, cell * 0.13, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = hurt > 0.45 ? '#b87432' : '#e0a024'
  roundRect(ctx, -cell * 0.4, -cell * 0.04, cell * 0.8, cell * 0.42, 8)
  ctx.fill()
  outline(ctx, 2.6)
  ctx.fillStyle = hurt > 0.45 ? '#d9a04a' : '#ffe08a'
  for (const bx of [-0.32, -0.12, 0.08, 0.28]) {
    roundRect(ctx, cell * bx, -cell * 0.16, cell * 0.12, cell * 0.14, 2)
    ctx.fill()
    outline(ctx, 1.5)
  }
  ctx.fillStyle = hurt > 0.2 ? '#f0c56a' : '#fff1b0'
  roundRect(ctx, -cell * 0.26, -cell * 0.38, cell * 0.52, cell * 0.36, 7)
  ctx.fill()
  outline(ctx, 2.4)
  ctx.fillStyle = '#3ee0d0'
  roundRect(ctx, -cell * 0.1, -cell * 0.28, cell * 0.2, cell * 0.12, 3)
  ctx.fill()
  outline(ctx, 1.4)
  ctx.strokeStyle = '#1a120c'
  ctx.lineWidth = 2
  ctx.beginPath()
  ctx.moveTo(0, -cell * 0.38)
  ctx.lineTo(0, -cell * 0.58)
  ctx.stroke()
  ctx.save()
  ctx.translate(0, -cell * 0.6)
  ctx.rotate(time * 1.8)
  ctx.strokeStyle = '#9ad0ff'
  ctx.lineWidth = 2.4
  ctx.beginPath()
  ctx.arc(0, 0, cell * 0.1, 0.2, 2.6)
  ctx.stroke()
  ctx.restore()
  ctx.fillStyle = '#ff5d73'
  ctx.beginPath()
  ctx.arc(0, -cell * 0.6, 3.2, 0, Math.PI * 2)
  ctx.fill()
  if (hurt > 0.18) {
    ctx.strokeStyle = '#5a3010'
    ctx.lineWidth = 1.6
    ctx.beginPath()
    ctx.moveTo(-cell * 0.16, 0.02 * cell)
    ctx.lineTo(-cell * 0.02, cell * 0.18)
    ctx.lineTo(cell * 0.08, cell * 0.08)
    ctx.stroke()
  }
  if (hurt > 0.5) {
    ctx.beginPath()
    ctx.moveTo(cell * 0.12, -cell * 0.02)
    ctx.lineTo(cell * 0.22, cell * 0.2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(40, 24, 12, 0.35)'
    ctx.beginPath()
    ctx.arc(cell * 0.18, cell * 0.12, cell * 0.06, 0, Math.PI * 2)
    ctx.fill()
  }
  if (shield > 0) {
    const alpha = 0.28 + Math.sin(time * 4) * 0.1 - shieldHurt * 0.12
    ctx.strokeStyle = `rgba(62, 224, 208, ${Math.max(0.18, 0.7 - shieldHurt * 0.35)})`
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.ellipse(0, -cell * 0.06, cell * 0.5, cell * 0.48, 0, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = `rgba(62, 224, 208, ${Math.max(0.06, alpha)})`
    ctx.fill()
    if (shieldHurt > 0.35) {
      ctx.strokeStyle = 'rgba(255,255,255,0.7)'
      ctx.beginPath()
      ctx.moveTo(-cell * 0.18, -cell * 0.28)
      ctx.lineTo(-cell * 0.04, -cell * 0.08)
      ctx.stroke()
    }
  }
  const barW = cell * 0.78
  ctx.fillStyle = '#1a120c'
  roundRect(ctx, -barW / 2, cell * 0.4, barW, 6, 2)
  ctx.fill()
  ctx.fillStyle = hp / maxHp > 0.35 ? '#5dffb1' : '#ff5d73'
  ctx.fillRect(-barW / 2 + 1, cell * 0.41, (barW - 2) * Math.max(0, hp / maxHp), 4)
  ctx.fillStyle = '#1a120c'
  ctx.fillRect(-barW / 2, cell * 0.48, barW, 4)
  ctx.fillStyle = '#7ad7ff'
  ctx.fillRect(-barW / 2, cell * 0.48, barW * Math.max(0, shield / Math.max(1, shieldMax)), 4)
  ctx.restore()
}

function starBits(ctx: CanvasRenderingContext2D, star: number, cell: number, color: string): void {
  if (star >= 2) {
    ctx.strokeStyle = color
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.34, 0, Math.PI * 2)
    ctx.stroke()
  }
  if (star >= 3) {
    ctx.fillStyle = '#fff4c2'
    ctx.beginPath()
    ctx.moveTo(0, -cell * 0.44)
    ctx.lineTo(cell * 0.07, -cell * 0.32)
    ctx.lineTo(-cell * 0.07, -cell * 0.32)
    ctx.closePath()
    ctx.fill()
    outline(ctx, 1.4)
  }
  if (star >= 4) {
    ctx.fillStyle = '#ffe08a'
    ctx.beginPath()
    ctx.moveTo(-cell * 0.12, -cell * 0.36)
    ctx.lineTo(0, -cell * 0.5)
    ctx.lineTo(cell * 0.12, -cell * 0.36)
    ctx.lineTo(cell * 0.07, -cell * 0.28)
    ctx.lineTo(-cell * 0.07, -cell * 0.28)
    ctx.closePath()
    ctx.fill()
    outline(ctx, 1.4)
  }
}

export function drawTowerSprite(ctx: CanvasRenderingContext2D, tower: SimTower, cell: number, time: number): void {
  const def = TOWERS[tower.defId]
  const recoil = tower.recoil * cell * 0.07
  const plate = tower.star >= 2
  ctx.save()
  ctx.fillStyle = 'rgba(20, 16, 12, 0.3)'
  ctx.beginPath()
  ctx.ellipse(2, cell * 0.24, cell * 0.3, cell * 0.11, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.translate(-Math.cos(tower.angle) * recoil, -Math.sin(tower.angle) * recoil)
  ctx.fillStyle = plate ? '#6d7a8c' : '#5c6778'
  roundRect(ctx, -cell * 0.34, -cell * 0.12, cell * 0.68, cell * 0.4, 8)
  ctx.fill()
  outline(ctx, 2.4)
  if (tower.star >= 2) {
    ctx.fillStyle = '#8b97a8'
    roundRect(ctx, -cell * 0.22, -cell * 0.02, cell * 0.44, cell * 0.1, 3)
    ctx.fill()
  }
  starBits(ctx, tower.star, cell, def.color)
  ctx.rotate(tower.angle)
  drawTurretHead(ctx, tower.defId, cell, tower.star, time, tower.recoil)
  if (tower.recoil > 0.45) {
    ctx.fillStyle = '#fff4b0'
    ctx.beginPath()
    ctx.moveTo(cell * 0.42, 0)
    ctx.lineTo(cell * 0.28, -cell * 0.08 * tower.recoil)
    ctx.lineTo(cell * 0.34, 0)
    ctx.lineTo(cell * 0.28, cell * 0.08 * tower.recoil)
    ctx.closePath()
    ctx.fill()
  }
  ctx.restore()
}

function drawTurretHead(ctx: CanvasRenderingContext2D, id: TowerId, cell: number, star: number, time: number, recoil: number): void {
  const dual = star >= 3
  if (id === 'valkyrie') {
    ctx.fillStyle = '#3ee0d0'
    roundRect(ctx, -cell * 0.14, -cell * 0.14, cell * 0.28, cell * 0.28, 7)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#e8fffb'
    ctx.fillRect(cell * 0.1, dual ? -cell * 0.1 : -cell * 0.04, cell * 0.38, cell * 0.08)
    outline(ctx, 1.3)
    if (dual) {
      ctx.fillRect(cell * 0.08, cell * 0.03, cell * 0.32, cell * 0.07)
      outline(ctx, 1.3)
    }
    ctx.fillStyle = '#1a120c'
    ctx.beginPath()
    ctx.arc(-cell * 0.02, 0, cell * 0.04, 0, Math.PI * 2)
    ctx.fill()
  } else if (id === 'prism') {
    ctx.save()
    ctx.rotate(time * 2.2)
    ctx.fillStyle = '#d56bff'
    ctx.beginPath()
    ctx.moveTo(0, -cell * 0.18)
    ctx.lineTo(cell * 0.16, 0)
    ctx.lineTo(0, cell * 0.18)
    ctx.lineTo(-cell * 0.16, 0)
    ctx.closePath()
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#f5d0fe'
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.05, 0, Math.PI * 2)
    ctx.fill()
    ctx.restore()
    ctx.fillStyle = '#f5d0fe'
    ctx.fillRect(cell * 0.12, -2.4, cell * 0.22, 4.8)
    outline(ctx, 1.2)
  } else if (id === 'mortar') {
    ctx.rotate(-0.62)
    ctx.fillStyle = '#f5b942'
    roundRect(ctx, -cell * 0.12, -cell * 0.13, cell * 0.46, cell * 0.26, 8)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#5a3a12'
    ctx.beginPath()
    ctx.arc(cell * 0.24, 0, cell * 0.07, 0, Math.PI * 2)
    ctx.fill()
    if (recoil > 0.4) {
      ctx.fillStyle = 'rgba(255,255,255,0.75)'
      ctx.beginPath()
      ctx.arc(cell * 0.34, 0, cell * 0.09, 0, Math.PI * 2)
      ctx.fill()
    }
  } else if (id === 'arc') {
    ctx.strokeStyle = '#e9d5ff'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.18, time * 6, time * 6 + 4.2)
    ctx.stroke()
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.11, -time * 5, -time * 5 + 4.2)
    ctx.stroke()
    ctx.fillStyle = '#b388ff'
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.08, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.6)
    if (star >= 3) {
      ctx.strokeStyle = '#f5d0fe'
      ctx.beginPath()
      ctx.arc(0, 0, cell * 0.24, time * 4, time * 4 + 3)
      ctx.stroke()
    }
  } else if (id === 'cryo') {
    ctx.save()
    ctx.rotate(time * 8)
    ctx.fillStyle = '#8be9ff'
    for (let i = 0; i < (star >= 3 ? 4 : 3); i += 1) {
      ctx.rotate((Math.PI * 2) / (star >= 3 ? 4 : 3))
      roundRect(ctx, 0, -2.4, cell * 0.2, 4.8, 2)
      ctx.fill()
      outline(ctx, 1.2)
    }
    ctx.restore()
    ctx.fillStyle = '#e0f7ff'
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.08, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.6)
  } else if (id === 'skyhawk') {
    ctx.fillStyle = '#ffd27a'
    ctx.fillRect(0, -cell * 0.08, cell * 0.48, cell * 0.055)
    ctx.fillRect(0, cell * 0.025, cell * 0.48, cell * 0.055)
    outline(ctx, 1.5)
    ctx.fillStyle = '#fff6d0'
    ctx.fillRect(cell * 0.44, -cell * 0.09, cell * 0.07, cell * 0.18)
    outline(ctx, 1.3)
    ctx.fillStyle = '#3d4450'
    roundRect(ctx, -cell * 0.1, -cell * 0.1, cell * 0.2, cell * 0.2, 4)
    ctx.fill()
    outline(ctx, 1.6)
  } else if (id === 'dronebay') {
    ctx.fillStyle = '#5dffb1'
    roundRect(ctx, -cell * 0.16, -cell * 0.12, cell * 0.32, cell * 0.24, 5)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#1a120c'
    ctx.fillRect(-cell * 0.08, -cell * 0.02, cell * 0.16, cell * 0.06)
    const drones = star >= 3 ? 3 : 2
    for (let i = 0; i < drones; i += 1) {
      const a = time * 3 + (i * Math.PI * 2) / drones
      ctx.fillStyle = '#d9fff0'
      ctx.beginPath()
      ctx.ellipse(Math.cos(a) * cell * 0.24, Math.sin(a) * cell * 0.18, cell * 0.08, cell * 0.045, a, 0, Math.PI * 2)
      ctx.fill()
      outline(ctx, 1.2)
    }
  } else if (id === 'mechguard') {
    ctx.fillStyle = '#ffb347'
    roundRect(ctx, -cell * 0.18, -cell * 0.14, cell * 0.36, cell * 0.28, 4)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#5a3a12'
    ctx.fillRect(-cell * 0.07, -cell * 0.05, cell * 0.14, cell * 0.12)
    ctx.fillStyle = '#ffe08a'
    ctx.fillRect(cell * 0.08, -cell * 0.08, cell * 0.08, cell * 0.06)
    if (star >= 3) {
      ctx.fillStyle = '#ffb347'
      roundRect(ctx, cell * 0.16, -cell * 0.1, cell * 0.12, cell * 0.2, 3)
      ctx.fill()
      outline(ctx, 1.4)
    }
  } else if (id === 'relay') {
    ctx.save()
    ctx.rotate(time * 1.6)
    ctx.strokeStyle = '#9ad0ff'
    ctx.lineWidth = 3.2
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.18, 0.2, 2.5)
    ctx.stroke()
    ctx.restore()
    ctx.fillStyle = '#d7ecff'
    ctx.fillRect(-2.2, -cell * 0.22, 4.4, cell * 0.18)
    outline(ctx, 1.3)
    ctx.fillStyle = '#3b82c4'
    ctx.beginPath()
    ctx.arc(0, 0, cell * 0.06, 0, Math.PI * 2)
    ctx.fill()
  } else {
    ctx.fillStyle = '#ff7a59'
    roundRect(ctx, -cell * 0.12, -cell * 0.12, cell * 0.24, cell * 0.24, 5)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#ffd0a8'
    ctx.fillRect(cell * 0.08, -cell * 0.09, cell * 0.24, cell * 0.06)
    ctx.fillRect(cell * 0.08, cell * 0.03, cell * 0.24, cell * 0.06)
    outline(ctx, 1.3)
    ctx.fillStyle = '#ffb347'
    ctx.beginPath()
    ctx.arc(cell * 0.34, -cell * 0.06, 2.4, 0, Math.PI * 2)
    ctx.arc(cell * 0.34, cell * 0.06, 2.4, 0, Math.PI * 2)
    ctx.fill()
  }
}

export function drawHeroSprite(ctx: CanvasRenderingContext2D, heroId: HeroId, x: number, y: number, cell: number, angle: number, time: number): void {
  const hero = HEROES[heroId]
  const bob = Math.sin(time * 4) * 1.6
  ctx.save()
  ctx.translate(x, y + bob)
  ctx.fillStyle = 'rgba(20, 16, 12, 0.28)'
  ctx.beginPath()
  ctx.ellipse(0, cell * 0.22, cell * 0.18, cell * 0.07, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = hero.color
  roundRect(ctx, -cell * 0.14, -cell * 0.02, cell * 0.28, cell * 0.24, 6)
  ctx.fill()
  outline(ctx, 2)
  ctx.fillStyle = '#ffe7c2'
  ctx.beginPath()
  ctx.arc(0, -cell * 0.14, cell * 0.11, 0, Math.PI * 2)
  ctx.fill()
  outline(ctx, 2)
  ctx.fillStyle = heroId === 'jax' ? '#f5b942' : heroId === 'nova' ? '#3ee0d0' : '#d56bff'
  ctx.beginPath()
  ctx.arc(0, -cell * 0.18, cell * 0.12, Math.PI, Math.PI * 2)
  ctx.fill()
  outline(ctx, 1.6)
  if (heroId === 'jax') {
    ctx.fillStyle = '#ffe08a'
    roundRect(ctx, -cell * 0.24, -cell * 0.02, cell * 0.1, cell * 0.16, 3)
    ctx.fill()
    outline(ctx, 1.4)
  }
  if (heroId === 'nova') {
    ctx.fillStyle = '#134e4a'
    ctx.fillRect(-cell * 0.08, -cell * 0.16, cell * 0.16, cell * 0.05)
  }
  if (heroId === 'volt') {
    ctx.fillStyle = '#f5d0fe'
    ctx.beginPath()
    ctx.arc(cell * 0.16, -cell * 0.02, cell * 0.06, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.3)
  }
  ctx.rotate(angle)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(cell * 0.04, -2.2, cell * 0.22, 4.4)
  outline(ctx, 1.2)
  ctx.restore()
}

export function drawEnemySprite(ctx: CanvasRenderingContext2D, enemy: SimEnemy, cell: number, time: number, face: number): void {
  if (!enemy.alive && enemy.hitFlash <= 0) return
  const def = ENEMIES[enemy.kind]
  const rad = Math.max(11, enemy.radius * cell * 1.42)
  const walk = Math.sin(time * (enemy.kind === 'sprinter' ? 14 : 8) + enemy.id)
  ctx.save()
  ctx.globalAlpha = enemy.alive ? 1 : 0.28
  ctx.fillStyle = 'rgba(20, 16, 12, 0.28)'
  ctx.beginPath()
  ctx.ellipse(enemy.x, enemy.y + (enemy.air ? cell * 0.26 : rad * 0.7), rad * (enemy.air ? 1 : 0.95), rad * 0.28, 0, 0, Math.PI * 2)
  ctx.fill()
  ctx.translate(enemy.x, enemy.y - (enemy.air ? cell * 0.18 + Math.sin(time * 6 + enemy.id) * 2.4 : 0))
  ctx.rotate(face)
  const flash = enemy.hitFlash > 0
  ctx.fillStyle = flash ? '#ffffff' : def.color
  if (enemy.kind === 'bruiser' || enemy.kind === 'midboss' || enemy.kind === 'finalboss') {
    roundRect(ctx, -rad * 1.2, -rad * 0.72, rad * 2.4, rad * 1.35, 6)
    ctx.fill()
    outline(ctx, 2.3)
    ctx.fillStyle = '#2a2118'
    ctx.fillRect(-rad * 1.25, rad * 0.42, rad * 2.5, rad * 0.3)
    ctx.fillStyle = '#1a120c'
    for (const wx of [-0.7, 0, 0.7]) {
      ctx.beginPath()
      ctx.arc(rad * wx, rad * 0.58, rad * 0.16, 0, Math.PI * 2)
      ctx.fill()
    }
    ctx.fillStyle = flash ? '#ffffff' : '#ffe08a'
    roundRect(ctx, -rad * 0.35, -rad * 0.95, rad * 0.9, rad * 0.5, 4)
    ctx.fill()
    outline(ctx, 1.6)
    if (enemy.kind !== 'bruiser') {
      ctx.fillStyle = '#fb7185'
      ctx.beginPath()
      ctx.arc(0, -rad * 0.1, rad * 0.26, 0, Math.PI * 2)
      ctx.fill()
      outline(ctx, 1.5)
      ctx.fillStyle = '#fff'
      ctx.beginPath()
      ctx.arc(0, -rad * 0.1, rad * 0.1, 0, Math.PI * 2)
      ctx.fill()
      if (enemy.kind === 'finalboss') {
        ctx.fillStyle = '#f5d0fe'
        ctx.beginPath()
        ctx.moveTo(-rad * 0.9, -rad * 0.7)
        ctx.lineTo(-rad * 0.4, -rad * 1.25)
        ctx.lineTo(-rad * 0.15, -rad * 0.7)
        ctx.closePath()
        ctx.fill()
        outline(ctx, 1.5)
        ctx.beginPath()
        ctx.moveTo(rad * 0.9, -rad * 0.7)
        ctx.lineTo(rad * 0.4, -rad * 1.25)
        ctx.lineTo(rad * 0.15, -rad * 0.7)
        ctx.closePath()
        ctx.fill()
        outline(ctx, 1.5)
      }
    }
  } else if (enemy.kind === 'sprinter') {
    ctx.beginPath()
    ctx.moveTo(rad * 1.25, 0)
    ctx.lineTo(-rad * 0.85, -rad * 0.58)
    ctx.lineTo(-rad * 0.85, rad * 0.58)
    ctx.closePath()
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#134e4a'
    ctx.beginPath()
    ctx.arc(-rad * 0.45, rad * 0.48, rad * 0.22, 0, Math.PI * 2)
    ctx.arc(rad * 0.15, rad * 0.5, rad * 0.22, 0, Math.PI * 2)
    ctx.arc(rad * 0.55, rad * 0.42, rad * 0.18, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = '#e8fffb'
    ctx.beginPath()
    ctx.arc(rad * 0.35, -rad * 0.08, rad * 0.16, 0, Math.PI * 2)
    ctx.fill()
  } else if (enemy.kind === 'drone' || enemy.kind === 'interceptor') {
    ctx.beginPath()
    ctx.moveTo(rad * 1.35, 0)
    ctx.lineTo(-rad * 0.2, -rad * (enemy.kind === 'interceptor' ? 1.05 : 0.85))
    ctx.lineTo(-rad * 0.95, 0)
    ctx.lineTo(-rad * 0.2, rad * (enemy.kind === 'interceptor' ? 1.05 : 0.85))
    ctx.closePath()
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#e0f2fe'
    ctx.beginPath()
    ctx.arc(rad * 0.22, 0, rad * 0.22, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.3)
    ctx.strokeStyle = '#1a120c'
    ctx.lineWidth = 1.4
    ctx.beginPath()
    ctx.moveTo(-rad * 0.1, -rad * 0.2)
    ctx.lineTo(-rad * 0.7, -rad * 0.7)
    ctx.moveTo(-rad * 0.1, rad * 0.2)
    ctx.lineTo(-rad * 0.7, rad * 0.7)
    ctx.stroke()
  } else if (enemy.kind === 'splitter' || enemy.kind === 'shard') {
    ctx.beginPath()
    ctx.moveTo(0, -rad)
    ctx.lineTo(rad * 0.95, 0)
    ctx.lineTo(0, rad)
    ctx.lineTo(-rad * 0.95, 0)
    ctx.closePath()
    ctx.fill()
    outline(ctx, 2)
    ctx.strokeStyle = '#1a120c'
    ctx.beginPath()
    ctx.moveTo(0, -rad * 0.7)
    ctx.lineTo(0, rad * 0.7)
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.beginPath()
    ctx.arc(0, 0, rad * 0.22, 0, Math.PI * 2)
    ctx.fill()
  } else if (enemy.kind === 'shieldbot') {
    roundRect(ctx, -rad * 0.75, -rad * 0.8, rad * 1.5, rad * 1.5, 6)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#efe4ff'
    ctx.beginPath()
    ctx.arc(0, -rad * 0.28, rad * 0.32, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.4)
    ctx.fillStyle = '#1a120c'
    ctx.fillRect(-rad * 0.16, -rad * 0.32, 2.2, 2.2)
    ctx.fillRect(rad * 0.08, -rad * 0.32, 2.2, 2.2)
  } else {
    ctx.fillStyle = flash ? '#ffffff' : '#6b4226'
    ctx.fillRect(-rad * 0.42, rad * 0.35 + walk * 1.4, rad * 0.28, rad * 0.45)
    ctx.fillRect(rad * 0.14, rad * 0.35 - walk * 1.4, rad * 0.28, rad * 0.45)
    ctx.fillStyle = flash ? '#ffffff' : def.color
    roundRect(ctx, -rad * 0.72, -rad * 0.55, rad * 1.44, rad * 1.15, 6)
    ctx.fill()
    outline(ctx, 2)
    ctx.fillStyle = '#fff1c9'
    ctx.beginPath()
    ctx.arc(0, -rad * 0.42, rad * 0.4, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.5)
    ctx.fillStyle = '#1a120c'
    ctx.fillRect(-rad * 0.18, -rad * 0.48, 2.2, 2.2)
    ctx.fillRect(rad * 0.1, -rad * 0.48, 2.2, 2.2)
    ctx.fillStyle = '#c9843a'
    ctx.fillRect(-rad * 0.22, -rad * 0.08, rad * 0.44, rad * 0.16)
  }
  if (enemy.shield > 0 || enemy.kind === 'shieldbot') {
    ctx.strokeStyle = 'rgba(196, 181, 253, 0.95)'
    ctx.lineWidth = 2.4
    ctx.beginPath()
    ctx.arc(0, 0, rad + 6, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = 'rgba(196, 181, 253, 0.16)'
    ctx.fill()
  }
  if (enemy.telegraph > 0) {
    ctx.strokeStyle = '#fb7185'
    ctx.lineWidth = 2.4
    ctx.setLineDash([5, 4])
    ctx.beginPath()
    ctx.arc(0, 0, rad + 12 + Math.sin(time * 10) * 3, 0, Math.PI * 2)
    ctx.stroke()
    ctx.setLineDash([])
    ctx.strokeStyle = 'rgba(251, 113, 133, 0.45)'
    ctx.beginPath()
    ctx.arc(0, 0, rad + 20 + Math.sin(time * 8) * 4, 0, Math.PI * 2)
    ctx.stroke()
  }
  ctx.restore()
  const w = rad * 2.15
  const barY = enemy.y - rad - (enemy.air ? cell * 0.3 : 12)
  ctx.fillStyle = '#1a120c'
  ctx.fillRect(enemy.x - w / 2, barY, w, 5)
  ctx.fillStyle = enemy.hp / enemy.maxHp > 0.35 ? '#5dffb1' : '#ff5d73'
  ctx.fillRect(enemy.x - w / 2, barY, w * Math.max(0, enemy.hp / enemy.maxHp), 5)
}

export function drawProjectileSprite(ctx: CanvasRenderingContext2D, shot: SimProjectile): void {
  if (shot.kind === 'shell') {
    const t = 1 - Math.min(1, Math.hypot(shot.tx - shot.x, shot.ty - shot.y) / 90)
    ctx.fillStyle = 'rgba(20, 16, 12, 0.28)'
    ctx.beginPath()
    ctx.ellipse(shot.x, shot.ty, 7, 3.2, 0, 0, Math.PI * 2)
    ctx.fill()
    ctx.fillStyle = shot.color
    ctx.beginPath()
    ctx.arc(shot.x, shot.y - Math.sin(t * Math.PI) * 20, 5.5, 0, Math.PI * 2)
    ctx.fill()
    outline(ctx, 1.6)
    return
  }
  const ang = Math.atan2(shot.ty - shot.y, shot.tx - shot.x)
  ctx.strokeStyle = shot.color
  ctx.globalAlpha = 0.55
  ctx.lineWidth = shot.kind === 'rail' ? 3 : 2.4
  ctx.beginPath()
  ctx.moveTo(shot.x - Math.cos(ang) * 14, shot.y - Math.sin(ang) * 14)
  ctx.lineTo(shot.x, shot.y)
  ctx.stroke()
  ctx.globalAlpha = 1
  ctx.fillStyle = shot.color
  ctx.beginPath()
  if (shot.kind === 'rail') ctx.ellipse(shot.x, shot.y, 11, 3, ang, 0, Math.PI * 2)
  else if (shot.kind === 'drone') ctx.ellipse(shot.x, shot.y, 7, 4, ang, 0, Math.PI * 2)
  else ctx.arc(shot.x, shot.y, 5.6, 0, Math.PI * 2)
  ctx.fill()
  outline(ctx, 1.5)
}

export function drawBurst(ctx: CanvasRenderingContext2D, fx: GameSim['fx'][number], time: number): void {
  ctx.save()
  ctx.globalAlpha = Math.max(0, Math.min(1, fx.life * 2.2))
  ctx.strokeStyle = fx.color
  ctx.fillStyle = fx.color
  if ((fx.kind === 'beam' || fx.kind === 'lightning') && fx.x2 !== undefined && fx.y2 !== undefined) {
    if (fx.kind === 'beam') {
      const dx = fx.x2 - fx.x
      const dy = fx.y2 - fx.y
      const len = Math.hypot(dx, dy) || 1
      const nx = (-dy / len) * 5
      const ny = (dx / len) * 5
      ctx.globalAlpha *= 0.4
      ctx.beginPath()
      ctx.moveTo(fx.x + nx, fx.y + ny)
      ctx.lineTo(fx.x2, fx.y2)
      ctx.lineTo(fx.x - nx, fx.y - ny)
      ctx.closePath()
      ctx.fill()
      ctx.globalAlpha = Math.max(0, Math.min(1, fx.life * 2.2))
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.4
      ctx.beginPath()
      ctx.moveTo(fx.x, fx.y)
      ctx.lineTo(fx.x2, fx.y2)
      ctx.stroke()
      ctx.fillStyle = '#fff'
      for (let i = 0; i < 4; i += 1) {
        const a = time * 10 + i
        ctx.beginPath()
        ctx.arc(fx.x2 + Math.cos(a) * 5, fx.y2 + Math.sin(a) * 5, 1.8, 0, Math.PI * 2)
        ctx.fill()
      }
    } else {
      ctx.lineWidth = 8
      ctx.globalAlpha *= 0.4
      ctx.beginPath()
      ctx.moveTo(fx.x, fx.y)
      ctx.lineTo(fx.x2, fx.y2)
      ctx.stroke()
      ctx.globalAlpha = Math.max(0, Math.min(1, fx.life * 2.2))
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 2.2
      ctx.beginPath()
      ctx.moveTo(fx.x, fx.y)
      const segs = 6
      for (let i = 1; i < segs; i += 1) {
        const px = fx.x + ((fx.x2 - fx.x) * i) / segs + Math.sin(time * 42 + i * 2) * 7
        const py = fx.y + ((fx.y2 - fx.y) * i) / segs + Math.cos(time * 38 + i) * 7
        ctx.lineTo(px, py)
      }
      ctx.lineTo(fx.x2, fx.y2)
      ctx.stroke()
    }
  } else if (fx.kind === 'cone' && fx.angle !== undefined) {
    const frost = fx.color.includes('8be9') || fx.color.includes('8be')
    ctx.beginPath()
    ctx.moveTo(fx.x, fx.y)
    ctx.arc(fx.x, fx.y, fx.radius, fx.angle - 0.55, fx.angle + 0.55)
    ctx.closePath()
    ctx.globalAlpha = 0.3
    ctx.fill()
    ctx.globalAlpha = 0.9
    for (let i = 0; i < 6; i += 1) {
      const a = fx.angle + (i - 2.5) * 0.16
      ctx.strokeStyle = frost ? '#e0f7ff' : i % 2 ? '#ffd27a' : '#ff7a59'
      ctx.lineWidth = frost ? 2 : 3
      ctx.beginPath()
      ctx.moveTo(fx.x, fx.y)
      ctx.quadraticCurveTo(
        fx.x + Math.cos(a) * fx.radius * 0.45,
        fx.y + Math.sin(a) * fx.radius * 0.45 + (frost ? 2 : -4),
        fx.x + Math.cos(a) * fx.radius,
        fx.y + Math.sin(a) * fx.radius,
      )
      ctx.stroke()
    }
  } else if (fx.kind === 'smoke') {
    ctx.globalAlpha = Math.max(0, fx.life * 0.9)
    for (let i = 0; i < 3; i += 1) {
      ctx.fillStyle = i === 1 ? 'rgba(210,210,210,0.75)' : 'rgba(240,240,240,0.7)'
      ctx.beginPath()
      ctx.arc(fx.x + (i - 1) * 6, fx.y - (1 - fx.life) * 14 - i * 3, fx.radius * (0.7 + i * 0.12) * (1.15 - fx.life), 0, Math.PI * 2)
      ctx.fill()
      ctx.strokeStyle = '#1a120c'
      ctx.lineWidth = 1.4
      ctx.stroke()
    }
  } else if (fx.kind === 'muzzle') {
    const rad = fx.radius * (0.7 + (1 - fx.life) * 0.6)
    ctx.fillStyle = '#fff4b0'
    ctx.beginPath()
    for (let i = 0; i < 8; i += 1) {
      const a = (Math.PI * 2 * i) / 8
      const rr = i % 2 === 0 ? rad : rad * 0.42
      const px = fx.x + Math.cos(a) * rr
      const py = fx.y + Math.sin(a) * rr
      if (i === 0) ctx.moveTo(px, py)
      else ctx.lineTo(px, py)
    }
    ctx.closePath()
    ctx.fill()
    ctx.strokeStyle = '#1a120c'
    ctx.lineWidth = 1.4
    ctx.stroke()
  } else {
    const rad = fx.radius * (1.15 - fx.life)
    ctx.lineWidth = 3
    ctx.beginPath()
    ctx.arc(fx.x, fx.y, rad, 0, Math.PI * 2)
    ctx.stroke()
    ctx.fillStyle = '#fff6d0'
    for (let i = 0; i < 6; i += 1) {
      const a = (Math.PI * 2 * i) / 6 + time * 2
      ctx.beginPath()
      ctx.moveTo(fx.x, fx.y)
      ctx.lineTo(fx.x + Math.cos(a) * rad, fx.y + Math.sin(a) * rad)
      ctx.stroke()
      ctx.beginPath()
      ctx.arc(fx.x + Math.cos(a) * rad * 0.7, fx.y + Math.sin(a) * rad * 0.7, 2.2, 0, Math.PI * 2)
      ctx.fill()
    }
  }
  ctx.restore()
}

export function isPerimeterEmpty(board: BoardState, c: number, r: number, roads: Set<string>, pads: Set<string>): boolean {
  if (roads.has(cellKey(c, r)) || pads.has(cellKey(c, r))) return false
  return c === 0 || r === 0 || c === board.cols - 1 || r === board.rows - 1
}
