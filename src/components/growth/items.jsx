import { darken, lighten, mix } from '../../lib/color'
import { cloud, Foliage, GROUND_Y, GroundShadow, leaf, limb, Soil, tones, trunk } from './draw'

/*
 * The Erdő growth items, drawn on a 200×200 canvas with the ground at y=155.
 * Every item is fully drawn; <Part> hides the pieces whose stage hasn't been
 * reached yet and fades/scales them in when it is (see .grow-part in index.css).
 * Stages begin at p = 0, 0.08, 0.3, 0.6 and 0.92 (STAGE_AT in lib/growth).
 */
export { GROUND_Y }

export function Part({ show, children }) {
  return (
    <g className="grow-part" data-show={show} style={{ transformOrigin: '50% 100%' }}>
      {children}
    </g>
  )
}

/** Wraps the growing body so it scales up smoothly from its base. */
function Grow({ scale, children }) {
  return (
    <g style={{ transform: `scale(${scale})`, transformOrigin: `100px ${GROUND_Y}px`, transition: 'transform 1.2s linear' }}>
      {children}
    </g>
  )
}

/** A trunk with its shaded side. */
function Trunk({ x = 100, top, base, tip, lean = 0, bark, shade }) {
  const t = trunk(x, top, base, tip, lean)
  return (
    <>
      <path d={t.outline} fill={bark} />
      <path d={t.shade} fill={shade} />
    </>
  )
}

/** Tapered limbs: [x1, y1, cx, cy, x2, y2, w1]. */
function Limbs({ list, fill }) {
  return list.map(([x1, y1, cx, cy, x2, y2, w]) => <path key={`${x2}${y2}`} d={limb(x1, y1, cx, cy, x2, y2, w)} fill={fill} />)
}

/** Foliage clumps [x, y, r, squash?] as one mass. */
function Clumps({ list, tone, seed = 1, lit = true }) {
  return <Foliage list={list} tone={tone} seed={seed} lit={lit} />
}

/** A young stem with two seed leaves: every tree's second stage, before it has a trunk. */
function Sprout({ top, tone, len = 17, spread = 34, stem = '#7d8a46' }) {
  return (
    <>
      <path d={`M100 ${GROUND_Y}C99 ${GROUND_Y - 12} 101.5 ${top + 16} 100 ${top}`} stroke={stem} strokeWidth="2.6" fill="none" strokeLinecap="round" />
      <path d={leaf(100, top, len, -90 - spread)} fill={tone.body} />
      <path d={leaf(100, top, len * 1.08, -90 + spread)} fill={tone.light} />
      <path d={leaf(100, top, len * 0.95, -90 - spread, 0.06)} fill={tone.shadow} opacity="0.55" />
    </>
  )
}

/* ---------------- Öreg Tölgy ---------------- */
const OAK_BARK = '#6e5640'
const OAK_SHADE = '#4f3d2d'

export function Oak({ p, color }) {
  const tone = tones(color)
  const back = tones(darken(color, 0.12))
  return (
    <>
      <GroundShadow rx={8 + 40 * p} />
      <Part show={p < 0.08}>
        <Soil />
        {/* Acorn */}
        <ellipse cx="100" cy="146" rx="5" ry="6.2" fill="#b0824e" />
        <ellipse cx="98.4" cy="145" rx="1.5" ry="3" fill="#d2a571" />
        <path d="M94 142.6a6 4.6 0 0 1 12 0Z" fill="#6e5233" />
        <path d="M96 141.2h2M99.5 140.2h2M103 141.2h1.6" stroke="#8a6a46" strokeWidth="0.9" strokeLinecap="round" />
        <path d="M100 138.2v-3" stroke="#4f3d2d" strokeWidth="1.5" strokeLinecap="round" />
      </Part>
      <Grow scale={0.42 + 0.58 * p}>
        <Part show={p >= 0.3}>
          <Trunk top={92} base={6.5} tip={2.6} bark={OAK_BARK} shade={OAK_SHADE} />
        </Part>
        <Part show={p >= 0.45}>
          <Limbs
            fill={OAK_BARK}
            list={[
              [99, 120, 88, 108, 70, 96, 4.4],
              [101, 112, 114, 100, 130, 90, 4.2],
              [100, 102, 100, 88, 94, 70, 3.6],
            ]}
          />
        </Part>
        <Part show={p >= 0.08 && p < 0.3}>
          <Sprout top={104} tone={tone} />
        </Part>
        <g className="sway">
          <Part show={p >= 0.92}>
            <Clumps tone={back} seed={40} list={[[62, 80, 12], [139, 78, 12]]} />
          </Part>
          <Part show={p >= 0.45}>
            <Clumps tone={back} seed={10} list={[[70, 95, 17], [131, 93, 17]]} />
          </Part>
          <Part show={p >= 0.7}>
            <Clumps tone={tone} seed={20} list={[[99, 48, 17], [83, 64, 19], [117, 62, 20]]} />
          </Part>
          <Part show={p >= 0.3}>
            <Clumps tone={tone} seed={1} list={[[100, 80, 25], [83, 96, 16], [118, 95, 16]]} />
          </Part>
          <Part show={p >= 0.92}>
            {[
              [78, 108],
              [121, 107],
              [104, 112],
              [138, 92],
            ].map(([x, y]) => (
              <g key={x}>
                <ellipse cx={x} cy={y + 2.6} rx="2.4" ry="3" fill="#b0824e" />
                <path d={`M${x - 2.8} ${y + 1.4}a2.8 2.2 0 0 1 5.6 0Z`} fill="#6e5233" />
              </g>
            ))}
            <path d={cloud(92, 44, 6, 3)} fill={tone.shine} opacity="0.6" />
          </Part>
        </g>
      </Grow>
    </>
  )
}

