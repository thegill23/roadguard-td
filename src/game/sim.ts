import { ENEMIES, HEROES, SKILLS, TOWERS, starScale, towerDps } from './catalog'
import { classMultiplier } from './matchup'
import { Rng } from './rng'
import {
  applyRoadOffer,
  boardFromMap,
  cellKey,
  generateRoadOffers,
  previewBoard,
  routeLength,
  validateBoard,
  type BoardState,
  type RoadOffer,
} from './roads'
import { generateWaves, scaledEnemyHp } from './waves'
import { selectTarget } from './targeting'
import type {
  ChapterDef,
  CombatClass,
  DailyChallenge,
  DeckLoadout,
  DraftPhase,
  EnemyKind,
  GameMode,
  HeroId,
  RunPhase,
  SkillId,
  TargetingMode,
  TowerId,
  WaveDef,
} from './types'

export interface SimEnemy {
  id: number
  kind: EnemyKind
  classId: CombatClass
  air: boolean
  x: number
  y: number
  hp: number
  maxHp: number
  shield: number
  speed: number
  armor: number
  leak: number
  xp: number
  radius: number
  route: number
  waypoint: number
  progress: number
  slow: number
  stun: number
  burn: number
  burnDps: number
  alive: boolean
  hitFlash: number
  phase: number
  telegraph: number
}

export interface SimTower {
  id: number
  defId: TowerId
  star: number
  c: number
  r: number
  x: number
  y: number
  cooldown: number
  targeting: TargetingMode
  kills: number
  damageDone: number
  recoil: number
  beamRamp: number
  beamTarget: number
  angle: number
}

export interface SimProjectile {
  id: number
  x: number
  y: number
  tx: number
  ty: number
  speed: number
  damage: number
  splash: number
  towerId: number
  classId: CombatClass
  color: string
  kind: 'shell' | 'bolt' | 'rail' | 'drone'
  targetId: number
  slow: number
  burn: number
  crit?: boolean
}

export interface FloatText {
  id: number
  x: number
  y: number
  text: string
  color: string
  life: number
  crit?: boolean
}

export interface FxBurst {
  id: number
  x: number
  y: number
  kind: 'hit' | 'frost' | 'shock' | 'boom' | 'beam' | 'lightning' | 'cone' | 'smoke' | 'muzzle'
  life: number
  radius: number
  color: string
  x2?: number
  y2?: number
  angle?: number
}

export interface DraftCard {
  id: string
  kind: 'place' | 'merge' | 'buff'
  towerId?: TowerId
  buffId?: string
  title: string
  blurb: string
}

export interface RunConfig {
  mode: GameMode
  chapter: ChapterDef
  seed: number
  loadout: DeckLoadout
  daily?: DailyChallenge
  endless?: boolean
}

export interface DamageRow {
  key: string
  name: string
  damage: number
}

const BUFFS = [
  { id: 'dmg', title: 'Hot Barrels', blurb: 'All towers deal +12% damage for the rest of the run.' },
  { id: 'rate', title: 'Quick Cycle', blurb: 'All towers fire 10% faster for the rest of the run.' },
  { id: 'shield', title: 'Patch Plating', blurb: 'Restore 18 Fortress shield.' },
  { id: 'range', title: 'Spotter Net', blurb: 'All towers gain +8% range.' },
]

export class GameSim {
  readonly config: RunConfig
  board: BoardState
  phase: RunPhase = 'prep'
  draftPhase: DraftPhase = 'road'
  paused = false
  speed = 1
  autoNext = false
  waveIndex = 0
  waves: WaveDef[]
  enemies: SimEnemy[] = []
  towers: SimTower[] = []
  projectiles: SimProjectile[] = []
  floats: FloatText[] = []
  fx: FxBurst[] = []
  xpOrbs: { x: number; y: number; tx: number; ty: number; life: number }[] = []
  fortressHp: number
  fortressMax: number
  fortressShield: number
  fortressShieldMax: number
  xp = 0
  level = 1
  xpToLevel = 28
  time = 0
  score = 0
  leaks = 0
  kills = 0
  roadOffers: RoadOffer[] = []
  cards: DraftCard[] = []
  rerollsLeft = 1
  landPicksLeft = 1
  selectedOffer: RoadOffer | null = null
  selectedCard: DraftCard | null = null
  inspectId: number | null = null
  moveTowerId: number | null = null
  aimingSkill: SkillId | null = null
  aimX = 0
  aimY = 0
  skillCd: Record<string, number> = {}
  overdrive = 0
  barrier: { x: number; y: number; life: number } | null = null
  shake = 0
  damageBy: Record<string, number> = {}
  dmgBuff = 1
  rateBuff = 1
  rangeBuff = 1
  spawnQueue: { kind: EnemyKind; portal: number; at: number }[] = []
  waveActive = false
  waveClearTimer = 0
  nextId = 1
  rng: Rng
  cell = 1
  heroAngle = 0
  heroCd = 0
  message = 'Opening draft: lengthen the road, then place a tower.'
  endless = false

