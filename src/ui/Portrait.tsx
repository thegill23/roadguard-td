import type { HeroId, SkillId, TowerId } from '../game/types'

const FRAME = { fill: '#fff6df', stroke: '#1a120c' }

export function TowerPortrait({ id, size = 48 }: { id: TowerId; size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill={FRAME.fill} stroke={FRAME.stroke} strokeWidth="3" />
      <ellipse cx="32" cy="52" rx="18" ry="5" fill="#cbb892" stroke="#1a120c" strokeWidth="2" />
      <rect x="16" y="36" width="32" height="14" rx="5" fill="#6b7788" stroke="#1a120c" strokeWidth="2.2" />
      {id === 'valkyrie' && (
        <g>
          <rect x="20" y="18" width="22" height="18" rx="6" fill="#3ee0d0" stroke="#1a120c" strokeWidth="2.2" />
          <rect x="40" y="20" width="16" height="5" rx="1.5" fill="#e8fffb" stroke="#1a120c" strokeWidth="1.6" />
          <rect x="40" y="28" width="16" height="5" rx="1.5" fill="#e8fffb" stroke="#1a120c" strokeWidth="1.6" />
          <circle cx="28" cy="27" r="3" fill="#1a120c" />
        </g>
      )}
      {id === 'prism' && (
        <g>
          <polygon points="32,10 48,26 32,40 16,26" fill="#d56bff" stroke="#1a120c" strokeWidth="2.2" />
          <circle cx="32" cy="25" r="4" fill="#f5d0fe" stroke="#1a120c" strokeWidth="1.5" />
          <rect x="40" y="23" width="14" height="4" rx="1" fill="#f5d0fe" stroke="#1a120c" strokeWidth="1.4" />
        </g>
      )}
      {id === 'mortar' && (
        <g>
          <rect x="22" y="18" width="28" height="14" rx="6" transform="rotate(-34 36 25)" fill="#f5b942" stroke="#1a120c" strokeWidth="2.2" />
          <circle cx="46" cy="16" r="4" fill="#5a3a12" stroke="#1a120c" strokeWidth="1.5" />
        </g>
      )}
      {id === 'arc' && (
        <g fill="none" stroke="#1a120c" strokeWidth="2">
          <circle cx="32" cy="24" r="13" fill="#efe4ff" />
          <circle cx="32" cy="24" r="13" />
          <circle cx="32" cy="24" r="8" stroke="#b388ff" strokeWidth="3" />
          <circle cx="32" cy="24" r="4" fill="#d56bff" />
        </g>
      )}
      {id === 'cryo' && (
        <g>
          <circle cx="32" cy="24" r="8" fill="#e0f7ff" stroke="#1a120c" strokeWidth="2" />
          <g stroke="#1a9fbf" strokeWidth="3.2" strokeLinecap="round">
            <line x1="32" y1="10" x2="32" y2="38" />
            <line x1="20" y1="17" x2="44" y2="31" />
            <line x1="44" y1="17" x2="20" y2="31" />
          </g>
        </g>
      )}
      {id === 'skyhawk' && (
        <g>
          <rect x="18" y="20" width="16" height="14" rx="4" fill="#3d4450" stroke="#1a120c" strokeWidth="2" />
          <rect x="30" y="18" width="24" height="5" rx="1.5" fill="#ffd27a" stroke="#1a120c" strokeWidth="1.6" />
          <rect x="30" y="28" width="24" height="5" rx="1.5" fill="#ffd27a" stroke="#1a120c" strokeWidth="1.6" />
          <rect x="50" y="17" width="6" height="17" rx="1.5" fill="#fff6d0" stroke="#1a120c" strokeWidth="1.5" />
        </g>
      )}
      {id === 'dronebay' && (
        <g>
          <rect x="16" y="20" width="26" height="16" rx="5" fill="#5dffb1" stroke="#1a120c" strokeWidth="2.2" />
          <rect x="22" y="26" width="14" height="4" rx="1" fill="#1a120c" />
          <ellipse cx="46" cy="16" rx="9" ry="5" fill="#d9fff0" stroke="#1a120c" strokeWidth="2" />
          <ellipse cx="50" cy="30" rx="8" ry="4.5" fill="#d9fff0" stroke="#1a120c" strokeWidth="2" />
        </g>
      )}
      {id === 'mechguard' && (
        <g>
          <rect x="16" y="16" width="28" height="20" rx="4" fill="#ffb347" stroke="#1a120c" strokeWidth="2.2" />
          <rect x="24" y="22" width="12" height="8" rx="2" fill="#5a3a12" />
          <rect x="42" y="20" width="10" height="14" rx="3" fill="#ffb347" stroke="#1a120c" strokeWidth="2" />
        </g>
      )}
      {id === 'relay' && (
        <g>
          <path d="M16 30 A16 16 0 0 1 48 30" fill="#d7ecff" stroke="#1a120c" strokeWidth="2.2" />
          <rect x="30" y="12" width="4" height="18" rx="1" fill="#3b82c4" stroke="#1a120c" strokeWidth="1.5" />
          <circle cx="32" cy="28" r="4" fill="#9ad0ff" stroke="#1a120c" strokeWidth="1.5" />
        </g>
      )}
      {id === 'inferno' && (
        <g>
          <circle cx="24" cy="26" r="10" fill="#ff7a59" stroke="#1a120c" strokeWidth="2.2" />
          <rect x="32" y="18" width="20" height="6" rx="2" fill="#ffd0a8" stroke="#1a120c" strokeWidth="1.6" />
          <rect x="32" y="28" width="20" height="6" rx="2" fill="#ffd0a8" stroke="#1a120c" strokeWidth="1.6" />
          <circle cx="54" cy="21" r="2.4" fill="#ffb347" stroke="#1a120c" strokeWidth="1.2" />
          <circle cx="54" cy="31" r="2.4" fill="#ffb347" stroke="#1a120c" strokeWidth="1.2" />
        </g>
      )}
    </svg>
  )
}