/* ---------------- Fenyves ---------------- */
/** One fir tier: a drooping skirt of branches; returns the whole tier and its shaded right half. */
function tier(cx, top, bottom, w) {
  const hw = w / 2
  const h = bottom - top
  const drop = h * 0.13
  const mid = top + h * 0.58
  const right =
    `M${cx} ${top}Q${cx + hw * 0.42} ${mid} ${cx + hw} ${bottom}` +
    `Q${cx + hw * 0.7} ${bottom - drop} ${cx + hw * 0.5} ${bottom + drop * 0.4}` +
    `Q${cx + hw * 0.26} ${bottom - drop} ${cx} ${bottom + drop * 0.65}Z`
  const full =
    `M${cx} ${top}Q${cx - hw * 0.42} ${mid} ${cx - hw} ${bottom}` +
    `Q${cx - hw * 0.7} ${bottom - drop} ${cx - hw * 0.5} ${bottom + drop * 0.4}` +
    `Q${cx - hw * 0.26} ${bottom - drop} ${cx} ${bottom + drop * 0.65}` +
    `Q${cx + hw * 0.26} ${bottom - drop} ${cx + hw * 0.5} ${bottom + drop * 0.4}` +
    `Q${cx + hw * 0.7} ${bottom - drop} ${cx + hw} ${bottom}` +
    `Q${cx + hw * 0.42} ${mid} ${cx} ${top}Z`
  const edge = `M${cx} ${top + 1}Q${cx - hw * 0.42} ${mid} ${cx - hw + 1.5} ${bottom - 1}`
  return { full, right, edge }
}

const FIR_TIERS = [
  [88, 147, 70],
  [70, 127, 58],
  [52, 107, 46],
  [36, 87, 34],
  [24, 64, 22],
]

function Fir({ color, show = [true, true, true, true, true] }) {
  const tone = tones(color)
  return (
    <>
      <Trunk top={118} base={4.2} tip={2.2} bark="#6a5038" shade="#4c3a29" />
      <g className="sway-slow">
        {FIR_TIERS.map(([top, bottom, w], i) => {
          const t = tier(100, top, bottom, w)
          const body = mix(tone.body, tone.light, i * 0.12)
          return (
            <Part key={top} show={show[i]}>
              <path d={t.full} fill={body} />
              <path d={t.right} fill={mix(tone.shadow, tone.deep, 0.25 - i * 0.05)} />
              <path d={t.edge} stroke={tone.light} strokeWidth="1.3" fill="none" strokeLinecap="round" opacity="0.7" />
            </Part>
          )
        })}
      </g>
    </>
  )
}

export function Pine({ p, color }) {
  return (
    <>
      <GroundShadow rx={8 + 44 * p} />
      <Part show={p < 0.08}>
        <Soil />
        {/* A cone with its scales */}
        <ellipse cx="100" cy="145.5" rx="4.6" ry="7" fill="#8a6440" />
        <path d="M96 142.5h8M95.6 146h8.8M96.2 149.5h7.6" stroke="#5b4129" strokeWidth="1.1" strokeLinecap="round" />
        <path d="M100 138.6v-2.6" stroke="#5b4129" strokeWidth="1.3" strokeLinecap="round" />
      </Part>
      <Part show={p >= 0.6}>
        <g transform={`translate(58 ${GROUND_Y}) scale(0.56) translate(-100 -${GROUND_Y})`}>
          <Fir color={darken(color, 0.14)} />
        </g>
      </Part>
      <Part show={p >= 0.8}>
        <g transform={`translate(146 ${GROUND_Y}) scale(0.66) translate(-100 -${GROUND_Y})`}>
          <Fir color={darken(color, 0.07)} />
        </g>
      </Part>
      <Grow scale={0.42 + 0.58 * p}>
        <Part show={p >= 0.08}>
          <Fir color={color} show={[true, p >= 0.3, p >= 0.45, p >= 0.65, p >= 0.8]} />
        </Part>
        <Part show={p >= 0.92}>
          {[
            [86, 129],
            [116, 110],
            [92, 91],
            [108, 72],
          ].map(([x, y]) => (
            <g key={x}>
              <ellipse cx={x} cy={y} rx="2.3" ry="3.6" fill="#9a7048" />
              <path d={`M${x - 1.8} ${y - 1}h3.6M${x - 1.8} ${y + 1.2}h3.6`} stroke="#6a4c30" strokeWidth="0.7" />
            </g>
          ))}
        </Part>
      </Grow>
    </>
  )
}

/* ---------------- Mohás Szikla ---------------- */
function Fern({ x, dir, color, length = 34 }) {
  // Quadratic stem with leaflets that shrink towards the tip.
  const sy = GROUND_Y
  const cx = x + dir * 4
  const cy = GROUND_Y - length * 0.85
  const ex = x + dir * length * 0.72
  const ey = GROUND_Y - length
  const at = (t) => [(1 - t) ** 2 * x + 2 * (1 - t) * t * cx + t * t * ex, (1 - t) ** 2 * sy + 2 * (1 - t) * t * cy + t * t * ey]
  return (
    <g className="sway">
      <path d={`M${x} ${sy}Q${cx} ${cy} ${ex} ${ey}`} stroke={darken(color, 0.3)} strokeWidth="1.5" fill="none" strokeLinecap="round" />
      {Array.from({ length: 8 }, (_, i) => {
        const t = 0.2 + i * 0.1
        const [lx, ly] = at(t)
        const len = 9 * (1 - t * 0.7)
        return (
          <g key={i}>
            <path d={leaf(lx, ly, len, (dir > 0 ? 0 : 180) - dir * 62, 0.3)} fill={i % 2 ? color : lighten(color, 0.1)} />
            <path d={leaf(lx, ly, len, (dir > 0 ? 0 : 180) - dir * 128, 0.3)} fill={darken(color, 0.1)} />
          </g>
        )
      })}
    </g>
  )
}

