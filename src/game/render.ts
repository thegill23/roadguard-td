import {
  drawAtmosphere,
  drawBurst,
  drawEnemySprite,
  drawFortress,
  drawHeroSprite,
  drawPad,
  drawPortal,
  drawProjectileSprite,
  drawProp,
  drawRoads,
  drawTerrainTile,
  drawTowerSprite,
  isPerimeterEmpty,
} from './art'
import { cellKey, padKeys, roadKeys } from './roads'
import type { GameSim } from './sim'
import type { ChapterDef } from './types'

export interface ViewLayout {
  cell: number
  originX: number
  originY: number
  width: number
  height: number
}

export function computeLayout(width: number, height: number, cols: number, rows: number): ViewLayout {
  const cell = Math.floor(Math.min(width / cols, height / rows))
  const boardW = cell * cols
  const boardH = cell * rows
  return {
    cell,
    originX: Math.floor((width - boardW) / 2),
    originY: Math.floor((height - boardH) / 2),
    width,
    height,
  }
}

export function screenToCell(layout: ViewLayout, x: number, y: number): { c: number; r: number } | null {
  const c = Math.floor((x - layout.originX) / layout.cell)
  const r = Math.floor((y - layout.originY) / layout.cell)
  if (c < 0 || r < 0) return null
  return { c, r }
}

export function renderGame(ctx: CanvasRenderingContext2D, sim: GameSim, chapter: ChapterDef, layout: ViewLayout, time: number): void {
  const { cell, originX, originY } = layout
  ctx.save()
  if (sim.shake > 0) {
    const kick = sim.shake * 9
    const dir = sim.time * 18
    ctx.translate(Math.sin(dir) * kick, Math.cos(dir * 0.7) * kick * 0.55)
  }
  ctx.clearRect(-20, -20, layout.width + 40, layout.height + 40)
  drawAtmosphere(ctx, chapter, layout.width, layout.height, time)

  const preview = sim.preview()
  const board = preview ?? sim.board
  drawBoard(ctx, board, chapter, layout, time, Boolean(preview), sim)
  if (!preview) drawBoardUnits(ctx, sim, layout, time)

  if (sim.draftPhase === 'road' && sim.selectedOffer) {
    ctx.save()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.setLineDash([6, 4])
    for (const added of sim.selectedOffer.added) {
      ctx.strokeRect(originX + added.c * cell + 3, originY + added.r * cell + 3, cell - 6, cell - 6)
    }
    ctx.restore()
  }

  const inspect = sim.towers.find((tower) => tower.id === sim.inspectId)
  if (inspect) {
    const stats = sim.towerStats(inspect)
    ctx.beginPath()
    ctx.arc(originX + inspect.x, originY + inspect.y, stats.range, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.8)'
    ctx.lineWidth = 2
    ctx.stroke()
    ctx.fillStyle = 'rgba(62, 224, 208, 0.12)'
    ctx.fill()
  }

  if (sim.aimingSkill && sim.aimingSkill !== 'overdrive') {
    ctx.beginPath()
    ctx.arc(originX + sim.aimX, originY + sim.aimY, cell * 1.7, 0, Math.PI * 2)
    ctx.strokeStyle = '#ffffff'
    ctx.setLineDash([5, 4])
    ctx.stroke()
    ctx.setLineDash([])
    ctx.fillStyle = 'rgba(255,255,255,0.14)'
    ctx.fill()
  }

  if (sim.barrier) {
    ctx.beginPath()
    ctx.arc(originX + sim.barrier.x, originY + sim.barrier.y, cell * 1.2, 0, Math.PI * 2)
    ctx.strokeStyle = '#f5b942'
    ctx.lineWidth = 4
    ctx.stroke()
  }

  ctx.restore()
}

function drawBoard(
  ctx: CanvasRenderingContext2D,
  board: GameSim['board'],
  chapter: ChapterDef,
  layout: ViewLayout,
  time: number,
  ghost: boolean,
  sim: GameSim,
): void {
  const { cell, originX, originY } = layout
  const roads = roadKeys(board)
  const pads = padKeys(board)
  ctx.save()
  if (ghost) ctx.globalAlpha = 0.5
  for (let r = 0; r < board.rows; r += 1) {
    for (let c = 0; c < board.cols; c += 1) {
      const x = originX + c * cell
      const y = originY + r * cell
      drawTerrainTile(ctx, chapter, c, r, x, y, cell, time, board.cols, board.rows)
      if (isPerimeterEmpty(board, c, r, roads, pads)) drawProp(ctx, chapter, c, r, x, y, cell, time)
    }
  }
  drawRoads(ctx, board, chapter, originX, originY, cell, time)
  const selecting = sim.draftPhase === 'place' || Boolean(sim.moveTowerId)
  for (const pad of board.pads) {
    const occupied = board.occupiedPads.has(cellKey(pad.c, pad.r))
    drawPad(ctx, chapter, originX + pad.c * cell, originY + pad.r * cell, cell, selecting && !occupied, time)
  }
  for (const portal of board.portals) {
    drawPortal(ctx, originX + (portal.c + 0.5) * cell, originY + (portal.r + 0.5) * cell, cell, time)
  }
  drawFortress(
    ctx,
    originX + (board.fortress.c + 0.5) * cell,
    originY + (board.fortress.r + 0.5) * cell,
    cell,
    sim.fortressHp,
    sim.fortressMax,
    sim.fortressShield,
    sim.fortressShieldMax,
    time,
  )
  ctx.restore()
}

