import { useCallback, useEffect, useMemo, useState } from 'react'
import { CHAPTERS, chapterById } from './game/chapters'
import { ALL_HEROES, ALL_SKILLS, ALL_TOWERS, HEROES, PRESET_LOADOUTS, SKILLS, TOWERS } from './game/catalog'
import { chicagoDateKey, dailyChallenge, formatCountdown, msUntilNextChicagoMidnight } from './game/daily'
import { GameSim, type RunConfig } from './game/sim'
import { wavePreview, generateWaves } from './game/waves'
import {
  AVATARS,
  COLORS,
  activeProfile,
  exportSave,
  importSave,
  loadSave,
  makeProfile,
  persist,
  type PlayerProfile,
  type SaveData,
} from './storage/profiles'
import { GameView } from './ui/GameView'
import { HomePreview } from './ui/HomePreview'
import { MatchupKey } from './ui/MatchupKey'
import { ClassBadge, HeroPortrait, SkillPortrait, TowerPortrait } from './ui/Portrait'
import type { DeckLoadout, GameMode, HeroId, SkillId, TowerId } from './game/types'

type Screen = 'home' | 'deck' | 'campaign' | 'daily' | 'brawl' | 'board' | 'settings' | 'game' | 'results'

export default function App() {
  const [save, setSave] = useState<SaveData>(() => loadSave())
  const [screen, setScreen] = useState<Screen>('home')
  const [chapterId, setChapterId] = useState(1)
  const [run, setRun] = useState<RunConfig | null>(null)
  const [result, setResult] = useState<GameSim | null>(null)
  const [liveSim, setLiveSim] = useState<GameSim | null>(null)
  const [countdown, setCountdown] = useState(msUntilNextChicagoMidnight())
  const profile = activeProfile(save)
  const daily = useMemo(() => dailyChallenge(chicagoDateKey()), [screen])

  useEffect(() => { persist(save) }, [save])
  useEffect(() => {
    const id = window.setInterval(() => setCountdown(msUntilNextChicagoMidnight()), 1000)
    return () => window.clearInterval(id)
  }, [])
  useEffect(() => {
    if ('serviceWorker' in navigator) void navigator.serviceWorker.register('./sw.js')
  }, [])

  const updateProfile = (patch: Partial<PlayerProfile> | ((current: PlayerProfile) => PlayerProfile)) => {
    setSave((current) => {
      const nextProfiles = current.profiles.map((item) => {
        if (item.id !== current.activeProfileId) return item
        return typeof patch === 'function' ? patch(item) : { ...item, ...patch }
      })
      return { ...current, profiles: nextProfiles }
    })
  }

  const startRun = (mode: GameMode, chapter = chapterById(chapterId), seed?: number) => {
    const dailySpec = mode === 'daily' ? dailyChallenge(chicagoDateKey()) : undefined
    const chosen = dailySpec ? chapterById(dailySpec.chapterId) : chapter
    setRun({
      mode,
      chapter: chosen,
      seed: seed ?? dailySpec?.seed ?? (Date.now() % 1_000_000_000),
      loadout: profile.loadout,
      daily: dailySpec,
    })
    setLiveSim(null)
    setResult(null)
    setScreen('game')
  }

  const finishRun = useCallback((sim: GameSim) => {
    setResult(sim)
    setScreen('results')
    updateProfile((current) => {
      const next = { ...current, campaign: { ...current.campaign }, daily: { ...current.daily } }
      if (sim.config.mode === 'campaign' || sim.config.mode === 'endless') {
        const key = String(sim.config.chapter.id)
        const prev = next.campaign[key] ?? { stars: 0, wave: 0, time: 0 }
        next.campaign[key] = {
          stars: Math.max(prev.stars, sim.starsEarned()),
          wave: Math.max(prev.wave, sim.waveIndex),
          time: prev.time === 0 ? sim.time : Math.min(prev.time, sim.time || prev.time),
        }
      }
      if (sim.config.mode === 'brawl') {
        next.brawl = {
          score: Math.max(current.brawl.score, sim.score),
          time: current.brawl.time === 0 || (sim.phase === 'victory' && sim.time < current.brawl.time) ? sim.time : current.brawl.time,
          wave: Math.max(current.brawl.wave, sim.waveIndex),
        }
      }
      if (sim.config.mode === 'daily' && sim.config.daily) {
        const key = sim.config.daily.dateKey
        const prev = next.daily[key]
        next.daily[key] = {
          dateKey: key,
          score: Math.max(prev?.score ?? 0, sim.score),
          time: !prev || sim.time < prev.time ? sim.time : prev.time,
        }
      }
      return next
    })
  }, [])

  if (screen === 'game' && run) {
    return (
      <GameView
        config={run}
        existing={liveSim}
        muted={profile.settings.muted}
        onMute={(muted) => updateProfile((current) => ({ ...current, settings: { ...current.settings, muted } }))}
        onExit={() => setScreen('home')}
        onFinish={finishRun}
      />
    )
  }

  return (
    <div className="h-full overflow-auto safe-top safe-bottom" data-testid="app-shell">
      <header className="px-4 pt-3 pb-2 flex items-center justify-between gap-3">
        <div>
          {screen !== 'home' && <div className="logo-badge text-xl">RoadGuard TD</div>}
          <div className={`text-sm text-[var(--muted)] ${screen !== 'home' ? 'mt-1' : ''}`}>{profile.avatar} {profile.name}</div>
        </div>
        {screen !== 'home' && (
          <button className="tap btn-pop px-3 bg-[#fff6df]" onClick={() => setScreen('home')}>Home</button>
        )}
      </header>

      {screen === 'home' && (
        <main className="px-4 pb-6 grid gap-3 max-w-5xl mx-auto" data-testid="home-screen">
          <section className="panel p-3 relative overflow-hidden">
            <HomePreview />
            <div className="absolute left-4 top-4 logo-badge text-lg sm:text-2xl">RoadGuard TD</div>
            <div className="absolute left-4 bottom-4 rounded-full border-2 border-[#1a120c] bg-[#fff6df] px-3 py-1 text-sm font-bold">Build the road. Draft the guns.</div>
          </section>
          <section className="panel p-4">
            <div className="font-bold mb-2">Players</div>
            <div className="flex flex-wrap gap-2">
              {save.profiles.map((item) => (
                <button
                  key={item.id}
                  data-testid={`profile-${item.name}`}
                  className={`tap card-chunk px-3 py-2 ${item.id === profile.id ? 'outline outline-2 outline-white' : ''}`}
                  style={{ background: item.color, color: '#081428' }}
                  onClick={() => setSave((current) => ({ ...current, activeProfileId: item.id }))}
                >
                  {item.avatar} {item.name}
                </button>
              ))}
              <button data-testid="add-player" className="tap card-chunk px-3 py-2 bg-[#fff6df]" onClick={() => setScreen('settings')}>Add Player</button>
            </div>
          </section>
          <div className="grid sm:grid-cols-2 gap-3">
            <ModeCard title="Campaign" blurb="Six biomes, stars, and endless watch." testid="mode-campaign" onClick={() => setScreen('campaign')} />
            <ModeCard title="Boss Brawl" blurb="Ten fast boss waves and a clear-time chase." testid="mode-brawl" onClick={() => setScreen('brawl')} />
            <ModeCard title="Daily Challenge" blurb={`${daily.dateKey} · ${daily.buff.name}`} testid="mode-daily" onClick={() => setScreen('daily')} />
            <ModeCard title="Deck Builder" blurb="Six towers, three skills, one hero." testid="mode-deck" onClick={() => setScreen('deck')} />
            <ModeCard title="Family Leaderboard" blurb="Compare local profiles on this device." testid="mode-board" onClick={() => setScreen('board')} />
            <ModeCard title="Profile Settings" blurb="Rename, recolor, backup, or add players." testid="mode-settings" onClick={() => setScreen('settings')} />
          </div>
        </main>
      )}

      {screen === 'deck' && <DeckBuilder profile={profile} onChange={(loadout) => updateProfile({ loadout })} />}
      {screen === 'campaign' && (
        <main className="px-4 pb-6 grid gap-3 max-w-5xl mx-auto" data-testid="campaign-screen">
          {CHAPTERS.map((chapter) => {
            const best = profile.campaign[String(chapter.id)]
            const preview = wavePreview(generateWaves({ mode: 'campaign', chapter, seed: 11, waveCount: chapter.waves }))
            return (
              <button key={chapter.id} data-testid={`chapter-${chapter.id}`} className="tap panel p-4 text-left overflow-hidden" onClick={() => { setChapterId(chapter.id); startRun('campaign', chapter) }}>
                <div className="h-2 rounded-full mb-2 border border-[#1a120c]" style={{ background: `linear-gradient(90deg, ${chapter.colors.sky}, ${chapter.colors.ground}, ${chapter.colors.accent})` }} />
                <div className="flex justify-between gap-2">
                  <div className="font-black text-lg">{chapter.id}. {chapter.name}</div>
                  <div>{'★'.repeat(best?.stars ?? 0)}{'☆'.repeat(3 - (best?.stars ?? 0))}</div>
                </div>
                <div className="text-sm text-[var(--muted)]">{chapter.biome} · {chapter.waves} waves · Ground {chapter.groundPct}% / Air {chapter.airPct}%</div>
                <div className="text-sm mt-1">Class mix V{chapter.classMix.vanguard} / S{chapter.classMix.swift} / E{chapter.classMix.elemental}</div>
                <div className="text-xs mt-1">Preview pack: {preview.ground} ground, {preview.air} air, {preview.bosses} bosses</div>
              </button>
            )
          })}
        </main>
      )}
      {screen === 'brawl' && (
        <main className="px-4 pb-6 max-w-3xl mx-auto panel p-4" data-testid="brawl-screen">
          <h2 className="text-2xl font-black">Boss Brawl</h2>
          <p className="text-[var(--muted)] mt-1">Ten waves, faster drafts, giant bosses. Best score {profile.brawl.score} · best wave {profile.brawl.wave}.</p>
          <button data-testid="start-brawl" className="tap btn-pop mt-4 w-full bg-[#f5b942]" onClick={() => startRun('brawl', chapterById(6), 4242)}>Start Boss Brawl</button>
        </main>
      )}
      {screen === 'daily' && (
        <main className="px-4 pb-6 max-w-3xl mx-auto panel p-4" data-testid="daily-screen">
          <h2 className="text-2xl font-black">Daily Modifier Challenge</h2>
          <p className="mt-1">Chicago date {daily.dateKey}</p>
          <p className="text-[var(--muted)]">Next reset in {formatCountdown(countdown)}</p>
          <div className="mt-3 card-chunk p-3 bg-[#fff1c2]">
            <div className="font-bold">Buff: {daily.buff.name}</div>
            <div className="text-sm">{daily.buff.blurb}</div>
          </div>
          <div className="mt-2 grid gap-2">
            {daily.modifiers.map((mod) => (
              <div key={mod.id} className="card-chunk p-3 bg-[#fffaf0]">
                <div className="font-bold">{mod.name}</div>
                <div className="text-sm text-[var(--muted)]">{mod.blurb}</div>
              </div>
            ))}
          </div>
          <p className="text-sm mt-2">Map: {chapterById(daily.chapterId).name}</p>
          <button data-testid="start-daily" className="tap btn-pop mt-4 w-full bg-[#3ee0d0]" onClick={() => startRun('daily')}>Start Today's Challenge</button>
        </main>
      )}
      {screen === 'board' && <Leaderboard save={save} dailyKey={daily.dateKey} />}
      {screen === 'settings' && (
        <Settings
          save={save}
          profile={profile}
          onSave={setSave}
          onProfile={updateProfile}
        />
      )}
      {screen === 'results' && result && (
        <Results
          sim={result}
          onHome={() => setScreen('home')}
          onEndless={() => {
            result.continueEndless()
            setLiveSim(result)
            setRun({ ...result.config, endless: true })
            setScreen('game')
          }}
        />
      )}
    </div>
  )
}

