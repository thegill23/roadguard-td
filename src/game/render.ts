import { ENEMIES, HEROES, TOWERS } from './catalog'
import { cellKey, roadKeys, type BoardState } from './roads'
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

function roundRect(ctx: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number): void {
  ctx.beginPath()
  ctx.moveTo(x + r, y)
  ctx.arcTo(x + w, y, x + w, y + h, r)
  ctx.arcTo(x + w, y + h, x, y + h, r)
  ctx.arcTo(x, y + h, x, y, r)
  ctx.arcTo(x, y, x + w, y, r)
  ctx.closePath()
}

export function renderGame(ctx: CanvasRenderingContext2D, sim: GameSim, chapter: ChapterDef, layout: ViewLayout, time: number): void {
  const { cell, originX, originY } = layout
  ctx.save()
  if (sim.shake > 0) {
    ctx.translate((Math.random() - 0.5) * 8 * sim.shake * 4, (Math.random() - 0.5) * 8 * sim.shake * 4)
  }
  ctx.clearRect(-20, -20, layout.width + 40, layout.height + 40)
  ctx.fillStyle = chapter.colors.groundAlt
  ctx.fillRect(0, 0, layout.width, layout.height)
  ctx.fillStyle = chapter.colors.sky
  ctx.globalAlpha = 0.18
  ctx.fillRect(0, 0, layout.width, layout.height)
  ctx.globalAlpha = 1

  const preview = sim.preview()
  drawBoard(ctx, sim.board, chapter, layout, false)
  if (preview) drawBoard(ctx, preview, chapter, layout, true)

  if (sim.draftPhase === 'road' && sim.selectedOffer) {
    ctx.save()
    ctx.strokeStyle = '#ffffff'
    ctx.lineWidth = 3
    ctx.setLineDash([6, 4])
    for (const added of sim.selectedOffer.added) {
      ctx.strokeRect(originX + added.c * cell + 3, originY + added.r * cell + 3, cell - 6, cell - 6)
    }
    for (const pad of sim.selectedOffer.pads) {
      ctx.strokeStyle = '#ffe08a'
      ctx.strokeRect(originX + pad.c * cell + 4, originY + pad.r * cell + 4, cell - 8, cell - 8)
    }
    ctx.restore()
  }

  if (sim.draftPhase === 'place' || sim.moveTowerId) {
    for (const pad of sim.board.pads) {
      if (sim.board.occupiedPads.has(cellKey(pad.c, pad.r))) continue
      const pulse = 0.55 + Math.sin(time * 6) * 0.25
      ctx.fillStyle = `rgba(255, 244, 180, ${pulse})`
      roundRect(ctx, originX + pad.c * cell + 4, originY + pad.r * cell + 4, cell - 8, cell - 8, 8)
      ctx.fill()
      ctx.strokeStyle = '#ffffff'
      ctx.lineWidth = 3
      ctx.stroke()
    }
  }

  for (const tower of sim.towers) drawTower(ctx, sim, tower, originX, originY, cell, time)
  drawHero(ctx, sim, originX, originY, cell)
  for (const enemy of sim.enemies) drawEnemy(ctx, enemy, originX, originY, cell)
  for (const shot of sim.projectiles) drawShot(ctx, shot, originX, originY)
  for (const fx of sim.fx) drawFx(ctx, fx, originX, originY)
  for (const text of sim.floats) {
    ctx.globalAlpha = Math.max(0, text.life * 1.6)
    ctx.fillStyle = text.color
    ctx.font = `bold ${Math.max(12, cell * 0.28)}px Trebuchet MS`
    ctx.textAlign = 'center'
    ctx.strokeStyle = '#081428'
    ctx.lineWidth = 3
    ctx.strokeText(text.text, originX + text.x, originY + text.y - (1 - text.life) * 18)
    ctx.fillText(text.text, originX + text.x, originY + text.y - (1 - text.life) * 18)
    ctx.globalAlpha = 1
  }

  const inspect = sim.towers.find((tower) => tower.id === sim.inspectId)
  if (inspect) {
    const stats = sim.towerStats(inspect)
    ctx.beginPath()
    ctx.arc(originX + inspect.x, originY + inspect.y, stats.range, 0, Math.PI * 2)
    ctx.strokeStyle = 'rgba(255,255,255,0.7)'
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
    ctx.fillStyle = 'rgba(255,255,255,0.12)'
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

function drawBoard(ctx: CanvasRenderingContext2D, board: BoardState, chapter: ChapterDef, layout: ViewLayout, ghost: boolean): void {
  const { cell, originX, originY } = layout
  const roads = roadKeys(board)
  ctx.save()
  if (ghost) ctx.globalAlpha = 0.45
  for (let r = 0; r < board.rows; r += 1) {
    for (let c = 0; c < board.cols; c += 1) {
      const x = originX + c * cell
      const y = originY + r * cell
      ctx.fillStyle = (c + r) % 2 === 0 ? chapter.colors.ground : chapter.colors.groundAlt
      ctx.fillRect(x, y, cell, cell)
      const key = cellKey(c, r)
      if (roads.has(key)) {
        ctx.fillStyle = chapter.colors.roadEdge
        roundRect(ctx, x + 3, y + 3, cell - 6, cell - 6, 8)
        ctx.fill()
        ctx.fillStyle = chapter.colors.road
        roundRect(ctx, x + 6, y + 6, cell - 12, cell - 12, 7)
        ctx.fill()
      }
    }
  }
  for (const pad of board.pads) {
    const x = originX + pad.c * cell
    const y = originY + pad.r * cell
    ctx.fillStyle = chapter.colors.pad
    roundRect(ctx, x + 7, y + 7, cell - 14, cell - 14, 8)
    ctx.fill()
    ctx.strokeStyle = '#0a1630'
    ctx.lineWidth = 2
    ctx.stroke()
  }
  for (const portal of board.portals) {
    const x = originX + (portal.c + 0.5) * cell
    const y = originY + (portal.r + 0.5) * cell
    ctx.beginPath()
    ctx.arc(x, y, cell * 0.32, 0, Math.PI * 2)
    ctx.fillStyle = '#7c3aed'
    ctx.fill()
    ctx.strokeStyle = '#f5d0fe'
    ctx.lineWidth = 3
    ctx.stroke()
  }
  const fx = originX + (board.fortress.c + 0.5) * cell
  const fy = originY + (board.fortress.r + 0.5) * cell
  ctx.fillStyle = '#f5b942'
  roundRect(ctx, fx - cell * 0.34, fy - cell * 0.34, cell * 0.68, cell * 0.68, 8)
  ctx.fill()
  ctx.strokeStyle = '#0a1630'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.restore()
}

function drawTower(ctx: CanvasRenderingContext2D, sim: GameSim, tower: GameSim['towers'][number], ox: number, oy: number, cell: number, time: number): void {
  const def = TOWERS[tower.defId]
  const x = ox + tower.x
  const y = oy + tower.y
  const recoil = tower.recoil * 3
  ctx.save()
  ctx.translate(x - Math.cos(tower.angle) * recoil, y - Math.sin(tower.angle) * recoil)
  ctx.fillStyle = '#0a1630'
  ctx.beginPath()
  ctx.arc(2, 3, cell * 0.28, 0, Math.PI * 2)
  ctx.fill()
  ctx.fillStyle = def.color
  ctx.beginPath()
  ctx.arc(0, 0, cell * (0.24 + tower.star * 0.02), 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#081428'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.rotate(tower.angle)
  ctx.fillStyle = '#f8fafc'
  ctx.fillRect(0, -3, cell * (0.28 + tower.star * 0.03), 6)
  ctx.restore()
  ctx.fillStyle = '#fff7cc'
  ctx.font = `bold ${Math.max(10, cell * 0.22)}px Trebuchet MS`
  ctx.textAlign = 'center'
  ctx.fillText(`${tower.star}★`, x, y + cell * 0.42)
  if (tower.defId === 'relay') {
    for (const other of sim.towers) {
      if (other.id === tower.id) continue
      if (Math.hypot(other.c - tower.c, other.r - tower.r) <= 1.85) {
        ctx.strokeStyle = `rgba(154, 208, 255, ${0.35 + Math.sin(time * 5) * 0.15})`
        ctx.lineWidth = 2
        ctx.beginPath()
        ctx.moveTo(x, y)
        ctx.lineTo(ox + other.x, oy + other.y)
        ctx.stroke()
      }
    }
  }
}

function drawHero(ctx: CanvasRenderingContext2D, sim: GameSim, ox: number, oy: number, cell: number): void {
  const hero = HEROES[sim.config.loadout.hero]
  const x = ox + (sim.board.fortress.c + 0.5) * cell
  const y = oy + (sim.board.fortress.r - 0.7) * cell
  ctx.save()
  ctx.translate(x, y)
  ctx.fillStyle = hero.color
  ctx.beginPath()
  ctx.arc(0, 0, cell * 0.22, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#081428'
  ctx.lineWidth = 3
  ctx.stroke()
  ctx.rotate(sim.heroAngle)
  ctx.fillStyle = '#fff'
  ctx.fillRect(0, -2, cell * 0.26, 4)
  ctx.restore()
}

function drawEnemy(ctx: CanvasRenderingContext2D, enemy: GameSim['enemies'][number], ox: number, oy: number, cell: number): void {
  if (!enemy.alive && enemy.hitFlash <= 0) return
  const def = ENEMIES[enemy.kind]
  const x = ox + enemy.x
  const y = oy + enemy.y - (enemy.air ? cell * 0.18 : 0)
  const rad = enemy.radius * cell
  ctx.save()
  ctx.globalAlpha = enemy.alive ? 1 : 0.3
  ctx.fillStyle = enemy.hitFlash > 0 ? '#ffffff' : def.color
  ctx.beginPath()
  if (enemy.air) {
    ctx.moveTo(x, y - rad)
    ctx.lineTo(x + rad, y + rad * 0.6)
    ctx.lineTo(x - rad, y + rad * 0.6)
    ctx.closePath()
  } else {
    ctx.arc(x, y, rad, 0, Math.PI * 2)
  }
  ctx.fill()
  ctx.strokeStyle = '#081428'
  ctx.lineWidth = 2
  ctx.stroke()
  if (enemy.shield > 0) {
    ctx.beginPath()
    ctx.arc(x, y, rad + 4, 0, Math.PI * 2)
    ctx.strokeStyle = '#c4b5fd'
    ctx.stroke()
  }
  if (enemy.telegraph > 0) {
    ctx.beginPath()
    ctx.arc(x, y, rad + 10, 0, Math.PI * 2)
    ctx.strokeStyle = '#fb7185'
    ctx.setLineDash([4, 3])
    ctx.stroke()
    ctx.setLineDash([])
  }
  const w = rad * 2.2
  ctx.fillStyle = '#0a1630'
  ctx.fillRect(x - w / 2, y - rad - 8, w, 4)
  ctx.fillStyle = '#5dffb1'
  ctx.fillRect(x - w / 2, y - rad - 8, w * Math.max(0, enemy.hp / enemy.maxHp), 4)
  ctx.restore()
}

function drawShot(ctx: CanvasRenderingContext2D, shot: GameSim['projectiles'][number], ox: number, oy: number): void {
  ctx.fillStyle = shot.color
  ctx.beginPath()
  ctx.arc(ox + shot.x, oy + shot.y, shot.kind === 'shell' ? 5 : 3.5, 0, Math.PI * 2)
  ctx.fill()
  ctx.strokeStyle = '#081428'
  ctx.lineWidth = 1.5
  ctx.stroke()
}

function drawFx(ctx: CanvasRenderingContext2D, fx: GameSim['fx'][number], ox: number, oy: number): void {
  ctx.save()
  ctx.globalAlpha = Math.max(0, fx.life * 2)
  ctx.strokeStyle = fx.color
  ctx.fillStyle = fx.color
  if ((fx.kind === 'beam' || fx.kind === 'lightning') && fx.x2 !== undefined && fx.y2 !== undefined) {
    ctx.lineWidth = fx.kind === 'beam' ? 4 : 2
    ctx.beginPath()
    ctx.moveTo(ox + fx.x, oy + fx.y)
    if (fx.kind === 'lightning') {
      const mx = (fx.x + fx.x2) / 2 + (Math.random() - 0.5) * 10
      const my = (fx.y + fx.y2) / 2 + (Math.random() - 0.5) * 10
      ctx.lineTo(ox + mx, oy + my)
    }
    ctx.lineTo(ox + fx.x2, oy + fx.y2)
    ctx.stroke()
  } else if (fx.kind === 'cone' && fx.angle !== undefined) {
    ctx.beginPath()
    ctx.moveTo(ox + fx.x, oy + fx.y)
    ctx.arc(ox + fx.x, oy + fx.y, fx.radius, fx.angle - 0.55, fx.angle + 0.55)
    ctx.closePath()
    ctx.globalAlpha = 0.25
    ctx.fill()
  } else {
    ctx.beginPath()
    ctx.arc(ox + fx.x, oy + fx.y, fx.radius * (1.1 - fx.life), 0, Math.PI * 2)
    ctx.lineWidth = 3
    ctx.stroke()
  }
  ctx.restore()
}