function drawBoardUnits(ctx: CanvasRenderingContext2D, sim: GameSim, layout: ViewLayout, time: number): void {
  const { cell, originX, originY } = layout
  for (const tower of sim.towers) {
    if (tower.defId === 'relay') {
      for (const other of sim.towers) {
        if (other.id === tower.id) continue
        if (Math.hypot(other.c - tower.c, other.r - tower.r) <= 1.85) {
          ctx.strokeStyle = `rgba(154, 208, 255, ${0.4 + Math.sin(time * 5) * 0.2})`
          ctx.lineWidth = 2
          ctx.beginPath()
          ctx.moveTo(originX + tower.x, originY + tower.y)
          ctx.lineTo(originX + other.x, originY + other.y)
          ctx.stroke()
        }
      }
    }
    ctx.save()
    ctx.translate(originX + tower.x, originY + tower.y)
    drawTowerSprite(ctx, tower, cell, time)
    ctx.restore()
    ctx.fillStyle = '#fff7cc'
    ctx.strokeStyle = '#1a120c'
    ctx.lineWidth = 3
    ctx.font = `bold ${Math.max(9, cell * 0.18)}px Trebuchet MS`
    ctx.textAlign = 'center'
    ctx.strokeText(`${tower.star}★`, originX + tower.x, originY + tower.y + cell * 0.48)
    ctx.fillText(`${tower.star}★`, originX + tower.x, originY + tower.y + cell * 0.48)
  }

  drawHeroSprite(
    ctx,
    sim.config.loadout.hero,
    originX + (sim.board.fortress.c + 0.5) * cell,
    originY + (sim.board.fortress.r - 0.72) * cell,
    cell,
    sim.heroAngle,
    time,
  )

  for (const enemy of sim.enemies) {
    const route = sim.board.routes[enemy.route] ?? []
    const next = route[enemy.waypoint]
    const face = next ? Math.atan2((next.r + 0.5) * cell - enemy.y, (next.c + 0.5) * cell - enemy.x) : 0
    drawEnemySprite(ctx, { ...enemy, x: originX + enemy.x, y: originY + enemy.y }, cell, time, face)
  }
  for (const shot of sim.projectiles) {
    drawProjectileSprite(ctx, { ...shot, x: originX + shot.x, y: originY + shot.y, tx: originX + shot.tx, ty: originY + shot.ty })
  }
  for (const fx of sim.fx) {
    drawBurst(ctx, { ...fx, x: originX + fx.x, y: originY + fx.y, x2: fx.x2 === undefined ? undefined : originX + fx.x2, y2: fx.y2 === undefined ? undefined : originY + fx.y2 }, time)
  }
  for (const orb of sim.xpOrbs) {
    ctx.fillStyle = '#7CFFB2'
    ctx.beginPath()
    ctx.arc(originX + orb.x, originY + orb.y, 6, 0, Math.PI * 2)
    ctx.fill()
    ctx.strokeStyle = '#1a120c'
    ctx.lineWidth = 1.6
    ctx.stroke()
    ctx.fillStyle = '#ffffff'
    ctx.beginPath()
    ctx.arc(originX + orb.x - 1.5, originY + orb.y - 1.5, 1.8, 0, Math.PI * 2)
    ctx.fill()
  }
  for (const text of sim.floats) {
    ctx.globalAlpha = Math.max(0, text.life * 1.6)
    ctx.fillStyle = text.crit ? '#ffe08a' : text.color
    ctx.font = `bold ${Math.max(text.crit ? 16 : 12, cell * (text.crit ? 0.34 : 0.28))}px Trebuchet MS`
    ctx.textAlign = 'center'
    ctx.strokeStyle = '#1a120c'
    ctx.lineWidth = 3
    const label = text.crit ? `${text.text}!` : text.text
    const ty = originY + text.y - (1 - text.life) * 18
    ctx.strokeText(label, originX + text.x, ty)
    ctx.fillText(label, originX + text.x, ty)
    ctx.globalAlpha = 1
  }
}

