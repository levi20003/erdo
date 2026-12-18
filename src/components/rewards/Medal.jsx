import { useId } from 'react'
import { tierOf } from '../../lib/badges'
import Icon from '../ui/Icon'

const RIMS = {
  bronze: ['#e2a272', '#9a5a32'],
  silver: ['#eef2f4', '#8c99a1'],
  gold: ['#f8de7e', '#c48a26'],
}

/**
 * A badge as a medal: a metal rim by tier (bronze / silver / gold) around a
 * green disc with the badge's glyph. Not earned yet: a grey disc, a lock, and
 * the progress drawn around it.
 */
export default function Medal({ badge, size = 64, className = '' }) {
  const id = useId().replace(/:/g, '')
  const [light, dark] = RIMS[tierOf(badge)]
  const p = Math.min(1, badge.value / badge.target)
  const r = 30
  const c = 2 * Math.PI * r
  return (
    <span aria-hidden="true" className={`relative inline-grid shrink-0 place-items-center ${className}`} style={{ width: size, height: size }}>
      <svg viewBox="0 0 64 64" width={size} height={size} className="absolute inset-0 overflow-visible">
        <defs>
          <linearGradient id={`${id}-rim`} x1="0" y1="0" x2="1" y2="1">
            <stop offset="0" stopColor={light} />
            <stop offset="1" stopColor={dark} />
          </linearGradient>
          <linearGradient id={`${id}-disc`} x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="#4fae6f" />
            <stop offset="1" stopColor="#256a40" />
          </linearGradient>
        </defs>
        {badge.done ? (
          <>
            <circle cx="32" cy="32" r="31" fill={`url(#${id}-rim)`} />
            <circle cx="32" cy="32" r="25.5" fill={`url(#${id}-disc)`} stroke="rgb(0 0 0 / 0.18)" strokeWidth="1" />
            <path d="M14 24a20 20 0 0 1 36 0" fill="none" stroke="#fff" strokeOpacity="0.28" strokeWidth="2.4" strokeLinecap="round" />
          </>
        ) : (
          <>
            <circle cx="32" cy="32" r="26" fill="rgb(var(--z800))" />
            <circle cx="32" cy="32" r={r} fill="none" stroke="rgb(var(--z800))" strokeWidth="3" />
            {p > 0 && (
              <circle
                cx="32"
                cy="32"
                r={r}
                fill="none"
                stroke="rgb(var(--sand))"
                strokeWidth="3"
                strokeLinecap="round"
                strokeDasharray={c}
                strokeDashoffset={c * (1 - p)}
                transform="rotate(-90 32 32)"
              />
            )}
          </>
        )}
      </svg>
      <Icon name={badge.icon} size={size * 0.38} strokeWidth={2} className={`relative ${badge.done ? 'text-white drop-shadow' : 'text-zinc-500'}`} />
      {!badge.done && (
        <span className="absolute -bottom-0.5 -right-0.5 grid size-[38%] place-items-center rounded-full bg-zinc-900 text-zinc-500 ring-2 ring-zinc-900">
          <Icon name="lock" size={size * 0.17} strokeWidth={2.2} />
        </span>
      )}
    </span>
  )
}