  constructor(config: RunConfig) {
    this.config = config
    this.board = boardFromMap(config.chapter.map)
    this.rng = new Rng(config.seed)
    this.endless = Boolean(config.endless)
    const waveCount = config.mode === 'brawl' ? 10 : config.chapter.waves
    this.waves = generateWaves({
      mode: config.mode,
      chapter: config.chapter,
      seed: config.seed,
      waveCount,
      daily: config.daily,
    })
    const plating = config.daily?.buff.id === 'fortress-plating' ? 30 : 0
    const jax = config.loadout.hero === 'jax' ? 16 : 0
    const volt = config.loadout.hero === 'volt' ? 10 : 0
    this.fortressMax = 100
    this.fortressHp = 100
    this.fortressShieldMax = 40 + plating + jax + volt
    this.fortressShield = this.fortressShieldMax
    for (const skill of config.loadout.skills) this.skillCd[skill] = 0
    if (config.daily?.buff.id === 'turbo-fire') this.rateBuff *= 1.2
    this.beginDraft(true)
  }

  layout(cell: number): void {
    this.cell = cell
    for (const tower of this.towers) {
      tower.x = (tower.c + 0.5) * cell
      tower.y = (tower.r + 0.5) * cell
    }
  }

  hud() {
    return {
      phase: this.phase,
      draftPhase: this.draftPhase,
      paused: this.paused,
      speed: this.speed,
      autoNext: this.autoNext,
      wave: Math.min(this.waveIndex + (this.waveActive ? 1 : 0), this.waves.length),
      waves: this.waves.length,
      hp: this.fortressHp,
      maxHp: this.fortressMax,
      shield: this.fortressShield,
      shieldMax: this.fortressShieldMax,
      xp: this.xp,
      xpToLevel: this.xpToLevel,
      level: this.level,
      time: this.time,
      score: this.score,
      message: this.message,
      landPicksLeft: this.landPicksLeft,
      rerollsLeft: this.rerollsLeft,
    }
  }

  beginDraft(opening: boolean): void {
    this.phase = 'draft'
    this.draftPhase = 'road'
    this.paused = true
    this.landPicksLeft = this.config.daily?.modifiers.some((m) => m.id === 'double-land') ? 2 : 1
    this.rerollsLeft = 1
    this.roadOffers = generateRoadOffers(this.board, 3)
    this.selectedOffer = this.roadOffers[0] ?? null
    this.cards = []
    this.selectedCard = null
    this.message = opening ? 'Opening draft: choose a road or land tile.' : 'Level up! Choose how the road grows.'
    if (this.roadOffers.length === 0) this.enterCardDraft()
  }

  selectOffer(id: string): void {
    this.selectedOffer = this.roadOffers.find((offer) => offer.id === id) ?? null
  }

  confirmRoad(): void {
    if (this.draftPhase !== 'road' || !this.selectedOffer) return
    this.board = applyRoadOffer(this.board, this.selectedOffer)
    this.repathEnemies()
    this.landPicksLeft -= 1
    if (this.landPicksLeft > 0) {
      this.roadOffers = generateRoadOffers(this.board, 3)
      this.selectedOffer = this.roadOffers[0] ?? null
      this.message = 'Double Land Picks: choose one more tile.'
      if (this.roadOffers.length === 0) this.enterCardDraft()
      return
    }
    this.enterCardDraft()
  }

  enterCardDraft(): void {
    this.draftPhase = 'card'
    this.cards = this.rollCards()
    this.selectedCard = null
    this.message = 'Pick a tower, a star-up, or a tactical buff.'
  }

  rollCards(): DraftCard[] {
    const cards: DraftCard[] = []
    const towers = this.config.loadout.towers
    const pool = this.rng.shuffle(towers)
    for (const id of pool) {
      if (cards.length >= 2) break
      const placed = this.towers.filter((tower) => tower.defId === id)
      const mergeable = placed.find((tower) => tower.star < 4)
      if (mergeable && this.rng.chance(0.55)) {
        cards.push({
          id: `merge-${id}-${this.nextId++}`,
          kind: 'merge',
          towerId: id,
          title: `Star-up ${TOWERS[id].name}`,
          blurb: `Raise a ${TOWERS[id].name} from ${mergeable.star}★ toward ${mergeable.star + 1}★.`,
        })
      } else {
        cards.push({
          id: `place-${id}-${this.nextId++}`,
          kind: 'place',
          towerId: id,
          title: TOWERS[id].name,
          blurb: TOWERS[id].blurb,
        })
      }
    }
    const buff = this.rng.pick(BUFFS)
    cards.push({ id: `buff-${buff.id}-${this.nextId++}`, kind: 'buff', buffId: buff.id, title: buff.title, blurb: buff.blurb })
    while (cards.length < 3) {
      const id = this.rng.pick(towers)
      cards.push({
        id: `place-${id}-${this.nextId++}`,
        kind: 'place',
        towerId: id,
        title: TOWERS[id].name,
        blurb: TOWERS[id].blurb,
      })
    }
    return this.rng.shuffle(cards).slice(0, 3)
  }

  rerollCards(): void {
    if (this.draftPhase !== 'card' || this.rerollsLeft <= 0) return
    this.rerollsLeft -= 1
    this.cards = this.rollCards()
    this.selectedCard = null
  }