export function renderHomePreview(ctx: CanvasRenderingContext2D, width: number, height: number, time: number): void {
  const chapter = {
    id: 1,
    name: 'Sunridge Outpost',
    biome: 'Sunlit ridge',
    waves: 10,
    groundPct: 78,
    airPct: 22,
    classMix: { vanguard: 50, swift: 30, elemental: 20 },
    colors: { sky: '#7ec8ff', ground: '#7dcc55', groundAlt: '#68b846', road: '#6d7380', roadEdge: '#3d4450', pad: '#f4c453', accent: '#f0c14a', scenery: '#3f8a32' },
    map: { cols: 8, rows: 3, portals: [{ c: 0, r: 1 }], fortress: { c: 7, r: 1 }, paths: [], pads: [], scenery: [] },
  } satisfies ChapterDef
  drawAtmosphere(ctx, chapter, width, height, time)
  const cell = Math.floor(Math.min(width / 8, height / 3))
  const originX = Math.floor((width - cell * 8) / 2)
  const originY = Math.floor((height - cell * 3) / 2)
  const cols = Math.ceil(width / cell) + 1
  const rows = Math.ceil(height / cell) + 1
  for (let r = -1; r < rows; r += 1) {
    for (let c = -1; c < cols; c += 1) {
      drawTerrainTile(ctx, chapter, c, r, c * cell, r * cell, cell, time, cols, rows)
    }
  }
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 8; c += 1) drawTerrainTile(ctx, chapter, c, r, originX + c * cell, originY + r * cell, cell, time, 8, 3)
  }
  const fakeBoard = {
    cols: 8,
    rows: 3,
    portals: [{ c: 0, r: 1 }],
    fortress: { c: 7, r: 1 },
    routes: [[{ c: 0, r: 1 }, { c: 1, r: 1 }, { c: 2, r: 1 }, { c: 3, r: 1 }, { c: 4, r: 1 }, { c: 5, r: 1 }, { c: 6, r: 1 }, { c: 7, r: 1 }]],
    pads: [{ c: 2, r: 0 }, { c: 4, r: 2 }],
    occupiedPads: new Set<string>(),
  }
  const previewRoads = roadKeys(fakeBoard)
  const previewPads = padKeys(fakeBoard)
  for (let r = 0; r < 3; r += 1) {
    for (let c = 0; c < 8; c += 1) {
      if (isPerimeterEmpty(fakeBoard, c, r, previewRoads, previewPads)) {
        drawProp(ctx, chapter, c, r, originX + c * cell, originY + r * cell, cell, time)
      }
    }
  }
  drawRoads(ctx, fakeBoard, chapter, originX, originY, cell, time)
  drawPad(ctx, chapter, originX + 2 * cell, originY, cell, true, time)
  drawPad(ctx, chapter, originX + 4 * cell, originY + 2 * cell, cell, false, time)
  drawPortal(ctx, originX + cell * 0.5, originY + cell * 1.5, cell, time)
  drawFortress(ctx, originX + cell * 7.5, originY + cell * 1.5, cell, 100, 100, 40, 40, time)
  ctx.save()
  ctx.translate(originX + cell * 2.5, originY + cell * 0.5)
  drawTowerSprite(ctx, {
    id: 1, defId: 'valkyrie', star: 2, c: 2, r: 0, x: 0, y: 0, cooldown: 0, targeting: 'first', kills: 0, damageDone: 0, recoil: (Math.sin(time * 8) + 1) * 0.4, beamRamp: 0, beamTarget: 0, angle: 0.2,
  }, cell, time)
  ctx.restore()
  const ex = originX + cell * (1.4 + ((time * 0.6) % 4))
  drawEnemySprite(ctx, {
    id: 2, kind: 'sprinter', classId: 'swift', air: false, x: ex, y: originY + cell * 1.5, hp: 20, maxHp: 30, shield: 0, speed: 1, armor: 0, leak: 1, xp: 1, radius: 0.24, route: 0, waypoint: 1, progress: 0.2, slow: 0, stun: 0, burn: 0, burnDps: 0, alive: true, hitFlash: 0, phase: 1, telegraph: 0,
  }, cell, time, 0)
  drawEnemySprite(ctx, {
    id: 3, kind: 'grunt', classId: 'vanguard', air: false, x: originX + cell * (3.2 + ((time * 0.35) % 2.4)), y: originY + cell * 1.5, hp: 28, maxHp: 42, shield: 0, speed: 1, armor: 0, leak: 1, xp: 1, radius: 0.28, route: 0, waypoint: 1, progress: 0.4, slow: 0, stun: 0, burn: 0, burnDps: 0, alive: true, hitFlash: 0, phase: 1, telegraph: 0,
  }, cell, time, 0)
}