function ModeCard({ title, blurb, onClick, testid }: { title: string; blurb: string; onClick: () => void; testid: string }) {
  return (
    <button data-testid={testid} className="tap panel p-4 text-left" onClick={onClick}>
      <div className="font-black text-lg">{title}</div>
      <div className="text-sm text-[var(--muted)]">{blurb}</div>
    </button>
  )
}

function DeckBuilder({ profile, onChange }: { profile: PlayerProfile; onChange: (loadout: DeckLoadout) => void }) {
  const loadout = profile.loadout
  const toggleTower = (id: TowerId) => {
    const has = loadout.towers.includes(id)
    const towers = has ? loadout.towers.filter((item) => item !== id) : [...loadout.towers, id].slice(0, 6)
    onChange({ ...loadout, towers })
  }
  const toggleSkill = (id: SkillId) => {
    const has = loadout.skills.includes(id)
    const skills = has ? loadout.skills.filter((item) => item !== id) : [...loadout.skills, id].slice(0, 3)
    onChange({ ...loadout, skills })
  }
  return (
    <main className="px-4 pb-6 grid gap-3 max-w-5xl mx-auto" data-testid="deck-screen">
      <MatchupKey />
      <div className="flex flex-wrap gap-2">
        {Object.entries(PRESET_LOADOUTS).map(([key, preset]) => (
          <button key={key} data-testid={`preset-${key}`} className="tap card-chunk px-3 bg-[#f5b942] text-[#081428] font-bold" onClick={() => onChange({ towers: [...preset.towers], skills: [...preset.skills], hero: preset.hero })}>
            {preset.name}
          </button>
        ))}
      </div>
      <section className="panel p-3">
        <div className="font-bold mb-2">Towers {loadout.towers.length}/6</div>
        <div className="grid sm:grid-cols-2 gap-2">
          {ALL_TOWERS.map((id) => {
            const def = TOWERS[id]
            const on = loadout.towers.includes(id)
            return (
              <button key={id} data-testid={`tower-${id}`} className={`tap card-chunk p-3 text-left flex gap-3 ${on ? 'bg-[#e7fff6] outline outline-2 outline-[#1a120c]' : 'bg-[#fffaf0]'}`} onClick={() => toggleTower(id)}>
                <TowerPortrait id={id} />
                <span>
                  <div className="font-bold">{def.name}</div>
                  <div className="mt-1 flex flex-wrap items-center gap-2">
                    <ClassBadge classId={def.classId} />
                    <span className="text-xs font-bold text-[var(--muted)]">{def.role}</span>
                  </div>
                  <div className="text-xs text-[var(--muted)] mt-1">{def.blurb}</div>
                </span>
              </button>
            )
          })}
        </div>
      </section>
      <section className="panel p-3">
        <div className="font-bold mb-2">Skills {loadout.skills.length}/3</div>
        <div className="grid sm:grid-cols-2 gap-2">
          {ALL_SKILLS.map((id) => (
            <button key={id} data-testid={`deck-skill-${id}`} className={`tap card-chunk p-3 text-left flex gap-3 ${loadout.skills.includes(id) ? 'bg-[#e7fff6]' : 'bg-[#fffaf0]'}`} onClick={() => toggleSkill(id)}>
              <SkillPortrait id={id} />
              <span>
                <div className="font-bold">{SKILLS[id].name}</div>
                <div className="text-xs text-[var(--muted)]">{SKILLS[id].blurb}</div>
              </span>
            </button>
          ))}
        </div>
      </section>
      <section className="panel p-3">
        <div className="font-bold mb-2">Hero</div>
        <div className="grid sm:grid-cols-3 gap-2">
          {ALL_HEROES.map((id) => (
            <button key={id} data-testid={`hero-${id}`} className={`tap card-chunk p-3 text-left ${loadout.hero === id ? 'bg-[#e7fff6]' : 'bg-[#fffaf0]'}`} onClick={() => onChange({ ...loadout, hero: id as HeroId })}>
              <HeroPortrait id={id} />
              <div className="font-bold mt-1">{HEROES[id].name}</div>
              <div className="mt-1"><ClassBadge classId={HEROES[id].classId} /></div>
              <div className="text-xs text-[var(--muted)]">{HEROES[id].blurb}</div>
            </button>
          ))}
        </div>
      </section>
    </main>
  )
}

