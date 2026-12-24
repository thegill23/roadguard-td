import { useEffect, useRef, useState } from 'react'
import { GameAudio } from '../game/audio'
import { CLASS_META } from '../game/matchup'
import { HEROES, SKILLS, TOWERS } from '../game/catalog'
import { computeLayout, renderGame, screenToCell, type ViewLayout } from '../game/render'
import { GameSim, type RunConfig } from '../game/sim'
import type { SkillId, TargetingMode } from '../game/types'

interface Props {
  config: RunConfig
  existing?: GameSim | null
  muted: boolean
  onMute: (muted: boolean) => void
  onExit: () => void
  onFinish: (sim: GameSim) => void
}

export function GameView({ config, existing, muted, onMute, onExit, onFinish }: Props) {
  const canvasRef = useRef<HTMLCanvasElement>(null)
  const wrapRef = useRef<HTMLDivElement>(null)
  const simRef = useRef<GameSim | null>(null)
  const layoutRef = useRef<ViewLayout | null>(null)
  const audioRef = useRef(new GameAudio())
  const finishedRef = useRef(false)
  const [, setTick] = useState(0)
  const [inspectOpen, setInspectOpen] = useState(false)

  if (!simRef.current) simRef.current = existing ?? new GameSim(config)
  const sim = simRef.current

  useEffect(() => {
    audioRef.current.setMuted(muted)
  }, [muted])

  useEffect(() => {
    const canvas = canvasRef.current
    const wrap = wrapRef.current
    if (!canvas || !wrap) return
    const ctx = canvas.getContext('2d')
    if (!ctx) return
    let raf = 0
    let last = performance.now()
    let hudAt = 0
    const loop = (now: number) => {
      const dt = Math.min(0.05, (now - last) / 1000)
      last = now
      const rect = wrap.getBoundingClientRect()
      const dpr = Math.min(2, window.devicePixelRatio || 1)
      const width = Math.max(1, Math.floor(rect.width))
      const height = Math.max(1, Math.floor(rect.height))
      if (canvas.width !== Math.floor(width * dpr) || canvas.height !== Math.floor(height * dpr)) {
        canvas.width = Math.floor(width * dpr)
        canvas.height = Math.floor(height * dpr)
        canvas.style.width = `${width}px`
        canvas.style.height = `${height}px`
      }
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0)
      const layout = computeLayout(width, height, sim.board.cols, sim.board.rows)
      layoutRef.current = layout
      sim.layout(layout.cell)
      sim.tick(dt)
      renderGame(ctx, sim, config.chapter, layout, now / 1000)
      if (now - hudAt > 80) {
        hudAt = now
        setTick((n) => n + 1)
      }
      if ((sim.phase === 'victory' || sim.phase === 'defeat') && !finishedRef.current) {
        finishedRef.current = true
        if (sim.phase === 'victory') audioRef.current.win()
        else audioRef.current.lose()
        onFinish(sim)
      }
      raf = requestAnimationFrame(loop)
    }
    raf = requestAnimationFrame(loop)
    return () => cancelAnimationFrame(raf)
  }, [config.chapter, onFinish, sim])

  const pointer = (event: React.PointerEvent<HTMLCanvasElement>) => {
    const canvas = canvasRef.current
    const layout = layoutRef.current
    if (!canvas || !layout) return
    const rect = canvas.getBoundingClientRect()
    const x = event.clientX - rect.left
    const y = event.clientY - rect.top
    sim.setAim(x - layout.originX, y - layout.originY)
    if (event.type === 'pointermove' && sim.aimingSkill) {
      setTick((n) => n + 1)
      return
    }
    if (event.type !== 'pointerdown') return
    const cell = screenToCell(layout, x, y)
    if (!cell || cell.c >= sim.board.cols || cell.r >= sim.board.rows) return
    if (sim.aimingSkill) {
      sim.castSkill(cell.c, cell.r)
      audioRef.current.boom()
      setTick((n) => n + 1)
      return
    }
    if (sim.draftPhase === 'place' || sim.moveTowerId) {
      if (sim.placeOnPad(cell.c, cell.r)) audioRef.current.place()
      setTick((n) => n + 1)
      return
    }
    const tower = sim.towers.find((item) => item.c === cell.c && item.r === cell.r)
    if (tower) {
      sim.inspect(tower.id)
      setInspectOpen(true)
    } else {
      sim.inspect(null)
      setInspectOpen(false)
    }
    setTick((n) => n + 1)
  }

  const hud = sim.hud()
  const inspect = sim.towers.find((tower) => tower.id === sim.inspectId)

  const drafting = sim.phase === 'draft'

  return (
    <div className="h-full flex flex-col lg:flex-row bg-[#071226]" data-testid="game-view">
      <div className="safe-top px-2 py-2 flex items-center gap-2 lg:hidden">
        <HudChip label="Wave" value={`${Math.max(1, hud.wave)}/${hud.waves}`} />
        <HudChip label="Fort" value={`${Math.ceil(hud.hp)}+${Math.ceil(hud.shield)}`} />
        <div className="flex-1 h-3 rounded-full bg-[#0a1630] overflow-hidden border border-[#3d67ad]">
          <div className="h-full bg-[#5dffb1]" style={{ width: `${Math.min(100, (hud.xp / hud.xpToLevel) * 100)}%` }} />
        </div>
      </div>

      <div ref={wrapRef} className="relative flex-1 min-h-0">
        <canvas
          ref={canvasRef}
          data-testid="game-canvas"
          className="block w-full h-full touch-none"
          onPointerDown={pointer}
          onPointerMove={pointer}
        />
      </div>

      <aside className="safe-bottom w-full lg:w-[340px] h-[46%] lg:h-full shrink-0 p-2 lg:p-3 flex flex-col gap-2 overflow-hidden">
        <div className="flex-1 min-h-0 overflow-auto flex flex-col gap-2">
        {drafting && (
          <div className="panel p-3" data-testid="draft-panel">
            {sim.draftPhase === 'road' && (
              <>
                <div className="font-bold mb-1">Step 1 · Road / Land</div>
                <div className="text-sm text-[var(--muted)] mb-2">
                  Route length {sim.selectedOffer ? `${sim.selectedOffer.previousLength} → ${sim.selectedOffer.previewLength}` : '—'}
                  {sim.landPicksLeft > 1 ? ` · ${sim.landPicksLeft} picks left` : ''}
                </div>
                <div className="grid gap-2">
                  {sim.roadOffers.map((offer) => (
                    <button
                      key={offer.id}
                      data-testid={`road-offer-${offer.kind}`}
                      className={`tap card-chunk text-left px-3 py-2 ${sim.selectedOffer?.id === offer.id ? 'bg-[#f5b942] text-[#081428]' : 'bg-[#17305f]'}`}
                      onClick={() => { sim.selectOffer(offer.id); audioRef.current.ui(); setTick((n) => n + 1) }}
                    >
                      <div className="font-bold">{offer.title}</div>
                      <div className="text-xs opacity-80">Path {offer.previousLength} → {offer.previewLength}<span className="hidden lg:inline"> · {offer.blurb}</span></div>
                    </button>
                  ))}
                </div>
              </>
            )}
            {(sim.draftPhase === 'card' || sim.draftPhase === 'place') && (
              <>
                <div className="font-bold mb-2">Step 2 · Tower Card</div>
                <div className="grid gap-2">
                  {sim.cards.map((card) => (
                    <button
                      key={card.id}
                      data-testid={`card-${card.kind}`}
                      className={`tap card-chunk text-left px-3 py-2 ${sim.selectedCard?.id === card.id ? 'bg-[#3ee0d0] text-[#081428]' : 'bg-[#17305f]'}`}
                      onClick={() => { sim.chooseCard(card.id); audioRef.current.ui(); setTick((n) => n + 1) }}
                    >
                      <div className="font-bold">{card.title}</div>
                      <div className="text-xs opacity-80 hidden lg:block">{card.blurb}</div>
                    </button>
                  ))}
                </div>
              </>
            )}
          </div>
        )}
        <div className="hidden lg:block panel p-3">
          <div className="text-xl font-black">RoadGuard TD</div>
          <div className="text-sm text-[var(--muted)]">{config.chapter.name}</div>
          <div className="mt-2 grid grid-cols-2 gap-2 text-sm">
            <HudChip label="Wave" value={`${Math.max(1, hud.wave)}/${hud.waves}`} />
            <HudChip label="Level" value={`${hud.level}`} />
            <HudChip label="HP" value={`${Math.ceil(hud.hp)}`} />
            <HudChip label="Shield" value={`${Math.ceil(hud.shield)}`} />
          </div>
          <div className="mt-2 h-3 rounded-full bg-[#0a1630] overflow-hidden border border-[#3d67ad]">
            <div className="h-full bg-[#5dffb1]" style={{ width: `${Math.min(100, (hud.xp / hud.xpToLevel) * 100)}%` }} />
          </div>
        </div>
        <div className="text-sm px-1" data-testid="game-message">{hud.message}</div>
        {!drafting && (
        <>
        <div className="grid grid-cols-4 gap-2">
          <button data-testid="pause-btn" className="tap rounded-xl bg-[#17305f] border border-[#3d67ad] font-bold" onClick={() => { sim.setPaused(!sim.paused); setTick((n) => n + 1) }}>{sim.paused && sim.phase !== 'draft' ? 'Play' : 'Pause'}</button>
          <button data-testid="speed-btn" className="tap rounded-xl bg-[#17305f] border border-[#3d67ad] font-bold" onClick={() => { sim.cycleSpeed(); setTick((n) => n + 1) }}>{sim.speed}x</button>
          <button data-testid="auto-btn" className="tap rounded-xl bg-[#17305f] border border-[#3d67ad] font-bold" onClick={() => { sim.autoNext = !sim.autoNext; setTick((n) => n + 1) }}>{sim.autoNext ? 'Auto' : 'Hold'}</button>
          <button data-testid="mute-btn" className="tap rounded-xl bg-[#17305f] border border-[#3d67ad] font-bold" onClick={() => onMute(!muted)}>{muted ? 'Muted' : 'Sound'}</button>
        </div>
        {!inspectOpen && (
        <button data-testid="start-wave" className="tap rounded-xl bg-[#f5b942] text-[#081428] font-black" disabled={sim.phase === 'draft' || sim.waveActive || sim.phase === 'victory' || sim.phase === 'defeat'} onClick={() => { sim.startWave(); setTick((n) => n + 1) }}>
          Start Wave
        </button>
        )}
        {!inspectOpen && (
        <div className="grid grid-cols-3 gap-2">
          {config.loadout.skills.map((id) => (
            <button
              key={id}
              data-testid={`skill-${id}`}
              className={`tap rounded-xl border font-bold text-xs px-1 ${sim.aimingSkill === id ? 'bg-[#d56bff] text-[#081428]' : 'bg-[#17305f] border-[#3d67ad]'}`}
              onClick={() => { sim.armSkill(id as SkillId); setTick((n) => n + 1) }}
            >
              {SKILLS[id].name}
              <div>{(sim.skillCd[id] ?? 0) > 0 ? `${Math.ceil(sim.skillCd[id] ?? 0)}s` : 'Ready'}</div>
            </button>
          ))}
        </div>
        )}
        {inspect && inspectOpen && (
          <div className="panel p-3" data-testid="inspect-panel">
            <div className="font-bold">{TOWERS[inspect.defId].name} {inspect.star}★</div>
            <div className="text-sm text-[var(--muted)]">{CLASS_META[TOWERS[inspect.defId].classId].icon} {CLASS_META[TOWERS[inspect.defId].classId].name}</div>
            <div className="text-sm mt-1">DPS {sim.towerStats(inspect).dps.toFixed(1)} · Kills {inspect.kills}</div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              {([['first', 'First'], ['strongest', 'Strong'], ['closest', 'Close'], ['air', 'Air']] as [TargetingMode, string][]).map(([mode, label]) => (
                <button key={mode} className={`tap rounded-lg text-sm font-bold ${inspect.targeting === mode ? 'bg-[#3ee0d0] text-[#081428]' : 'bg-[#0a1630]'}`} onClick={() => { sim.setTargeting(inspect.id, mode); setTick((n) => n + 1) }}>{label}</button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-2 mt-2">
              <button className="tap rounded-xl bg-[#17305f] border border-[#3d67ad]" onClick={() => { sim.beginMove(inspect.id); setInspectOpen(false); setTick((n) => n + 1) }}>Move</button>
              <button className="tap rounded-xl bg-[#ff5d73] text-[#081428] font-bold" onClick={() => { sim.sellTower(inspect.id); setInspectOpen(false); setTick((n) => n + 1) }}>Sell</button>
            </div>
          </div>
        )}
        <div className="text-xs text-[var(--muted)] px-1 hidden lg:block">Hero: {HEROES[config.loadout.hero].name}</div>
        </>
        )}
        </div>
        {drafting && sim.draftPhase === 'road' && (
          <button data-testid="confirm-road" className="tap w-full rounded-xl bg-[#5dffb1] text-[#081428] font-bold" onClick={() => { sim.confirmRoad(); audioRef.current.place(); setTick((n) => n + 1) }}>
            Confirm Tile
          </button>
        )}
        {drafting && (sim.draftPhase === 'card' || sim.draftPhase === 'place') && (
          <button data-testid="reroll-card" className="tap w-full rounded-xl bg-[#17305f] border border-[#3d67ad] font-bold" disabled={sim.rerollsLeft <= 0 || sim.draftPhase === 'place'} onClick={() => { sim.rerollCards(); setTick((n) => n + 1) }}>
            Free Reroll ({sim.rerollsLeft})
          </button>
        )}
        <button className="tap rounded-xl bg-[#0a1630] border border-[#3d67ad]" onClick={onExit}>Leave Run</button>
      </aside>
    </div>
  )
}

function HudChip({ label, value }: { label: string; value: string }) {
  return (
    <div className="rounded-xl bg-[#102044] border border-[#3d67ad] px-2 py-1">
      <div className="text-[10px] uppercase tracking-wide text-[var(--muted)]">{label}</div>
      <div className="font-bold leading-none">{value}</div>
    </div>
  )
}
