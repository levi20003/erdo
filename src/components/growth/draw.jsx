import { mix } from '../../lib/color'

/*
 * Drawing helpers for the growth items: scalloped foliage clumps, tapered trunks
 * and limbs, and a shared three-tone palette. Everything is deterministic (no
 * Math.random), so a plant always looks the same and re-renders change nothing.
 */
export const GROUND_Y = 155

const f = (n) => Math.round(n * 10) / 10
/** Stable pseudo-random number in [0, 1) for a seed. */
const rnd = (seed) => {
  const x = Math.sin(seed * 127.1 + 311.7) * 43758.5453
  return x - Math.floor(x)
}

/**
 * Foliage outline: a circle of `lobes` soft bumps, slightly irregular, around
 * (cx, cy). `squash` < 1 flattens it vertically.
 */
// Shapes are fixed per plant, so each outline is worked out once (the forest view can show 150 plants).
const clouds = new Map()

export function cloud(cx, cy, r, seed = 1, lobes = Math.max(5, Math.round(r / 3.2)), squash = 1) {
  const key = `${cx} ${cy} ${r} ${seed} ${lobes} ${squash}`
  let d = clouds.get(key)
  if (!d) clouds.set(key, (d = outline(cx, cy, r, seed, lobes, squash)))
  return d
}

function outline(cx, cy, r, seed, lobes, squash) {
  const pts = Array.from({ length: lobes }, (_, i) => {
    const a = ((i + rnd(seed + i) * 0.35) / lobes) * Math.PI * 2 - Math.PI / 2
    const rr = r * (0.84 + rnd(seed * 3.7 + i) * 0.12)
    return [cx + Math.cos(a) * rr, cy + Math.sin(a) * rr * squash]
  })
  let d = `M${f(pts[0][0])} ${f(pts[0][1])}`
  pts.forEach(([x1, y1], i) => {
    const [x2, y2] = pts[(i + 1) % lobes]
    const mx = (x1 + x2) / 2
    const my = (y1 + y2) / 2
    const len = Math.hypot(mx - cx, (my - cy) / squash) || 1
    const bulge = r * (0.26 + rnd(seed + i * 5.3) * 0.1)
    d += `Q${f(mx + ((mx - cx) / len) * bulge)} ${f(my + ((my - cy) / len) * bulge * squash)} ${f(x2)} ${f(y2)}`
  })
  return `${d}Z`
}

/**
 * A tapered limb from (x1, y1) to (x2, y2), bending through (cx, cy):
 * `w1` wide at the base, `w2` at the tip, rounded at the end.
 */
export function limb(x1, y1, cx, cy, x2, y2, w1, w2 = w1 * 0.35) {
  const n = (ax, ay, bx, by) => {
    const dx = bx - ax
    const dy = by - ay
    const l = Math.hypot(dx, dy) || 1
    return [-dy / l, dx / l]
  }
  const [n1x, n1y] = n(x1, y1, cx, cy)
  const [n2x, n2y] = n(cx, cy, x2, y2)
  const wm = (w1 + w2) / 2
  const [nmx, nmy] = [(n1x + n2x) / 2, (n1y + n2y) / 2]
  const h1 = w1 / 2
  const h2 = w2 / 2
  const hm = wm / 2
  return (
    `M${f(x1 + n1x * h1)} ${f(y1 + n1y * h1)}` +
    `Q${f(cx + nmx * hm)} ${f(cy + nmy * hm)} ${f(x2 + n2x * h2)} ${f(y2 + n2y * h2)}` +
    `A${f(h2)} ${f(h2)} 0 0 1 ${f(x2 - n2x * h2)} ${f(y2 - n2y * h2)}` +
    `Q${f(cx - nmx * hm)} ${f(cy - nmy * hm)} ${f(x1 - n1x * h1)} ${f(y1 - n1y * h1)}Z`
  )
}

/**
 * A trunk standing on the ground at x: flared roots, tapering to `top`, leaning
 * by `lean` at the top. Returns the outline and the shaded right-hand side.
 */