  chooseCard(id: string): void {
    if (this.draftPhase !== 'card') return
    const card = this.cards.find((item) => item.id === id)
    if (!card) return
    this.selectedCard = card
    if (card.kind === 'buff') {
      this.applyBuff(card.buffId ?? '')
      this.finishDraft()
      return
    }
    if (card.kind === 'merge' && card.towerId) {
      this.mergeTower(card.towerId)
      this.finishDraft()
      return
    }
    this.draftPhase = 'place'
    this.message = 'Tap a glowing pad to place the tower.'
  }

  placeOnPad(c: number, r: number): boolean {
    if (this.moveTowerId) return this.finishMove(c, r)
    if (this.draftPhase !== 'place' || !this.selectedCard?.towerId) return false
    const key = cellKey(c, r)
    if (!this.board.pads.some((pad) => pad.c === c && pad.r === r)) return false
    if (this.board.occupiedPads.has(key)) return false
    this.addTower(this.selectedCard.towerId, c, r)
    this.finishDraft()
    return true
  }

  addTower(defId: TowerId, c: number, r: number): SimTower {
    const tower: SimTower = {
      id: this.nextId++,
      defId,
      star: 1,
      c,
      r,
      x: (c + 0.5) * this.cell,
      y: (r + 0.5) * this.cell,
      cooldown: 0,
      targeting: TOWERS[defId].defaultTarget,
      kills: 0,
      damageDone: 0,
      recoil: 0,
      beamRamp: 0,
      beamTarget: 0,
      angle: -Math.PI / 2,
    }
    this.towers.push(tower)
    this.board.occupiedPads.add(cellKey(c, r))
    return tower
  }

  mergeTower(defId: TowerId): void {
    const target = this.towers.filter((tower) => tower.defId === defId && tower.star < 4).sort((a, b) => b.star - a.star)[0]
    if (!target) {
      const pad = this.board.pads.find((item) => !this.board.occupiedPads.has(cellKey(item.c, item.r)))
      if (pad) this.addTower(defId, pad.c, pad.r)
      return
    }
    target.star += 1
    this.floats.push({ id: this.nextId++, x: target.x, y: target.y, text: `${target.star}★`, color: '#ffe08a', life: 0.9 })
  }

  applyBuff(id: string): void {
    if (id === 'dmg') this.dmgBuff += 0.12
    if (id === 'rate') this.rateBuff += 0.1
    if (id === 'range') this.rangeBuff += 0.08
    if (id === 'shield') this.fortressShield = Math.min(this.fortressShieldMax, this.fortressShield + 18)
  }

  finishDraft(): void {
    this.draftPhase = 'none'
    this.phase = this.waveIndex >= this.waves.length && !this.waveActive ? 'victory' : this.waveActive ? 'combat' : 'prep'
    this.paused = false
    this.selectedCard = null
    this.message = this.waveActive ? 'Fight on.' : 'Start the next wave when ready.'
    if (this.phase === 'victory') this.message = 'Fortress held.'
  }

  startWave(): void {
    if (this.phase === 'draft' || this.phase === 'victory' || this.phase === 'defeat') return
    if (this.waveActive) return
    if (this.waveIndex >= this.waves.length) {
      if (this.endless) this.extendEndless()
      else {
        this.phase = 'victory'
        return
      }
    }
    const wave = this.waves[this.waveIndex]
    if (!wave) return
    this.waveActive = true
    this.phase = 'combat'
    this.paused = false
    this.spawnQueue = []
    for (const spawn of wave.spawns) {
      for (let i = 0; i < spawn.count; i += 1) {
        this.spawnQueue.push({ kind: spawn.kind, portal: spawn.portal, at: this.time + spawn.delay + i * spawn.interval })
      }
    }
    this.spawnQueue.sort((a, b) => a.at - b.at)
    this.message = wave.boss ? `Wave ${wave.index}: boss inbound.` : `Wave ${wave.index} underway.`
  }

  extendEndless(): void {
    const from = this.waves.length + 1
    const extra = generateWaves({
      mode: 'endless',
      chapter: this.config.chapter,
      seed: this.config.seed + from * 13,
      waveCount: 5,
      daily: this.config.daily,
      endlessFrom: from,
    })
    this.waves.push(...extra)
  }

  continueEndless(): void {
    this.endless = true
    this.phase = 'prep'
    this.message = 'Endless watch: waves keep climbing.'
    this.extendEndless()
  }

  setPaused(value: boolean): void {
    if (this.phase === 'draft') return
    this.paused = value
  }

  cycleSpeed(): void {
    this.speed = this.speed === 1 ? 2 : this.speed === 2 ? 3 : 1
  }

  inspect(id: number | null): void {
    this.inspectId = id
    this.moveTowerId = null
  }

  setTargeting(id: number, mode: TargetingMode): void {
    const tower = this.towers.find((item) => item.id === id)
    if (tower) tower.targeting = mode
  }

  beginMove(id: number): void {
    this.moveTowerId = id
    this.message = 'Tap an empty pad to reposition.'
  }

