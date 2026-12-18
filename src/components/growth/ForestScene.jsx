import { useId } from 'react'
import { mix } from '../../lib/color'
import { stageOf } from '../../lib/growth'
import { seasonOf } from '../../lib/season'
import { useTheme } from '../ThemeRoot'
import { GROUND_Y, ITEM_RENDERERS } from './items'

// Deterministic background: hazy far hills with small trees, a nearer ridge
// with a few trees at the edges (never taller than the plant), fireflies and falling bits.
const FAR_HILLS = 'M0 124Q26 110 56 118T116 112T170 116T200 110V170H0Z'
const FAR_TREES = [[8, 116, 11], [19, 114, 15], [31, 115, 10], [46, 116, 13], [128, 112, 12], [141, 113, 16], [156, 115, 11], [171, 114, 14], [186, 111, 12], [196, 110, 15]]
const MID_HILLS = 'M0 136Q22 126 46 134Q70 142 100 144Q130 142 154 133Q178 125 200 132V170H0Z'
// [x, base, height, kind]: c = conifer, r = round crown
const MID_TREES = [[6, 134, 36, 'c'], [20, 131, 28, 'c'], [36, 133, 18, 'r'], [164, 131, 20, 'r'], [180, 128, 30, 'c'], [195, 131, 38, 'c']]
const FIREFLIES = [
  [46, 96, 0, 8, 6, -9],
  [150, 84, 1.5, 10, -7, -6],
  [64, 128, 3, 9, 5, -12],
  [138, 124, 4.2, 11, -6, -8],
  [100, 52, 2.2, 12, 8, 6],
  [30, 140, 5.4, 9, 7, -5],
  [172, 108, 6, 10, -5, -10],
]
const FALLING = Array.from({ length: 9 }, (_, i) => ({ x: 14 + ((i * 47) % 172), delay: i * 1.3, dur: 8 + (i % 4) * 1.6, dx: (i % 2 ? 1 : -1) * (8 + (i % 3) * 6) }))
const GROUND_BITS = [[34, 159], [58, 163], [76, 158], [128, 160], [146, 164], [168, 158], [44, 168], [158, 170]]

/* Night and day palettes, then the season tints the trees and the ground. */
const BASE = {
  dark: { skyTop: '#0d1411', skyBottom: '#1c2a21', far: '#213325', near: '#2a422f', ground: '#141d16', grass: '#30473a', glow: '#ccd478' },
  // The meadow of the design: pale lime sky, sage and forest-green hills.
  light: { skyTop: '#f1f3d6', skyBottom: '#d2d79f', far: '#90b77d', near: '#42855b', ground: '#5b8c57', grass: '#3d6a44', glow: '#fff6c8' },
}
const SEASON = {
  spring: { dark: {}, light: { far: '#a3c98a', near: '#4f9a62' }, bits: ['#e7b6c4', '#f6f0e4', '#f2d16b'], fall: '#efc3cf' },
  summer: { dark: {}, light: {}, bits: null, fall: null },
  autumn: { dark: { far: '#2b2619', near: '#3a301d' }, light: { far: '#c4b06c', near: '#a8743f', ground: '#7a8a4a', grass: '#5d6a36' }, bits: ['#c4623a', '#d98a3d', '#a8432c'], fall: '#d9773a' },
  winter: { dark: { far: '#20272d', near: '#2a333b', ground: '#262c30', grass: '#39424a', skyTop: '#0b0e12' }, light: { skyTop: '#e3ebee', skyBottom: '#f2f4f2', far: '#a7b5b8', near: '#7f9396', ground: '#eef2f2', grass: '#c9d3d6' }, bits: null, fall: '#ffffff' },
}

/** A conifer silhouette standing at (x, base), `h` tall. */
const conifer = (x, base, h) => {
  const w = h * 0.32
  return `M${x} ${base - h}L${x - w * 0.55} ${base - h * 0.55}H${x - w * 0.3}L${x - w} ${base}H${x + w}L${x + w * 0.3} ${base - h * 0.55}H${x + w * 0.55}Z`
}
/** A round-crowned tree silhouette standing at (x, base). */
const roundTree = (x, base, h) => `M${x - 1} ${base}V${base - h * 0.4}A${h * 0.36} ${h * 0.36} 0 1 1 ${x + 1} ${base - h * 0.4}V${base}Z`

/**
 * Circular "window" into the Erdő: night sky in dark mode, daylight in light
 * mode, dressed for the season; the growing item, and — while focusing —
 * fireflies (summer nights) or petals, leaves and snow drifting down.
 */