function Leaderboard({ save, dailyKey }: { save: SaveData; dailyKey: string }) {
  return (
    <main className="px-4 pb-6 max-w-5xl mx-auto grid gap-3" data-testid="leaderboard-screen">
      <section className="panel p-4 overflow-auto">
        <h2 className="text-xl font-black mb-2">Campaign Stars</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-[var(--muted)]"><th>Player</th><th>Stars</th><th>Best wave</th></tr></thead>
          <tbody>
            {save.profiles.map((profile) => {
              const stars = Object.values(profile.campaign).reduce((sum, row) => sum + row.stars, 0)
              const wave = Object.values(profile.campaign).reduce((sum, row) => sum + row.wave, 0)
              return <tr key={profile.id}><td>{profile.avatar} {profile.name}</td><td>{stars}</td><td>{wave}</td></tr>
            })}
          </tbody>
        </table>
      </section>
      <section className="panel p-4 overflow-auto">
        <h2 className="text-xl font-black mb-2">Boss Brawl</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-[var(--muted)]"><th>Player</th><th>Score</th><th>Time</th><th>Wave</th></tr></thead>
          <tbody>
            {save.profiles.map((profile) => (
              <tr key={profile.id}><td>{profile.avatar} {profile.name}</td><td>{profile.brawl.score}</td><td>{profile.brawl.time ? profile.brawl.time.toFixed(1) : '—'}</td><td>{profile.brawl.wave}</td></tr>
            ))}
          </tbody>
        </table>
      </section>
      <section className="panel p-4 overflow-auto">
        <h2 className="text-xl font-black mb-2">Today's Daily · {dailyKey}</h2>
        <table className="w-full text-sm">
          <thead><tr className="text-left text-[var(--muted)]"><th>Player</th><th>Score</th><th>Time</th></tr></thead>
          <tbody>
            {save.profiles.map((profile) => {
              const row = profile.daily[dailyKey]
              return <tr key={profile.id}><td>{profile.avatar} {profile.name}</td><td>{row?.score ?? 0}</td><td>{row ? row.time.toFixed(1) : '—'}</td></tr>
            })}
          </tbody>
        </table>
      </section>
    </main>
  )
}