export function trunk(x, top, base, tip, lean = 0) {
  const g = GROUND_Y
  const mid = (g + top) / 2
  const outline =
    `M${f(x - base - 5)} ${g}C${f(x - base - 1)} ${g - 1} ${f(x - base)} ${g - 5} ${f(x - base * 0.82)} ${g - 14}` +
    `Q${f(x - tip * 1.6 + lean * 0.4)} ${f(mid)} ${f(x - tip + lean)} ${f(top)}` +
    `Q${f(x + lean)} ${f(top - tip)} ${f(x + tip + lean)} ${f(top)}` +
    `Q${f(x + tip * 1.6 + lean * 0.4)} ${f(mid)} ${f(x + base * 0.82)} ${g - 14}` +
    `C${f(x + base)} ${g - 5} ${f(x + base + 1)} ${g - 1} ${f(x + base + 5)} ${g}Z`
  const shade =
    `M${f(x + base * 0.15)} ${g}Q${f(x + tip * 0.4 + lean * 0.4)} ${f(mid)} ${f(x + tip * 0.2 + lean)} ${f(top + 1)}` +
    `L${f(x + tip + lean)} ${f(top)}Q${f(x + tip * 1.6 + lean * 0.4)} ${f(mid)} ${f(x + base * 0.82)} ${g - 14}` +
    `C${f(x + base)} ${g - 5} ${f(x + base + 1)} ${g - 1} ${f(x + base + 5)} ${g}Z`
  return { outline, shade }
}

/** Shadow, body and light tones for foliage of a colour: cool shadows, warm light. */
export function tones(color) {
  return {
    deep: mix(color, '#0f2420', 0.5),
    shadow: mix(color, '#1b3a34', 0.3),
    body: color,
    light: mix(color, '#fff3b0', 0.3),
    shine: mix(color, '#fffbe6', 0.55),
  }
}

/**
 * Foliage with volume, from clumps [x, y, r, squash?]. Drawn in passes — every
 * clump's dark rim, then the bodies, then the lit tops — so the clumps of one
 * group merge into a single mass; draw groups back to front for depth.
 */
export function Foliage({ list, tone, seed = 1, lit = true }) {
  const key = (x, y, k) => `${k}${x}-${y}`
  return (
    <>
      {list.map(([x, y, r, s = 1], i) => (
        <path key={key(x, y, 's')} d={cloud(x + r * 0.06, y + r * 0.1, r, seed + i * 7, undefined, s)} fill={tone.shadow} />
      ))}
      {lit &&
        list.map(([x, y, r, s = 1], i) => (
          <path key={key(x, y, 'l')} d={cloud(x - r * 0.07, y - r * 0.1, r * 0.9, seed + i * 7 + 3, undefined, s)} fill={tone.light} />
        ))}
      {list.map(([x, y, r, s = 1], i) => (
        <path key={key(x, y, 'b')} d={cloud(x + r * 0.03, y + r * 0.03, r * 0.8, seed + i * 7 + 3, undefined, s)} fill={tone.body} />
      ))}
    </>
  )
}

/** A soft contact shadow on the ground under a plant. */
export function GroundShadow({ rx, x = 100, opacity = 0.22 }) {
  return <ellipse cx={x} cy={GROUND_Y + 1} rx={rx} ry={rx * 0.11 + 1.2} fill="#0b1a10" opacity={opacity} />
}

/** A little mound of soil a seed rests on. */
export function Soil({ x = 100, w = 14 }) {
  return (
    <>
      <path d={`M${x - w} ${GROUND_Y + 1}Q${x} ${GROUND_Y - w * 0.42} ${x + w} ${GROUND_Y + 1}Z`} fill="#6b4f36" />
      <path d={`M${x - w * 0.6} ${GROUND_Y - w * 0.12}Q${x - w * 0.1} ${GROUND_Y - w * 0.36} ${x + w * 0.35} ${GROUND_Y - w * 0.22}`} stroke="#8a6a4a" strokeWidth="1.2" fill="none" strokeLinecap="round" />
    </>
  )
}

/**
 * A pointed leaf starting at (x, y), `len` long, pointing at `deg` degrees
 * (0 = right, -90 = up); `width` is its widest point as a share of the length.
 */
export function leaf(x, y, len, deg, width = 0.42) {
  const a = (deg * Math.PI) / 180
  const [ca, sa] = [Math.cos(a), Math.sin(a)]
  const p = (u, v) => `${f(x + u * ca - v * sa)} ${f(y + u * sa + v * ca)}`
  const w = len * width
  return `M${p(0, 0)}C${p(len * 0.28, -w)} ${p(len * 0.78, -w * 0.75)} ${p(len, 0)}C${p(len * 0.78, w * 0.75)} ${p(len * 0.28, w)} ${p(0, 0)}Z`
}