const STONE = { body: '#7a776d', light: '#9a978b', shadow: '#56544c', crack: '#44423c' }

export function MossRock({ p, color }) {
  const tone = tones(color)
  return (
    <>
      <GroundShadow rx={52} opacity={0.26} />
      <Grow scale={0.86 + 0.14 * p}>
        <Part show={p >= 0.6}>
          <Fern x={60} dir={-1} color={darken(color, 0.08)} length={38} />
          <Fern x={150} dir={1} color={darken(color, 0.16)} length={32} />
        </Part>
        {/* The boulder: body, sunlit top facet, shaded flank, cracks; a smaller stone in front */}
        <path d="M52 156C47 138 57 114 80 106C98 99 124 100 139 112C152 123 154 143 149 156Z" fill={STONE.body} />
        <path d="M60 128C66 114 80 106 98 104C114 102 128 106 136 113C122 110 104 111 90 116C78 120 68 126 60 134Z" fill={STONE.light} />
        <path d="M149 156C154 143 152 123 139 112C142 126 138 142 126 156Z" fill={STONE.shadow} />
        <path d="M116 128l7 9 4 2M88 140l-5 9" stroke={STONE.crack} strokeWidth="1.5" fill="none" strokeLinecap="round" strokeLinejoin="round" />
        <path d="M136 156C134 147 139 140 147 140C155 140 160 147 160 156Z" fill={STONE.shadow} />
        <path d="M139 147C141 143 145 141 149 142C146 144 142 146 139 150Z" fill={STONE.body} />
        <Part show={p >= 0.08}>
          {[
            [80, 132, 2.4],
            [122, 124, 2],
            [108, 142, 2.6],
            [92, 121, 1.8],
            [132, 138, 1.6],
          ].map(([cx, cy, r]) => (
            <circle key={cx} cx={cx} cy={cy} r={r} fill={tone.light} opacity="0.85" />
          ))}
        </Part>
        <Part show={p >= 0.3}>
          {/* A blanket of moss over the top, with a scalloped hem */}
          <path
            d="M64 122C72 108 92 101 112 102C126 103 137 108 142 118Q137 123 131 119Q125 125 117 120Q109 126 100 121Q92 127 84 122Q76 128 68 124Q65 126 64 122Z"
            fill={tone.shadow}
          />
          <path d="M66 119C74 106 93 100 112 101C125 102 135 107 140 115Q134 119 128 116Q121 121 113 117Q105 122 97 118Q89 123 81 119Q73 123 66 119Z" fill={tone.body} />
          <path d="M76 110C86 104 100 101 114 102C122 103 128 105 132 108C120 106 104 106 90 109C84 110 80 111 76 110Z" fill={tone.light} />
        </Part>
        <Part show={p >= 0.45}>
          {/* …spreading down the flanks */}
          <path d="M66 118C60 124 56 132 54 142Q58 140 60 136Q61 142 64 139Q64 131 70 125Z" fill={tone.shadow} />
          <path d="M66 117C61 123 57 130 56 138Q59 136 61 132Q63 136 65 133Q66 127 70 122Z" fill={tone.body} />
          <path d="M140 115C145 120 148 128 149 136Q145 134 144 130Q141 134 139 130Q139 124 136 119Z" fill={tone.shadow} />
          <path d="M139 114C143 119 146 125 147 132Q144 130 142 127Q140 130 138 127Q138 122 135 118Z" fill={tone.body} />
          <path d="M139 147C141 143 145 141 150 141C155 141 158 144 159 148Q155 146 152 148Q148 145 145 148Q142 146 139 147Z" fill={tone.body} />
        </Part>
        <Part show={p >= 0.92}>
          {[
            [86, 101, '#f6efe0'],
            [108, 97, '#f2d16b'],
            [124, 101, '#f6efe0'],
            [70, 117, '#e7b6c4'],
          ].map(([cx, cy, petal]) => (
            <g key={cx}>
              <path d={`M${cx} ${cy + 4}v-4`} stroke={tone.shadow} strokeWidth="1" />
              {[0, 72, 144, 216, 288].map((a) => (
                <ellipse key={a} cx={cx} cy={cy - 2.2} rx="1.1" ry="2" fill={petal} transform={`rotate(${a} ${cx} ${cy})`} />
              ))}
              <circle cx={cx} cy={cy} r="1" fill="#d9a441" />
            </g>
          ))}
        </Part>
      </Grow>
    </>
  )
}