  finishMove(c: number, r: number): boolean {
    const tower = this.towers.find((item) => item.id === this.moveTowerId)
    if (!tower) return false
    const key = cellKey(c, r)
    if (!this.board.pads.some((pad) => pad.c === c && pad.r === r) || this.board.occupiedPads.has(key)) return false
    this.board.occupiedPads.delete(cellKey(tower.c, tower.r))
    tower.c = c
    tower.r = r
    tower.x = (c + 0.5) * this.cell
    tower.y = (r + 0.5) * this.cell
    this.board.occupiedPads.add(key)
    this.moveTowerId = null
    this.message = 'Tower repositioned.'
    return true
  }

  sellTower(id: number): void {
    const tower = this.towers.find((item) => item.id === id)
    if (!tower) return
    this.board.occupiedPads.delete(cellKey(tower.c, tower.r))
    this.towers = this.towers.filter((item) => item.id !== id)
    this.inspectId = null
    this.message = 'Tower sold. The pad is free again.'
  }

  armSkill(id: SkillId | null): void {
    if (id && (this.skillCd[id] ?? 0) > 0) return
    this.aimingSkill = id
    if (id === 'overdrive') this.castSkill(this.board.fortress.c, this.board.fortress.r)
  }

  setAim(x: number, y: number): void {
    this.aimX = x
    this.aimY = y
  }