function Settings({ save, profile, onSave, onProfile }: { save: SaveData; profile: PlayerProfile; onSave: (save: SaveData) => void; onProfile: (patch: Partial<PlayerProfile>) => void }) {
  const [name, setName] = useState(profile.name)
  const [newName, setNewName] = useState('')
  const [backup, setBackup] = useState('')
  useEffect(() => { setName(profile.name) }, [profile.id, profile.name])
  return (
    <main className="px-4 pb-6 max-w-3xl mx-auto grid gap-3" data-testid="settings-screen">
      <section className="panel p-4 grid gap-2">
        <div className="font-bold">Edit {profile.name}</div>
        <input className="tap field" value={name} onChange={(e) => setName(e.target.value)} />
        <button className="tap btn-pop bg-[#3ee0d0]" onClick={() => onProfile({ name: name.trim() || profile.name })}>Save Name</button>
        <div className="flex flex-wrap gap-2">
          {AVATARS.map((avatar) => (
            <button key={avatar} className="tap card-chunk bg-[#fffaf0] text-xl" onClick={() => onProfile({ avatar })}>{avatar}</button>
          ))}
        </div>
        <div className="flex flex-wrap gap-2">
          {COLORS.map((color) => (
            <button key={color} className="tap rounded-full w-11 h-11 border-2 border-white" style={{ background: color }} onClick={() => onProfile({ color })} />
          ))}
        </div>
        {save.profiles.length > 1 && (
          <button className="tap btn-pop bg-[#ff5d73]" onClick={() => {
            const profiles = save.profiles.filter((item) => item.id !== profile.id)
            onSave({ ...save, profiles, activeProfileId: profiles[0]!.id })
          }}>Delete Profile</button>
        )}
      </section>
      <section className="panel p-4 grid gap-2">
        <div className="font-bold">Add Player</div>
        <input data-testid="new-player-name" className="tap field" placeholder="Player name" value={newName} onChange={(e) => setNewName(e.target.value)} />
        <button data-testid="create-player" className="tap btn-pop bg-[#f5b942]" onClick={() => {
          const created = makeProfile(newName.trim() || `Player ${save.profiles.length + 1}`)
          onSave({ ...save, profiles: [...save.profiles, created], activeProfileId: created.id })
          setNewName('')
        }}>Create Profile</button>
      </section>
      <section className="panel p-4 grid gap-2">
        <div className="font-bold">Save Backup</div>
        <button className="tap btn-pop bg-[#fff6df]" onClick={() => setBackup(exportSave(save))}>Export JSON</button>
        <textarea className="min-h-32 field" value={backup} onChange={(e) => setBackup(e.target.value)} />
        <button className="tap btn-pop bg-[#fff6df]" onClick={() => {
          try { onSave(importSave(backup)) } catch (error) { alert(error instanceof Error ? error.message : 'Import failed') }
        }}>Import JSON</button>
      </section>
    </main>
  )
}

