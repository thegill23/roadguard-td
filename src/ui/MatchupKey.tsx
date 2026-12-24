import { CLASS_META } from '../game/matchup'

export function MatchupKey() {
  return (
    <div className="panel p-3 text-sm" data-testid="matchup-key">
      <div className="font-bold mb-1">Class Matchups</div>
      <div className="text-[var(--muted)] mb-2">Strong +20% damage. Weak -20% damage.</div>
      <div className="flex flex-wrap gap-2">
        {(['vanguard', 'swift', 'elemental'] as const).map((id) => (
          <span key={id} className="rounded-full border-2 border-[#1a120c] px-3 py-1 font-black" style={{ background: CLASS_META[id].color, color: '#1a120c' }}>
            {CLASS_META[id].name}
          </span>
        ))}
      </div>
      <div className="mt-2">Vanguard beats Swift, Swift beats Elemental, Elemental beats Vanguard.</div>
    </div>
  )
}