/* ---------------- Erdei Gomba ---------------- */
/** A toadstool standing on the ground at x: stem, gills, a domed cap lit from the upper left. */
function Mushroom({ x, s = 1, cap, children }) {
  const capDark = darken(cap, 0.3)
  const capLight = lighten(cap, 0.28)
  return (
    <g transform={`translate(${x} ${GROUND_Y}) scale(${s})`}>
      <path d="M-6.5 0C-5.5 -12 -5 -22 -4.5 -30H4.5C5 -22 5.5 -12 6.5 0Z" fill="#f1e6d2" />
      <path d="M1.5 0C2.5 -12 2.6 -22 2.4 -30H4.5C5 -22 5.5 -12 6.5 0Z" fill="#d9c7a8" />
      <path d="M-5 -16c3 1.6 7 1.6 10 0" stroke="#cdb894" strokeWidth="1.1" fill="none" />
      <ellipse cx="0" cy="-30" rx="23" ry="4.2" fill="#dcc6a2" />
      <path d="M-27 -30C-27 -56 27 -56 27 -30C17 -26 -17 -26 -27 -30Z" fill={capDark} />
      <path d="M-25 -32.5C-25 -54 22 -55 25.5 -34C15 -31 -15 -30 -25 -32.5Z" fill={cap} />
      <path d="M-18 -40C-17 -48 -8 -51 0 -50.5C-8 -48 -14 -45 -18 -40Z" fill={capLight} />
      {children}
    </g>
  )
}

const SPOTS = [
  [-12, -38, 3.6],
  [3, -46, 4.2],
  [14, -37, 3.2],
  [-3, -36, 2.4],
  [-19, -33, 2],
]

export function Fungus({ p, color }) {
  const spores = [
    [92, 140, 0],
    [104, 132, 1.2],
    [110, 144, 2.4],
    [97, 126, 3.1],
    [86, 134, 4],
  ]
  return (
    <>
      <GroundShadow rx={10 + 34 * p} />
      <Part show={p < 0.08}>
        <Soil w={16} />
        {spores.map(([cx, cy, d]) => (
          <circle key={cx + cy} className="spore" cx={cx} cy={cy} r="1.7" fill="#efe3cf" style={{ '--delay': `${d}s` }} />
        ))}
      </Part>
      <Part show={p >= 0.08}>
        {/* Mycelium threading through the soil */}
        <path
          d="M100 157C88 158 78 155 64 158M100 157C112 159 124 155 138 158M84 157c-4 2-9 2-14 4M118 157c5 2 9 3 13 5"
          stroke="#e3cfae"
          strokeWidth="1"
          opacity="0.6"
          fill="none"
          strokeLinecap="round"
        />
      </Part>
      <Part show={p >= 0.08 && p < 0.3}>
        <Mushroom x={100} s={0.45} cap={color} />
      </Part>
      <Part show={p >= 0.65}>
        <Mushroom x={70} s={0.48} cap={darken(color, 0.12)}>
          <circle cx="-6" cy="-40" r="3.2" fill="#f6efe2" />
          <circle cx="8" cy="-37" r="2.6" fill="#f6efe2" />
        </Mushroom>
      </Part>
      <Part show={p >= 0.8}>
        <Mushroom x={135} s={0.6} cap={darken(color, 0.04)}>
          <circle cx="-8" cy="-39" r="3.4" fill="#f6efe2" />
          <circle cx="6" cy="-45" r="3.6" fill="#f6efe2" />
          <circle cx="12" cy="-35" r="2.4" fill="#f6efe2" />
        </Mushroom>
      </Part>
      <Grow scale={0.45 + 0.55 * p}>
        <Part show={p >= 0.3}>
          <Mushroom x={100} s={1.18} cap={color}>
            <Part show={p >= 0.45}>
              {SPOTS.map(([cx, cy, r]) => (
                <circle key={cx} cx={cx} cy={cy} r={r} fill="#f6efe2" />
              ))}
            </Part>
          </Mushroom>
        </Part>
      </Grow>
      <Part show={p >= 0.92}>
        <Mushroom x={154} s={0.3} cap={lighten(color, 0.06)} />
        <path d={leaf(80, 155, 11, -160, 0.38)} fill="#b0864f" />
        <path d={leaf(118, 156, 10, -20, 0.38)} fill="#7d8247" />
        <path d="M58 156l-2-8M61 156l1-9M64 156l3-7M142 156l-1-8M145 156l2-7" stroke="#6f8f3e" strokeWidth="1.3" strokeLinecap="round" />
      </Part>
    </>
  )
}

/* ---------------- Nyírfa (unlocks at 10 sessions) ---------------- */
const BIRCH_BARK = '#efede6'
const BIRCH_SHADE = '#d2cec3'
const BIRCH_MARK = '#3f3d38'