function Results({ sim, onHome, onEndless }: { sim: GameSim; onHome: () => void; onEndless: () => void }) {
  const rows = sim.damageRows()
  const max = Math.max(1, ...rows.map((row) => row.damage))
  return (
    <main className="px-4 pb-6 max-w-3xl mx-auto panel p-4" data-testid="results-screen">
      <h2 className="text-2xl font-black">{sim.phase === 'victory' ? 'Victory' : 'Defeat'}</h2>
      <p className="text-[var(--muted)]">Score {sim.score} · Wave {sim.waveIndex} · Time {sim.time.toFixed(1)}s · Stars {sim.starsEarned()}</p>
      <h3 className="font-bold mt-4 mb-2">Damage Breakdown by Tower</h3>
      <div className="grid gap-2">
        {rows.length === 0 && <div>No damage recorded.</div>}
        {rows.map((row) => (
          <div key={row.key}>
            <div className="flex justify-between text-sm"><span>{row.name}</span><span>{row.damage}</span></div>
            <div className="h-3 rounded-full bg-[#fffaf0] border border-[#1a120c] overflow-hidden"><div className="h-full bg-[#f5b942]" style={{ width: `${(row.damage / max) * 100}%` }} /></div>
          </div>
        ))}
      </div>
      <div className="grid gap-2 mt-4">
        {sim.phase === 'victory' && sim.config.mode === 'campaign' && (
          <button data-testid="continue-endless" className="tap btn-pop bg-[#3ee0d0]" onClick={onEndless}>Continue Endless</button>
        )}
        <button className="tap btn-pop bg-[#f5b942]" onClick={onHome}>Back Home</button>
      </div>
    </main>
  )
}