export default function ForestScene({ item = 'tolgy', color = '#62a16a', progress = 0, alive = false, withered = false, backdrop = true, className = '' }) {
  const id = useId().replace(/:/g, '')
  const theme = useTheme()
  const Item = ITEM_RENDERERS[item] ?? ITEM_RENDERERS.tolgy
  const p = Math.min(1, Math.max(0, progress))
  const stage = stageOf(p)
  const season = seasonOf()
  const look = SEASON[season]
  const c = { ...BASE[theme], ...look[theme] }
  const night = theme === 'dark'
  const winter = season === 'winter'
  // Distance fades the far hills into the sky; the plant's own patch of ground is a touch lighter.
  const haze = mix(c.far, c.skyBottom, night ? 0.35 : 0.45)
  const mound = mix(c.ground, winter ? '#ffffff' : c.glow, night ? 0.08 : 0.14)

  return (
    // Ambient motion (sway, spores, glow) runs only while the scene is live; static
    // scenes — idle, icons, previews — stay still and cost nothing per frame.
    <svg viewBox={backdrop ? '0 0 200 200' : '26 22 148 148'} className={`block ${alive ? '' : 'motion-off'} ${className}`} role="img" aria-hidden={!backdrop || undefined}>
      {backdrop && (
        <>
          <defs>
            <linearGradient id={`${id}-sky`} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" stopColor={c.skyTop} />
              <stop offset="0.72" stopColor={c.skyBottom} />
            </linearGradient>
            <radialGradient id={`${id}-halo`}>
              <stop offset="0.3" stopColor="#efe4cf" stopOpacity="0.14" />
              <stop offset="1" stopColor="#efe4cf" stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-mound`}>
              <stop offset="0" stopColor={mound} />
              <stop offset="0.55" stopColor={mound} stopOpacity="0.7" />
              <stop offset="1" stopColor={mound} stopOpacity="0" />
            </radialGradient>
            <radialGradient id={`${id}-vignette`} cx="0.5" cy="0.55" r="0.62">
              <stop offset="0.62" stopColor="#000" stopOpacity="0" />
              <stop offset="1" stopColor="#000" stopOpacity={night ? 0.24 : 0.14} />
            </radialGradient>
            <radialGradient id={`${id}-glow`} cx="0.5" cy="0.62" r="0.5">
              <stop offset="0" stopColor={c.glow} stopOpacity={night ? 0.35 : 0.55} />
              <stop offset="1" stopColor={c.glow} stopOpacity="0" />
            </radialGradient>
          </defs>
          <rect width="200" height="200" fill={`url(#${id}-sky)`} />
          {night ? (
            <>
              {[[30, 30, 0.8], [62, 18, 0.6], [118, 24, 0.9], [178, 34, 0.6], [92, 40, 0.7], [44, 56, 0.6], [168, 70, 0.7], [76, 30, 0.5], [132, 12, 0.6]].map(([x, y, r]) => (
                <circle key={`${x}${y}`} cx={x} cy={y} r={r} fill="#f3ebdf" opacity="0.7" />
              ))}
              {/* A crescent moon with a faint halo */}
              <circle cx="150" cy="44" r="22" fill={`url(#${id}-halo)`} />
              <circle cx="150" cy="44" r="7.5" fill="#efe4cf" opacity="0.9" />
              <circle cx="153.6" cy="41.4" r="6.6" fill={mix(c.skyTop, c.skyBottom, 0.28)} />
            </>
          ) : (
            <>
              <circle cx="150" cy="44" r="22" fill="#fff6dc" opacity="0.55" />
              <circle cx="150" cy="44" r="11" fill={winter ? '#fffdf5' : '#fff1c2'} />
              <path d="M30 40q8-8 18-3 6-6 14 0 8 0 8 7H28q-4-2 2-4Z" fill="#ffffff" opacity="0.75" />
              <path d="M104 26q6-5 13-2 5-4 10 1 6 0 6 5h-31q-3-2 2-4Z" fill="#ffffff" opacity="0.55" />
            </>
          )}
          {/* Far hills, hazy with distance */}
          <path d={FAR_HILLS} fill={haze} />
          {FAR_TREES.map(([x, base, h]) => (
            <path key={`f${x}`} d={conifer(x, base, h)} fill={haze} />
          ))}
          <ellipse
            className="glow-pulse"
            cx="100"
            cy="120"
            rx="90"
            ry="70"
            fill={`url(#${id}-glow)`}
            style={{ opacity: 0.25 + 0.75 * p, transition: 'opacity 2s ease' }}
          />
          {/* The nearer ridge, open in the middle so the plant stands clear */}
          <path d={MID_HILLS} fill={c.far} />
          {MID_TREES.map(([x, base, h, kind]) => (
            <g key={`m${x}`}>
              <path d={kind === 'c' ? conifer(x, base, h) : roundTree(x, base, h)} fill={c.near} />
              {winter && kind === 'c' && <path d={`M${x} ${base - h}l-${h * 0.14} ${h * 0.3}h${h * 0.28}Z`} fill="#f4f7f8" opacity={night ? 0.5 : 0.95} />}
            </g>
          ))}
          {/* The ground, with a soft rise where the plant grows */}
          <path d={`M0 ${GROUND_Y - 2}Q50 ${GROUND_Y - 10} 100 ${GROUND_Y - 3}T200 ${GROUND_Y - 6}V200H0Z`} fill={c.ground} />
          <ellipse cx="100" cy={GROUND_Y + 1} rx="70" ry="12" fill={`url(#${id}-mound)`} />
          <path
            d="M24 158l2-6 2 6M44 160l1.5-5 1.5 5M156 158l2-6 2 6M176 160l1.5-5 1.5 5M134 162l1.5-4 1.5 4M60 163l1.5-4 1.5 4M80 168l1.5-4 1.5 4M122 168l1.5-4 1.5 4"
            stroke={c.grass}
            strokeWidth="1.2"
            fill="none"
          />
          {look.bits &&
            GROUND_BITS.map(([x, y], i) =>
              season === 'spring' ? (
                <circle key={x} cx={x} cy={y} r="1.6" fill={look.bits[i % 3]} />
              ) : (
                <ellipse key={x} cx={x} cy={y} rx="2.6" ry="1.2" fill={look.bits[i % 3]} transform={`rotate(${(i * 37) % 60 - 30} ${x} ${y})`} />
              ),
            )}
          {winter && <path d={`M0 ${GROUND_Y + 2}Q50 ${GROUND_Y - 6} 100 ${GROUND_Y + 1}T200 ${GROUND_Y - 3}V${GROUND_Y + 8}H0Z`} fill="#f4f7f8" opacity={night ? 0.25 : 0.9} />}
          {/* Vignette: draws the eye to the middle */}
          <rect width="200" height="200" fill={`url(#${id}-vignette)`} />
        </>
      )}

      {withered ? (
        // A failed session: the plant as far as it got, drained of colour and drooping.
        <g filter={`url(#${id}-withered)`} style={{ transform: 'rotate(-9deg) scaleY(0.94)', transformOrigin: `100px ${GROUND_Y}px` }}>
          <defs>
            <filter id={`${id}-withered`}>
              <feColorMatrix type="saturate" values="0.05" />
              <feComponentTransfer>
                <feFuncR type="linear" slope="0.62" intercept="0.06" />
                <feFuncG type="linear" slope="0.5" intercept="0.03" />
                <feFuncB type="linear" slope="0.38" />
              </feComponentTransfer>
            </filter>
          </defs>
          <Item p={p} color={color} />
        </g>
      ) : (
        <Item p={p} color={color} />
      )}

      {backdrop && alive && (
        <>
          <circle key={stage} className="stage-bloom" cx="100" cy="118" r="34" fill="none" stroke="#ccd478" strokeWidth="0.8" />
          {look.fall
            ? FALLING.map((f, i) => (
                <ellipse
                  key={f.x}
                  className="fall"
                  cx={f.x}
                  cy="-6"
                  rx={winter ? 1.3 : 2.2}
                  ry={winter ? 1.3 : 1.1}
                  fill={look.fall}
                  opacity={winter && !night ? 0.95 : 0.85}
                  style={{ '--delay': `${f.delay}s`, '--dur': `${f.dur}s`, '--dx': `${f.dx}px`, '--rot': `${i % 2 ? 220 : -200}deg` }}
                />
              ))
            : FIREFLIES.map(([cx, cy, delay, dur, dx, dy]) => (
                <circle
                  key={`${cx}-${cy}`}
                  className="firefly"
                  cx={cx}
                  cy={cy}
                  r="1.3"
                  fill={night ? '#f3ebdf' : '#fff8d6'}
                  style={{ '--delay': `${delay}s`, '--dur': `${dur}s`, '--dx': `${dx}px`, '--dy': `${dy}px` }}
                />
              ))}
        </>
      )}
    </svg>
  )
}