export function Birch({ p, color }) {
  const tone = tones(mix(color, '#c4d65e', 0.25))
  const back = tones(mix(color, '#7f9a4a', 0.3))
  return (
    <>
      <GroundShadow rx={7 + 30 * p} />
      <Part show={p < 0.08}>
        <Soil />
        {/* Winged seed */}
        <ellipse cx="100" cy="146" rx="2.6" ry="4" fill="#a8835a" />
        <path d="M97.4 145c-4-1-6-4-5-6 2 0 5 2 5 6ZM102.6 145c4-1 6-4 5-6-2 0-5 2-5 6Z" fill="#e3cfae" />
      </Part>
      <Grow scale={0.42 + 0.58 * p}>
        <Part show={p >= 0.3}>
          <Trunk top={72} base={4.4} tip={1.8} lean={-1} bark={BIRCH_BARK} shade={BIRCH_SHADE} />
          <path d="M95 155c1-5 1-9 2-13 1 3 3 4 5 3l1 10Z" fill="#5c574d" opacity="0.8" />
        </Part>
        <Part show={p >= 0.3}>
          <path
            d="M96.6 136h3.4M99.2 127h3.4M96.8 118h2.8M99 109h3.2M97.4 100h2.6M99.2 92h2.4M97.6 84h2"
            stroke={BIRCH_MARK}
            strokeWidth="1.5"
            strokeLinecap="round"
          />
        </Part>
        <Part show={p >= 0.45}>
          <Limbs
            fill={BIRCH_SHADE}
            list={[
              [99, 112, 92, 104, 82, 98, 2.2],
              [100, 104, 108, 96, 118, 88, 2.2],
              [99, 92, 96, 84, 90, 76, 1.8],
            ]}
          />
        </Part>
        <Part show={p >= 0.08 && p < 0.3}>
          <Sprout top={100} tone={tone} len={15} spread={26} stem="#a8a28f" />
        </Part>
        <g className="sway">
          <Part show={p >= 0.92}>
            <Clumps tone={back} seed={50} list={[[74, 82, 9, 1.2], [127, 78, 9, 1.2]]} />
          </Part>
          <Part show={p >= 0.45}>
            <Clumps tone={back} seed={12} list={[[79, 100, 11, 1.2], [122, 96, 11, 1.2]]} />
          </Part>
          <Part show={p >= 0.7}>
            <Clumps tone={tone} seed={24} list={[[100, 46, 10, 1.25], [90, 61, 12, 1.2], [111, 58, 12, 1.2]]} />
          </Part>
          <Part show={p >= 0.3}>
            <Clumps tone={tone} seed={3} list={[[100, 76, 15, 1.2], [89, 90, 12, 1.15], [112, 87, 12, 1.15]]} />
          </Part>
          <Part show={p >= 0.92}>
            {/* Catkins */}
            <path d="M84 108v6M116 104v6M96 100v5M108 90v5M80 86v5M124 82v5" stroke="#b08f63" strokeWidth="1.8" strokeLinecap="round" />
          </Part>
        </g>
      </Grow>
    </>
  )
}

/* ---------------- Cseresznyefa (unlocks at 25 sessions) ---------------- */
const CHERRY_BARK = '#5b4636'
const CHERRY_SHADE = '#3f3026'
const BLOOM = { deep: '#a86a80', shadow: '#cf8aa2', body: '#eaaabf', light: '#f8d4df', shine: '#fdebf0' }
const BLOOM_BACK = { deep: '#93586d', shadow: '#bb7590', body: '#dc98ae', light: '#efc0cf', shine: '#f8dde5' }

export function Cherry({ p, color }) {
  const tone = tones(color)
  return (
    <>
      <GroundShadow rx={8 + 40 * p} />
      <Part show={p < 0.08}>
        <Soil />
        <circle cx="100" cy="146" r="4.6" fill="#c9a27a" />
        <circle cx="98.6" cy="144.6" r="1.4" fill="#e2c19c" />
        <path d="M100 141.4c1-3 3-4 5-4" stroke="#6b8f4e" strokeWidth="1.3" fill="none" strokeLinecap="round" />
      </Part>
      <Grow scale={0.42 + 0.58 * p}>
        <Part show={p >= 0.3}>
          <Trunk top={98} base={6} tip={2.4} lean={-2} bark={CHERRY_BARK} shade={CHERRY_SHADE} />
          <path d="M96 144h4M98 134h5M96.5 124h4M98.5 114h3.5" stroke="#8a7260" strokeWidth="1" strokeLinecap="round" />
        </Part>
        <Part show={p >= 0.45}>
          <Limbs
            fill={CHERRY_BARK}
            list={[
              [99, 120, 86, 106, 70, 98, 4],
              [100, 114, 114, 102, 130, 94, 4],
              [99, 106, 97, 92, 92, 78, 3.2],
              [100, 104, 106, 90, 113, 76, 3],
            ]}
          />
        </Part>
        <Part show={p >= 0.08 && p < 0.3}>
          <Sprout top={106} tone={tone} stem="#6b5a3e" />
        </Part>
        <g className="sway">
          <Part show={p >= 0.45}>
            <Clumps tone={tones(darken(color, 0.1))} seed={14} list={[[71, 96, 14], [129, 93, 14]]} />
          </Part>
          <Part show={p >= 0.3}>
            <Clumps tone={tone} seed={4} list={[[100, 82, 22], [84, 93, 14], [116, 91, 15]]} />
          </Part>
          <Part show={p >= 0.7}>
            <Clumps tone={BLOOM_BACK} seed={26} list={[[86, 70, 15], [114, 68, 16], [100, 56, 13]]} />
          </Part>
          <Part show={p >= 0.92}>
            <Clumps tone={BLOOM} seed={60} list={[[68, 92, 12], [132, 89, 12], [100, 82, 18], [84, 96, 11], [117, 95, 11]]} />
            {[
              [78, 76],
              [96, 64],
              [120, 80],
              [108, 92],
              [70, 100],
              [134, 98],
            ].map(([cx, cy]) => (
              <g key={`${cx}${cy}`}>
                <circle cx={cx} cy={cy} r="2.6" fill="#fdf2f5" />
                <circle cx={cx} cy={cy} r="0.9" fill="#d9738f" />
              </g>
            ))}
          </Part>
        </g>
      </Grow>
      <Part show={p >= 0.92}>
        {/* Fallen petals */}
        {[
          [78, 155, -20],
          [118, 156, 15],
          [130, 153, 30],
          [62, 156, 40],
        ].map(([x, y, r]) => (
          <ellipse key={x} cx={x} cy={y} rx="2.6" ry="1.4" fill={x % 2 ? BLOOM.light : BLOOM.body} transform={`rotate(${r} ${x} ${y})`} />
        ))}
      </Part>
    </>
  )
}

