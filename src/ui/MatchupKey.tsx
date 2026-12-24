import { CLASS_META } from '../game/matchup'

export function MatchupKey() {
  return (
    <div className="panel p-3 text-sm" data-testid="matchup-key">
      <div className="font-bold mb-1">Class Matchups</div>
      <div className="text-[var(--muted)] mb-2">Strong +20% damage. Weak -20% damage.</div>
      <div className="flex flex-wrap gap-2">
        {(['vanguard', 'swift', 'elemental'] as const).map((id) => (
          <span key={id} className="card-chunk px-2 py-1" style={{ background: CLASS_META[id].color, color: '#081428' }}>
            {CLASS_META[id].icon} {CLASS_META[id].name}
          </span>
        ))}
      </div>
      <div className="mt-2">Vanguard beats Swift, Swift beats Elemental, Elemental beats Vanguard.</div>
    </div>
  )
}