  castSkill(c: number, r: number): void {
    const id = this.aimingSkill
    if (!id) return
    if ((this.skillCd[id] ?? 0) > 0) return
    const def = SKILLS[id]
    const x = (c + 0.5) * this.cell
    const y = (r + 0.5) * this.cell
    const radius = def.radius * this.cell
    const nova = this.config.loadout.hero === 'nova' ? 0.82 : 1
    this.skillCd[id] = def.cooldown * nova
    this.aimingSkill = null
    if (id === 'overdrive') {
      this.overdrive = 8
      this.fx.push({ id: this.nextId++, x: this.board.fortress.c * this.cell, y: this.board.fortress.r * this.cell, kind: 'shock', life: 0.6, radius: this.cell * 2, color: def.color })
      return
    }
    if (id === 'barrier') {
      this.barrier = { x, y, life: 6 }
      this.fx.push({ id: this.nextId++, x, y, kind: 'frost', life: 0.5, radius, color: def.color })
      return
    }
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue
      const dx = enemy.x - x
      const dy = enemy.y - y
      if (dx * dx + dy * dy > radius * radius) continue
      if (id === 'orbital') this.hurt(enemy, 70 + this.level * 6, 'skill-orbital', 'support', 0, 0)
      if (id === 'freeze') {
        enemy.stun = Math.max(enemy.stun, 2.4)
        enemy.slow = Math.max(enemy.slow, 3.2)
        this.hurt(enemy, 18, 'skill-freeze', 'elemental', 0, 0)
      }
      if (id === 'shock') {
        enemy.stun = Math.max(enemy.stun, 1.4)
        this.hurt(enemy, 36, 'skill-shock', 'elemental', 0, 0)
      }
    }
    this.fx.push({
      id: this.nextId++,
      x,
      y,
      kind: id === 'freeze' ? 'frost' : id === 'shock' ? 'shock' : 'boom',
      life: 0.55,
      radius,
      color: def.color,
    })
  }

  tick(rawDt: number): void {
    const dt = Math.min(0.05, Math.max(0, rawDt)) * (this.paused || this.phase === 'draft' ? 0 : this.speed)
    this.shake = Math.max(0, this.shake - rawDt)
    this.decayFx(rawDt)
    if (dt <= 0) return
    this.time += dt
    for (const key of Object.keys(this.skillCd)) this.skillCd[key] = Math.max(0, (this.skillCd[key] ?? 0) - dt)
    this.overdrive = Math.max(0, this.overdrive - dt)
    if (this.barrier) {
      this.barrier.life -= dt
      if (this.barrier.life <= 0) this.barrier = null
    }
    this.spawnDue()
    this.moveEnemies(dt)
    this.fireTowers(dt)
    this.fireHero(dt)
    this.moveProjectiles(dt)
    this.checkWaveEnd(dt)
  }

  private decayFx(dt: number): void {
    for (const item of this.floats) item.life -= dt
    for (const item of this.fx) item.life -= dt
    this.floats = this.floats.filter((item) => item.life > 0)
    this.fx = this.fx.filter((item) => item.life > 0)
    for (const orb of this.xpOrbs) {
      orb.life -= dt
      orb.x += (orb.tx - orb.x) * Math.min(1, dt * 4)
      orb.y += (orb.ty - orb.y) * Math.min(1, dt * 4)
    }
    this.xpOrbs = this.xpOrbs.filter((orb) => orb.life > 0)
    for (const tower of this.towers) tower.recoil = Math.max(0, tower.recoil - dt * 6)
    for (const enemy of this.enemies) enemy.hitFlash = Math.max(0, enemy.hitFlash - dt * 4)
  }

  private spawnDue(): void {
    while (this.spawnQueue.length && (this.spawnQueue[0]?.at ?? 99) <= this.time) {
      const next = this.spawnQueue.shift()
      if (next) this.spawnEnemy(next.kind, next.portal)
    }
  }

  spawnEnemy(kind: EnemyKind, portal: number): SimEnemy {
    const def = ENEMIES[kind]
    const wave = this.waves[this.waveIndex]?.index ?? 1
    const armored = Boolean(this.config.daily?.modifiers.some((m) => m.id === 'armored-bosses'))
    const hp = scaledEnemyHp(kind, this.config.chapter.id, wave, armored)
    const route = this.board.routes[portal] ?? this.board.routes[0] ?? []
    const start = route[0] ?? this.board.portals[0] ?? { c: 0, r: 0 }
    const enemy: SimEnemy = {
      id: this.nextId++,
      kind,
      classId: def.classId,
      air: def.air,
      x: (start.c + 0.5) * this.cell,
      y: (start.r + 0.5) * this.cell,
      hp,
      maxHp: hp,
      shield: def.shield * (1 + (this.config.chapter.id - 1) * 0.1),
      speed: def.speed,
      armor: def.armor + (armored && (kind === 'midboss' || kind === 'finalboss') ? 4 : 0),
      leak: def.leak,
      xp: def.xp,
      radius: def.radius,
      route: portal,
      waypoint: 1,
      progress: 0,
      slow: 0,
      stun: 0,
      burn: 0,
      burnDps: 0,
      alive: true,
      hitFlash: 0,
      phase: 1,
      telegraph: 0,
    }
    this.enemies.push(enemy)
    return enemy
  }

  private moveEnemies(dt: number): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue
      if (enemy.burn > 0) {
        enemy.burn -= dt
        this.hurt(enemy, enemy.burnDps * dt, 'burn', 'elemental', 0, 0, true)
        if (!enemy.alive) continue
      }
      if (enemy.kind === 'midboss' || enemy.kind === 'finalboss') this.tickBoss(enemy, dt)
      enemy.slow = Math.max(0, enemy.slow - dt)
      enemy.stun = Math.max(0, enemy.stun - dt)
      if (enemy.stun > 0) continue
      const route = this.board.routes[enemy.route] ?? []
      const target = route[enemy.waypoint]
      if (!target) {
        this.leak(enemy)
        continue
      }
      const tx = (target.c + 0.5) * this.cell
      const ty = (target.r + 0.5) * this.cell
      const dx = tx - enemy.x
      const dy = ty - enemy.y
      const dist = Math.hypot(dx, dy) || 1
      let speed = enemy.speed * this.cell * (enemy.slow > 0 ? 0.55 : 1)
      if (this.barrier) {
        const bx = enemy.x - this.barrier.x
        const by = enemy.y - this.barrier.y
        if (bx * bx + by * by < (this.cell * 1.2) ** 2) speed *= 0.05
      }
      if (!enemy.air) {
        for (const tower of this.towers) {
          if (tower.defId !== 'mechguard') continue
          const mx = enemy.x - tower.x
          const my = enemy.y - tower.y
          if (mx * mx + my * my < (this.cell * 1.15) ** 2) speed *= 0.35
        }
      }
      const step = speed * dt
      if (step >= dist) {
        enemy.x = tx
        enemy.y = ty
        enemy.waypoint += 1
        enemy.progress = enemy.waypoint / Math.max(1, route.length - 1)
        if (enemy.waypoint >= route.length) this.leak(enemy)
      } else {
        enemy.x += (dx / dist) * step
        enemy.y += (dy / dist) * step
        enemy.progress = (enemy.waypoint + (1 - dist / this.cell)) / Math.max(1, route.length - 1)
      }
    }
    this.enemies = this.enemies.filter((enemy) => enemy.alive || enemy.hitFlash > 0)
  }

  private tickBoss(enemy: SimEnemy, dt: number): void {
    enemy.telegraph -= dt
    const ratio = enemy.hp / enemy.maxHp
    if (enemy.phase === 1 && ratio < 0.66) {
      enemy.phase = 2
      enemy.telegraph = 1.2
      this.message = `${ENEMIES[enemy.kind].name} is charging a pulse.`
    } else if (enemy.phase === 2 && ratio < 0.33) {
      enemy.phase = 3
      enemy.telegraph = 1.2
      this.message = `${ENEMIES[enemy.kind].name} enters a final surge.`
    }
    if (enemy.telegraph > 0 && enemy.telegraph < dt + 0.02) {
      if (enemy.phase === 2) enemy.speed *= 1.15
      if (enemy.phase === 3) {
        enemy.shield += 30
        this.fx.push({ id: this.nextId++, x: enemy.x, y: enemy.y, kind: 'shock', life: 0.5, radius: this.cell * 1.4, color: '#fb7185' })
      }
    }
  }

  private leak(enemy: SimEnemy): void {
    if (!enemy.alive) return
    enemy.alive = false
    this.leaks += 1
    let dmg = enemy.leak
    if (this.fortressShield > 0) {
      const absorb = Math.min(this.fortressShield, dmg)
      this.fortressShield -= absorb
      dmg -= absorb
    }
    this.fortressHp -= dmg
    this.shake = 0.25
    if (this.fortressHp <= 0) {
      this.fortressHp = 0
      this.phase = 'defeat'
      this.paused = true
      this.message = 'The Fortress has fallen.'
    }
  }

  private relayBonus(tower: SimTower): { dmg: number; rate: number; range: number } {
    let dmg = 1
    let rate = 1
    let range = 1
    for (const other of this.towers) {
      if (other.defId !== 'relay' || other.id === tower.id) continue
      const dist = Math.hypot(other.c - tower.c, other.r - tower.r)
      const reach = 1.85 * starScale(other.star).range
      if (dist <= reach) {
        dmg += 0.12 + other.star * 0.03
        rate += 0.08 + other.star * 0.02
        range += 0.06
      }
    }
    return { dmg, rate, range }
  }

  towerStats(tower: SimTower) {
    const def = TOWERS[tower.defId]
    const star = starScale(tower.star)
    const relay = this.relayBonus(tower)
    const over = this.overdrive > 0 ? 1.35 : 1
    return {
      damage: def.damage * star.damage * this.dmgBuff * relay.dmg,
      fireRate: def.fireRate * star.fireRate * this.rateBuff * relay.rate * over,
      range: def.range * star.range * this.rangeBuff * relay.range * this.cell,
      dps: towerDps(tower.defId, tower.star) * this.dmgBuff * relay.dmg * relay.rate,
    }
  }

  private fireTowers(dt: number): void {
    const live = this.enemies.filter((enemy) => enemy.alive)
    for (const tower of this.towers) {
      const def = TOWERS[tower.defId]
      if (def.id === 'relay') continue
      const stats = this.towerStats(tower)
      tower.cooldown -= dt
      const target = selectTarget(
        { x: tower.x, y: tower.y, range: stats.range, hitsGround: def.hitsGround, hitsAir: def.hitsAir, airPriority: def.airPriority },
        live,
        tower.targeting,
      )
      const locked = target ? live.find((enemy) => enemy.id === target.id) : undefined
      if (!locked) {
        tower.beamRamp = 0
        continue
      }
      tower.angle = Math.atan2(locked.y - tower.y, locked.x - tower.x)
      if (tower.cooldown > 0) continue
      tower.cooldown = 1 / Math.max(0.15, stats.fireRate)
      tower.recoil = 1
      if (def.id === 'prism') this.fireBeam(tower, locked, stats.damage)
      else if (def.id === 'arc') this.fireChain(tower, locked, stats.damage, live)
      else if (def.id === 'cryo' || def.id === 'inferno') this.fireCone(tower, locked, stats.damage, live, def.id === 'cryo')
      else this.spawnShot(tower, locked, stats.damage, def.splash * this.cell, def.id === 'mortar' ? 'shell' : def.id === 'skyhawk' ? 'rail' : def.id === 'dronebay' ? 'drone' : 'bolt')
    }
  }

  private fireBeam(tower: SimTower, target: SimEnemy, damage: number): void {
    if (tower.beamTarget !== target.id) {
      tower.beamTarget = target.id
      tower.beamRamp = 0
    }
    tower.beamRamp = Math.min(4, tower.beamRamp + 0.18)
    const dealt = damage * (1 + tower.beamRamp)
    this.hurt(target, dealt, `tower-${tower.id}`, TOWERS.prism.classId, tower.id, 0)
    this.fx.push({ id: this.nextId++, x: tower.x, y: tower.y, x2: target.x, y2: target.y, kind: 'beam', life: 0.12, radius: 4, color: '#d56bff' })
  }

  private fireChain(tower: SimTower, first: SimEnemy, damage: number, live: SimEnemy[]): void {
    const hit = new Set<number>()
    let current: SimEnemy | undefined = first
    let dmg = damage
    let fromX = tower.x
    let fromY = tower.y
    for (let i = 0; i < 3 + Math.floor(tower.star / 2) && current; i += 1) {
      hit.add(current.id)
      this.hurt(current, dmg, `tower-${tower.id}`, TOWERS.arc.classId, tower.id, 0)
      this.fx.push({ id: this.nextId++, x: fromX, y: fromY, x2: current.x, y2: current.y, kind: 'lightning', life: 0.16, radius: 3, color: '#e9d5ff' })
      fromX = current.x
      fromY = current.y
      dmg *= 0.72
      current = live
        .filter((enemy) => enemy.alive && !hit.has(enemy.id))
        .sort((a, b) => Math.hypot(a.x - fromX, a.y - fromY) - Math.hypot(b.x - fromX, b.y - fromY))
        .find((enemy) => Math.hypot(enemy.x - fromX, enemy.y - fromY) < this.cell * 1.8)
    }
  }

  private fireCone(tower: SimTower, target: SimEnemy, damage: number, live: SimEnemy[], frost: boolean): void {
    const angle = Math.atan2(target.y - tower.y, target.x - tower.x)
    const range = this.towerStats(tower).range
    for (const enemy of live) {
      const dx = enemy.x - tower.x
      const dy = enemy.y - tower.y
      const dist = Math.hypot(dx, dy)
      if (dist > range) continue
      const diff = Math.atan2(Math.sin(Math.atan2(dy, dx) - angle), Math.cos(Math.atan2(dy, dx) - angle))
      if (Math.abs(diff) > 0.55) continue
      if (frost) {
        enemy.slow = Math.max(enemy.slow, 2.2 + tower.star * 0.2)
        if (this.config.loadout.hero === 'volt') enemy.slow = Math.max(enemy.slow, 2.8)
        this.hurt(enemy, damage, `tower-${tower.id}`, TOWERS.cryo.classId, tower.id, 0)
      } else if (!enemy.air) {
        enemy.burn = 2.6
        enemy.burnDps = 4 + tower.star * 2
        this.hurt(enemy, damage, `tower-${tower.id}`, TOWERS.inferno.classId, tower.id, 0)
      }
    }
    this.fx.push({ id: this.nextId++, x: tower.x, y: tower.y, kind: 'cone', life: 0.18, radius: range, color: frost ? '#8be9ff' : '#ff7a59', angle })
  }

  private spawnShot(tower: SimTower, target: SimEnemy, damage: number, splash: number, kind: SimProjectile['kind']): void {
    const critChance = (tower.defId === 'valkyrie' ? 0.18 + tower.star * 0.04 : 0.06) + (this.config.daily?.buff.id === 'critical-overload' ? 0.12 : 0) + (this.overdrive > 0 ? 0.15 : 0)
    const crit = this.rng.chance(critChance)
    const dealt = damage * (crit ? (this.config.daily?.buff.id === 'critical-overload' ? 2.1 : 1.7) : 1)
    this.fx.push({ id: this.nextId++, x: tower.x, y: tower.y, kind: 'muzzle', life: 0.22, radius: this.cell * 0.38, color: TOWERS[tower.defId].color })
    this.projectiles.push({
      id: this.nextId++,
      x: tower.x,
      y: tower.y,
      tx: target.x,
      ty: target.y,
      speed: kind === 'shell' ? 5.5 : kind === 'rail' ? 14 : 9,
      damage: dealt,
      splash,
      towerId: tower.id,
      classId: TOWERS[tower.defId].classId,
      color: TOWERS[tower.defId].color,
      kind,
      targetId: target.id,
      slow: 0,
      burn: 0,
      crit,
    })
  }

  private fireHero(dt: number): void {
    this.heroCd -= dt
    const hero = HEROES[this.config.loadout.hero]
    const hx = (this.board.fortress.c + 0.5) * this.cell
    const hy = (this.board.fortress.r - 0.7) * this.cell
    const live = this.enemies.filter((enemy) => enemy.alive)
    const target = selectTarget(
      { x: hx, y: hy, range: hero.range * this.cell, hitsGround: true, hitsAir: true, airPriority: false },
      live,
      'first',
    )
    const locked = target ? live.find((enemy) => enemy.id === target.id) : undefined
    if (!locked) return
    this.heroAngle = Math.atan2(locked.y - hy, locked.x - hx)
    if (this.heroCd > 0) return
    this.heroCd = 1 / hero.fireRate
    this.hurt(locked, hero.damage, `hero-${hero.id}`, hero.classId, 0, 0)
    if (hero.id === 'volt') locked.slow = Math.max(locked.slow, 1.4)
    this.fx.push({ id: this.nextId++, x: hx, y: hy, x2: locked.x, y2: locked.y, kind: 'beam', life: 0.1, radius: 3, color: hero.color })
  }

  private moveProjectiles(dt: number): void {
    for (const shot of this.projectiles) {
      const target = this.enemies.find((enemy) => enemy.id === shot.targetId && enemy.alive)
      if (target) {
        shot.tx = target.x
        shot.ty = target.y
      }
      const dx = shot.tx - shot.x
      const dy = shot.ty - shot.y
      const dist = Math.hypot(dx, dy) || 1
      const step = shot.speed * this.cell * dt
      if (step >= dist) {
        this.impact(shot)
        shot.speed = -1
      } else {
        shot.x += (dx / dist) * step
        shot.y += (dy / dist) * step
      }
    }
    this.projectiles = this.projectiles.filter((shot) => shot.speed > 0)
  }

  private impact(shot: SimProjectile): void {
    const victims = this.enemies.filter((enemy) => {
      if (!enemy.alive) return false
      const r = shot.splash > 0 ? shot.splash : enemy.radius * this.cell + 8
      return Math.hypot(enemy.x - shot.tx, enemy.y - shot.ty) <= r
    })
    for (const enemy of victims) this.hurt(enemy, shot.damage, `tower-${shot.towerId}`, shot.classId, shot.towerId, 0, false, Boolean(shot.crit))
    this.fx.push({ id: this.nextId++, x: shot.tx, y: shot.ty, kind: shot.splash > 0 ? 'boom' : 'hit', life: 0.34, radius: Math.max(14, shot.splash), color: shot.color })
    if (shot.splash > 0) this.fx.push({ id: this.nextId++, x: shot.tx, y: shot.ty, kind: 'smoke', life: 0.45, radius: Math.max(12, shot.splash * 0.7), color: '#d9d9d9' })
  }

  hurt(enemy: SimEnemy, raw: number, source: string, cls: CombatClass, towerId: number, _pierce: number, silent = false, crit = false): void {
    if (!enemy.alive) return
    const matchup = classMultiplier(cls, enemy.classId)
    let dmg = Math.max(0.4, raw * matchup - enemy.armor * 0.35)
    if (enemy.shield > 0) {
      const absorb = Math.min(enemy.shield, dmg)
      enemy.shield -= absorb
      dmg -= absorb
    }
    enemy.hp -= dmg
    enemy.hitFlash = 1
    this.damageBy[source] = (this.damageBy[source] ?? 0) + dmg
    if (towerId) {
      const tower = this.towers.find((item) => item.id === towerId)
      if (tower) tower.damageDone += dmg
    }
    if (!silent) this.floats.push({ id: this.nextId++, x: enemy.x, y: enemy.y - 8, text: `${Math.round(dmg)}`, color: crit || matchup > 1 ? '#ffe08a' : '#ffffff', life: crit ? 0.95 : 0.8, crit })
    if (enemy.hp <= 0) this.kill(enemy, towerId)
  }

  private kill(enemy: SimEnemy, towerId: number): void {
    enemy.alive = false
    enemy.hp = 0
    this.kills += 1
    this.score += Math.round(enemy.maxHp / 4) + enemy.xp * 3
    if (towerId) {
      const tower = this.towers.find((item) => item.id === towerId)
      if (tower) tower.kills += 1
    }
    if (enemy.kind === 'splitter') {
      this.spawnEnemy('shard', enemy.route)
      this.spawnEnemy('shard', enemy.route)
    }
    if (enemy.kind === 'midboss' || enemy.kind === 'finalboss') this.shake = 0.45
    this.xpOrbs.push({ x: enemy.x, y: enemy.y, tx: this.cell * 0.55, ty: -this.cell * 0.15, life: 0.85 })
    this.gainXp(enemy.xp)
  }

  private gainXp(amount: number): void {
    if (this.phase === 'defeat' || this.phase === 'victory') return
    const bonus = this.config.mode === 'brawl' ? 1.45 : 1
    this.xp += amount * bonus
    if (this.xp >= this.xpToLevel) {
      this.xp -= this.xpToLevel
      this.level += 1
      this.xpToLevel = Math.round(this.xpToLevel * 1.22 + 6)
      this.beginDraft(false)
    }
  }

  private checkWaveEnd(dt: number): void {
    if (!this.waveActive || this.phase === 'draft' || this.phase === 'defeat') return
    if (this.spawnQueue.length || this.enemies.some((enemy) => enemy.alive)) return
    this.waveClearTimer += dt
    if (this.waveClearTimer < 0.45) return
    this.waveClearTimer = 0
    this.waveActive = false
    this.waveIndex += 1
    this.gainXp(10 + this.waveIndex)
    if (this.draftPhase !== 'none') return
    if (this.waveIndex >= this.waves.length && !this.endless) {
      this.phase = 'victory'
      this.paused = true
      this.message = 'Victory! The Fortress stands.'
      return
    }
    this.phase = 'prep'
    this.message = 'Wave clear.'
    if (this.autoNext) this.startWave()
  }

  repathEnemies(): void {
    for (const enemy of this.enemies) {
      if (!enemy.alive) continue
      const route = this.board.routes[enemy.route] ?? []
      let best = 1
      let bestDist = Infinity
      for (let i = 1; i < route.length; i += 1) {
        const cell = route[i] as { c: number; r: number }
        const dist = Math.hypot(enemy.x - (cell.c + 0.5) * this.cell, enemy.y - (cell.r + 0.5) * this.cell)
        if (dist < bestDist) {
          bestDist = dist
          best = i
        }
      }
      enemy.waypoint = best
    }
  }

  preview(): BoardState | null {
    if (!this.selectedOffer || this.draftPhase !== 'road') return null
    return previewBoard(this.board, this.selectedOffer)
  }

  damageRows(): DamageRow[] {
    const rows: DamageRow[] = []
    for (const tower of this.towers) {
      rows.push({ key: `tower-${tower.id}`, name: `${TOWERS[tower.defId].name} ${tower.star}★`, damage: Math.round(tower.damageDone) })
    }
    for (const [key, damage] of Object.entries(this.damageBy)) {
      if (key.startsWith('tower-')) continue
      const name = key.startsWith('hero-') ? HEROES[key.slice(5) as HeroId].name : key.replace('skill-', '').replace('burn', 'Burn')
      rows.push({ key, name, damage: Math.round(damage) })
    }
    return rows.sort((a, b) => b.damage - a.damage)
  }

  starsEarned(): number {
    if (this.phase !== 'victory' && !(this.endless && this.waveIndex >= this.config.chapter.waves)) return 0
    if (this.fortressHp >= 90 && this.leaks === 0) return 3
    if (this.fortressHp >= 50) return 2
    return 1
  }

  boardValid(): boolean {
    return validateBoard(this.board).ok
  }

  routePreviewLength(): number {
    return this.selectedOffer?.previewLength ?? routeLength(this.board.routes[0] ?? [])
  }
}