/* ---------------- Napraforgó (unlocks at 3 sessions) ---------------- */
const PETALS = Array.from({ length: 16 }, (_, i) => i * 22.5)
// Seeds in a golden-angle spiral, like a real sunflower head.
const SEEDS = Array.from({ length: 34 }, (_, i) => {
  const a = i * 2.39996
  const r = Math.sqrt(i + 0.5) * 1.75
  return [Math.round(Math.cos(a) * r * 10) / 10, Math.round(Math.sin(a) * r * 10) / 10]
})
const STEM = '#6f8f3e'

export function Sunflower({ p, color }) {
  const tone = tones(color)
  const HX = 100
  const HY = 50
  return (
    <>
      <GroundShadow rx={6 + 22 * p} />
      <Part show={p < 0.08}>
        <Soil />
        <path d="M100 138c4.5 3 5.5 10 0 15-5.5-5-4.5-12 0-15Z" fill="#3b3226" />
        <path d="M100 140.5v10" stroke="#d9d2c0" strokeWidth="1" strokeLinecap="round" />
      </Part>
      <Grow scale={0.36 + 0.64 * p}>
        <g className="sway">
          <Part show={p >= 0.08}>
            <path d="M100 155C99 128 102 98 100 62" stroke={STEM} strokeWidth="4.6" fill="none" strokeLinecap="round" />
            <path d="M101.6 155C101 128 103.4 98 101.8 64" stroke={darken(STEM, 0.25)} strokeWidth="1.4" fill="none" strokeLinecap="round" />
          </Part>
          <Part show={p >= 0.08 && p < 0.3}>
            <path d={leaf(100, 64, 16, -132)} fill={tone.body} />
            <path d={leaf(100, 64, 17, -48)} fill={tone.light} />
          </Part>
          <Part show={p >= 0.3}>
            <path d={leaf(100, 128, 30, -160, 0.5)} fill={tone.shadow} />
            <path d={leaf(100, 128, 28, -160, 0.08)} fill={tone.deep} opacity="0.5" />
            <path d={leaf(101, 110, 30, -22, 0.5)} fill={tone.body} />
            <path d={leaf(101, 110, 28, -22, 0.08)} fill={tone.shadow} opacity="0.6" />
          </Part>
          <Part show={p >= 0.45}>
            <path d={leaf(100, 90, 24, -150, 0.5)} fill={tone.light} />
            <path d={leaf(100, 90, 22, -150, 0.08)} fill={tone.shadow} opacity="0.5" />
            <path d={leaf(101, 76, 20, -30, 0.5)} fill={tone.body} />
          </Part>
          <Part show={p >= 0.6 && p < 0.92}>
            {/* The bud, sepals opening, a hint of yellow */}
            <circle cx={HX} cy={HY + 8} r="10" fill={tone.shadow} />
            <path d={`M${HX - 10} ${HY + 10}L${HX} ${HY - 7}L${HX + 10} ${HY + 10}Z`} fill={tone.body} />
            <path d={`M${HX - 6} ${HY + 2}h12`} stroke="#f2c443" strokeWidth="2.2" strokeLinecap="round" />
          </Part>
          <Part show={p >= 0.92}>
            {PETALS.map((deg) => (
              <ellipse key={`b${deg}`} cx={HX} cy={HY - 17} rx="4.8" ry="11.5" fill="#e0a12c" transform={`rotate(${deg + 11.25} ${HX} ${HY})`} />
            ))}
            {PETALS.map((deg) => (
              <ellipse key={deg} cx={HX} cy={HY - 15.5} rx="4.4" ry="10.5" fill="#f6cf4f" transform={`rotate(${deg} ${HX} ${HY})`} />
            ))}
            <circle cx={HX} cy={HY} r="12.6" fill="#4a3220" />
            <circle cx={HX - 1.2} cy={HY - 1.2} r="10.5" fill="#6b4a2c" />
            {SEEDS.map(([dx, dy]) => (
              <circle key={`${dx}${dy}`} cx={HX + dx} cy={HY + dy} r="0.85" fill="#3a2716" />
            ))}
            <path d={`M${HX - 7} ${HY - 6}a9 9 0 0 1 8 -3`} stroke="#9a7048" strokeWidth="1.3" fill="none" strokeLinecap="round" />
          </Part>
        </g>
      </Grow>
    </>
  )
}

/* ---------------- Vörös juhar (unlocks at 40 sessions) ---------------- */
const MAPLE = ['#9e3b2a', '#bf5533', '#d9773a', '#eaa04a']
const MAPLE_TONE = { deep: '#6e2419', shadow: '#9e3b2a', body: '#cf5a30', light: '#ec9a47', shine: '#f7c46a' }
const MAPLE_BACK = { deep: '#5c1e16', shadow: '#842f23', body: '#a8432c', light: '#cf5a30', shine: '#e57a38' }
const MAPLE_TOP = { deep: '#8a301f', shadow: '#bf4f2c', body: '#e2763a', light: '#f5b052', shine: '#fbd27c' }
const MAPLE_BARK = '#5b4334'