export function SkillPortrait({ id, size = 42 }: { id: SkillId; size?: number }) {
  const fill = id === 'orbital' ? '#ff8a4c' : id === 'freeze' ? '#8be9ff' : id === 'shock' ? '#d56bff' : id === 'barrier' ? '#f5b942' : '#5dffb1'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill={FRAME.fill} stroke={FRAME.stroke} strokeWidth="3" />
      {id === 'orbital' && <polygon points="32,10 39,26 56,26 42,37 48,54 32,43 16,54 22,37 8,26 25,26" fill={fill} stroke="#1a120c" strokeWidth="2.2" />}
      {id === 'freeze' && (
        <g>
          <circle cx="32" cy="32" r="16" fill={fill} stroke="#1a120c" strokeWidth="2.4" />
          <path d="M32 18 v28 M20 25 l24 14 M44 25 L20 39" stroke="#1a9fbf" strokeWidth="2.4" />
        </g>
      )}
      {id === 'shock' && <polyline points="38,10 24,32 34,32 26,54" fill="none" stroke={fill} strokeWidth="6" strokeLinejoin="round" strokeLinecap="round" />}
      {id === 'barrier' && <rect x="14" y="20" width="36" height="24" rx="5" fill={fill} stroke="#1a120c" strokeWidth="2.4" />}
      {id === 'overdrive' && <polygon points="28,10 42,10 35,28 48,28 22,56 30,34 16,34" fill={fill} stroke="#1a120c" strokeWidth="2.2" />}
    </svg>
  )
}

export function HeroPortrait({ id, size = 52 }: { id: HeroId; size?: number }) {
  const fill = id === 'jax' ? '#f5b942' : id === 'nova' ? '#3ee0d0' : '#d56bff'
  return (
    <svg width={size} height={size} viewBox="0 0 64 64" aria-hidden="true">
      <rect x="2" y="2" width="60" height="60" rx="16" fill={FRAME.fill} stroke={FRAME.stroke} strokeWidth="3" />
      <rect x="20" y="34" width="24" height="16" rx="6" fill={fill} stroke="#1a120c" strokeWidth="2.2" />
      <circle cx="32" cy="24" r="10" fill="#ffe7c2" stroke="#1a120c" strokeWidth="2.2" />
      <path d="M20 22 Q32 8 44 22" fill={fill} stroke="#1a120c" strokeWidth="2.2" />
      {id === 'jax' && <rect x="12" y="34" width="10" height="14" rx="3" fill="#ffe08a" stroke="#1a120c" strokeWidth="2" />}
      {id === 'nova' && (
        <g>
          <rect x="24" y="22" width="16" height="5" rx="1.5" fill="#134e4a" />
          <rect x="42" y="36" width="12" height="4" rx="1" fill="#e8fffb" stroke="#1a120c" strokeWidth="1.4" />
        </g>
      )}
      {id === 'volt' && <circle cx="48" cy="36" r="6" fill="#f5d0fe" stroke="#1a120c" strokeWidth="2" />}
    </svg>
  )
}

export function ClassBadge({ classId }: { classId: 'vanguard' | 'swift' | 'elemental' | 'support' }) {
  const meta = {
    vanguard: { name: 'Vanguard', color: '#f5b942' },
    swift: { name: 'Swift', color: '#3ee0d0' },
    elemental: { name: 'Elemental', color: '#d56bff' },
    support: { name: 'Support', color: '#9ad0ff' },
  }[classId]
  return (
    <span className="inline-flex items-center rounded-full border-2 border-[#1a120c] px-2 py-0.5 text-[11px] font-black" style={{ background: meta.color, color: '#1a120c' }}>
      {meta.name}
    </span>
  )
}