/** A five-lobed maple leaf as a star polygon. */
function mapleLeaf(cx, cy, r, rot = 0) {
  const pts = Array.from({ length: 10 }, (_, i) => {
    const a = ((rot + i * 36 - 90) * Math.PI) / 180
    const rr = i % 2 ? r * 0.45 : r
    return `${(cx + rr * Math.cos(a)).toFixed(1)} ${(cy + rr * Math.sin(a)).toFixed(1)}`
  })
  return `M${pts.join('L')}Z`
}

export function Maple({ p, color }) {
  return (
    <>
      <GroundShadow rx={8 + 40 * p} />
      <Part show={p < 0.08}>
        <Soil />
        {/* A samara: the winged seed pair */}
        <circle cx="100" cy="146.5" r="2.6" fill="#8a5a3a" />
        <path d="M100 146.5c-3-6-10-9-14-8 1 5 8 9 14 8Z" fill="#c9915a" />
        <path d="M100 146.5c3-6 10-9 14-8-1 5-8 9-14 8Z" fill="#d9a46a" />
      </Part>
      <Grow scale={0.42 + 0.58 * p}>
        <Part show={p >= 0.3}>
          <Trunk top={94} base={6.2} tip={2.4} bark={MAPLE_BARK} shade="#3f2e23" />
        </Part>
        <Part show={p >= 0.45}>
          <Limbs
            fill={MAPLE_BARK}
            list={[
              [99, 122, 88, 108, 72, 98, 4.2],
              [101, 114, 114, 100, 128, 92, 4],
              [100, 104, 100, 90, 95, 72, 3.4],
            ]}
          />
        </Part>
        <Part show={p >= 0.08 && p < 0.3}>
          <path d="M100 155C99 140 101.5 118 100 104" stroke="#7a5a3e" strokeWidth="2.6" fill="none" strokeLinecap="round" />
          <path d={mapleLeaf(92, 102, 10, -14)} fill={color} />
          <path d={mapleLeaf(108, 99, 10.5, 14)} fill={lighten(color, 0.12)} />
        </Part>
        <g className="sway">
          <Part show={p >= 0.45}>
            <Clumps tone={MAPLE_BACK} seed={16} list={[[72, 96, 17], [128, 94, 17]]} />
          </Part>
          <Part show={p >= 0.7}>
            <Clumps tone={MAPLE_TOP} seed={28} list={[[100, 50, 16], [85, 64, 18], [115, 62, 19]]} />
          </Part>
          <Part show={p >= 0.3}>
            <Clumps tone={MAPLE_TONE} seed={6} list={[[100, 82, 25], [84, 97, 15], [117, 96, 15]]} />
          </Part>
          <Part show={p >= 0.92}>
            {[
              [80, 76, 5.5, 0],
              [104, 52, 5.5, 20],
              [126, 74, 5, -15],
              [94, 92, 4.6, 10],
              [66, 98, 4.6, 30],
              [134, 100, 4.6, -25],
            ].map(([x, y, r, rot]) => (
              <path key={`${x}${y}`} d={mapleLeaf(x, y, r, rot)} fill={MAPLE[3]} />
            ))}
          </Part>
        </g>
      </Grow>
      <Part show={p >= 0.92}>
        <path d={mapleLeaf(76, 153, 4, 20)} fill={MAPLE[2]} />
        <path d={mapleLeaf(123, 154, 3.6, -30)} fill={MAPLE[0]} />
        <path d={mapleLeaf(137, 151, 3, 10)} fill={MAPLE[3]} />
        <path d={mapleLeaf(62, 155, 3, -40)} fill={MAPLE[1]} />
      </Part>
    </>
  )
}

/* ---------------- Szomorúfűz (unlocks at 60 sessions) ---------------- */
const WILLOW_BARK = '#6a5640'
// Curtains hanging from the crown: [x, top, length], back row and front row.
const CURTAIN_BACK = [[64, 92, 38], [72, 90, 46], [80, 88, 52], [120, 88, 52], [128, 90, 46], [136, 92, 38], [100, 86, 44]]
const CURTAIN_FRONT = [[70, 94, 42], [78, 92, 50], [87, 92, 54], [95, 92, 50], [104, 92, 54], [113, 92, 52], [122, 92, 50], [130, 94, 42]]
const CURTAIN_TOP = [[82, 84, 32], [91, 80, 38], [100, 80, 40], [109, 80, 38], [118, 84, 32]]

/** Hanging curtains of foliage: long, narrow scalloped tongues with a few strands. */
function Curtains({ list, tone, seed }) {
  return list.map(([x, top, len], i) => {
    const r = len / 2
    return (
      <g key={x}>
        <path d={cloud(x + 0.6, top + r + 1, r * 0.92, seed + i * 3, 9, 1)} transform={`translate(${x} ${top + r}) scale(0.16 1) translate(${-x} ${-(top + r)})`} fill={tone.shadow} />
        <path d={cloud(x - 0.4, top + r - 1, r * 0.84, seed + i * 3 + 1, 9, 1)} transform={`translate(${x} ${top + r}) scale(0.13 1) translate(${-x} ${-(top + r)})`} fill={tone.body} />
        <path d={`M${x - 1} ${top + 4}q-1 ${len * 0.5} 0 ${len * 0.85}`} stroke={tone.light} strokeWidth="0.9" fill="none" strokeLinecap="round" opacity="0.8" />
      </g>
    )
  })
}

export function Willow({ p, color }) {
  const tone = tones(color)
  const back = tones(darken(color, 0.14))
  return (
    <>
      <GroundShadow rx={9 + 46 * p} />
      <Part show={p < 0.08}>
        <Soil />
        <ellipse cx="100" cy="145" rx="3.2" ry="6.5" fill="#d8d0a8" />
        <path d="M98 141l-2-1M102 143l2-1M98 147l-2 1M102 149l2 1" stroke="#b9ae80" strokeWidth="0.9" strokeLinecap="round" />
      </Part>
      <Grow scale={0.42 + 0.58 * p}>
        <Part show={p >= 0.3}>
          <Trunk top={96} base={7.5} tip={3} lean={2} bark={WILLOW_BARK} shade="#4c3d2d" />
          <path d="M97 150c1-10 0-20 2-30M103 146c0-8 1-16 0-24" stroke="#4c3d2d" strokeWidth="0.9" fill="none" opacity="0.7" />
        </Part>
        <Part show={p >= 0.08 && p < 0.3}>
          <path d="M100 155C99 140 101.5 120 100 106" stroke="#8a7a4a" strokeWidth="2.4" fill="none" strokeLinecap="round" />
          <path d={leaf(100, 106, 18, -124, 0.26)} fill={tone.body} />
          <path d={leaf(100, 106, 18, -56, 0.26)} fill={tone.light} />
          <path d={leaf(100, 112, 14, -150, 0.26)} fill={tone.shadow} />
          <path d={leaf(100, 112, 14, -30, 0.26)} fill={tone.body} />
        </Part>
        <Part show={p >= 0.45}>
          <Limbs
            fill={WILLOW_BARK}
            list={[
              [101, 106, 88, 88, 70, 90, 4.2],
              [101, 104, 114, 86, 132, 90, 4.2],
            ]}
          />
        </Part>
        <g className="sway-slow">
          <Part show={p >= 0.6}>
            <Curtains list={CURTAIN_BACK} tone={back} seed={30} />
            <Clumps tone={back} seed={18} list={[[74, 88, 14, 0.6], [126, 88, 14, 0.6]]} />
          </Part>
          <Part show={p >= 0.3}>
            <Clumps tone={tone} seed={8} list={[[100, 80, 24, 0.55], [84, 86, 15, 0.6], [116, 86, 15, 0.6]]} />
            <Curtains list={CURTAIN_FRONT} tone={tone} seed={10} />
          </Part>
          <Part show={p >= 0.92}>
            <Clumps tone={tone} seed={50} list={[[100, 70, 16, 0.6]]} />
            <Curtains list={CURTAIN_TOP} tone={tones(lighten(color, 0.06))} seed={60} />
          </Part>
        </g>
      </Grow>
    </>
  )
}

/* ---------------- Mamutfenyő (unlocks at 100 sessions) ---------------- */
const SEQUOIA_BARK = '#8f4e33'
const SEQUOIA_SHADE = '#6b3826'

export function Sequoia({ p, color }) {
  const tone = tones(darken(color, 0.1))
  const lit = tones(color)
  return (
    <>
      <GroundShadow rx={7 + 30 * p} />
      <Part show={p < 0.08}>
        <Soil />
        <ellipse cx="100" cy="145" rx="4.4" ry="6" fill="#8a5a3a" />
        <path d="M96 143h8M95.6 146.5h8.8M96.6 150h6.8" stroke="#5b3a24" strokeWidth="1" />
      </Part>
      <Grow scale={0.32 + 0.68 * p}>
        <Part show={p >= 0.08 && p < 0.3}>
          <path d="M100 155C99 120 101.5 70 100 36" stroke="#8a5a3a" strokeWidth="3" fill="none" strokeLinecap="round" />
        </Part>
        <Part show={p >= 0.3}>
          <Trunk top={50} base={8.5} tip={2.4} bark={SEQUOIA_BARK} shade={SEQUOIA_SHADE} />
          <path d="M97.5 150V60M101 146V72M95.5 152V110" stroke="#5a2e1f" strokeWidth="0.9" opacity="0.6" />
        </Part>
        <g className="sway-slow">
          <Part show={p >= 0.08 && p < 0.3}>
            <Clumps tone={lit} seed={70} list={[[100, 34, 7, 1.3]]} />
          </Part>
          <Part show={p >= 0.92}>
            <Clumps tone={tone} seed={80} list={[[80, 122, 12, 0.6], [120, 118, 12, 0.6]]} />
          </Part>
          <Part show={p >= 0.6}>
            <Clumps tone={tone} seed={34} list={[[84, 110, 14, 0.7], [116, 106, 14, 0.7], [87, 88, 13, 0.75], [113, 84, 13, 0.75], [91, 68, 11, 0.8], [109, 64, 11, 0.8]]} />
          </Part>
          <Part show={p >= 0.3}>
            <Clumps tone={lit} seed={9} list={[[100, 100, 12, 0.85], [100, 80, 11, 0.85], [100, 61, 9, 0.9], [100, 46, 7, 1]]} />
          </Part>
          <Part show={p >= 0.92}>
            <Clumps tone={lit} seed={90} list={[[94, 48, 8, 0.9], [106, 46, 8, 0.9], [100, 34, 7, 1], [100, 25, 5, 1.2]]} />
          </Part>
        </g>
      </Grow>
    </>
  )
}

export const ITEM_RENDERERS = {
  tolgy: Oak,
  fenyves: Pine,
  szikla: MossRock,
  gomba: Fungus,
  napraforgo: Sunflower,
  nyir: Birch,
  cseresznye: Cherry,
  juhar: Maple,
  fuz: Willow,
  mamutfenyo: Sequoia,
}
