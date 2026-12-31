// Generated sprites (public/sprites), with the first vector art kept for comparison.
import { MIX, TABLES } from './game'

const INK = '#08202f'

// ?sprites=0 goes back to the first vector art, to compare both looks.
const SPRITES = new URLSearchParams(location.search).get('sprites') !== '0'

export const WORLDS: Record<number, { name: string; color: string; shade: string; look: 'ring' | 'stripes' | 'craters' | 'caps' }> = {
  2: { name: 'Duo', color: '#ff9f5a', shade: '#e97b3a', look: 'craters' },
  3: { name: 'Trèfle', color: '#6fd08c', shade: '#46ac68', look: 'caps' },
  4: { name: 'Quadra', color: '#ffd04a', shade: '#eaab21', look: 'stripes' },
  5: { name: 'Penta', color: '#ff8fb1', shade: '#e8668f', look: 'ring' },
  6: { name: 'Hexa', color: '#6cc7f2', shade: '#3ba0d4', look: 'craters' },
  7: { name: 'Septima', color: '#ff6b57', shade: '#d94836', look: 'ring' },
  8: { name: 'Octo', color: '#b79cf0', shade: '#9273d6', look: 'stripes' },
  9: { name: 'Nova', color: '#f7efd9', shade: '#d9c89d', look: 'caps' },
  10: { name: 'Décima', color: '#3ecfbd', shade: '#1fa898', look: 'stripes' },
  [MIX]: { name: 'Le trou noir', color: '#0b2536', shade: '#ff9f5a', look: 'ring' },
}

function Face({ awake, light }: { awake: boolean; light?: boolean }) {
  const line = light ? '#fff3d6' : INK
  if (!awake)
    return (
      <g fill="none" stroke={line} strokeWidth="4" strokeLinecap="round">
        <path d="M-22 -2q7 7 14 0M8 -2q7 7 14 0M-5 14q5 4 10 0" />
      </g>
    )
  return (
    <g>
      <g fill="#fff" stroke={INK} strokeWidth="3">
        <ellipse cx="-14" cy="-5" rx="9" ry="11" />
        <ellipse cx="14" cy="-5" rx="9" ry="11" />
      </g>
      <circle cx="-12" cy="-3" r="4.5" fill={INK} />
      <circle cx="16" cy="-3" r="4.5" fill={INK} />
      <path d="M-11 12q11 15 22 0z" fill={INK} stroke={INK} strokeWidth="3" strokeLinejoin="round" />
    </g>
  )
}

function Moons({ count }: { count: number }) {
  return (
    <g className="moons">
      <circle r="67" fill="none" stroke="#fff3d6" strokeOpacity=".25" strokeWidth="2" />
      {Array.from({ length: count }, (_, i) => {
        const t = (i / count) * Math.PI * 2 - Math.PI / 2
        return <circle key={i} cx={67 * Math.cos(t)} cy={67 * Math.sin(t)} r="7" fill="#fff3d6" stroke={INK} strokeWidth="3.5" />
      })}
    </g>
  )
}

export function Planet({ table, awake, bare }: { table: number; awake: boolean; bare?: boolean }) {
  const { color, shade, look } = WORLDS[table]
  const clip = `planet-${table}`
  if (SPRITES)
    return (
      <svg viewBox="-80 -80 160 160" aria-hidden="true">
        {table !== MIX && !bare && <Moons count={table} />}
        <image href={`/sprites/${awake ? 'awake' : 'asleep'}-${table}.png`} x="-78.5" y="-78.5" width="157" height="157" />
      </svg>
    )
  if (table === MIX)
    return (
      <svg viewBox="-80 -80 160 160" aria-hidden="true">
        <g className="swirl" fill="none" strokeLinecap="round">
          <circle r="66" stroke="#ff6b57" strokeWidth="9" strokeDasharray="150 58" />
          <circle r="53" stroke="#ffd04a" strokeWidth="9" strokeDasharray="110 56" />
        </g>
        <circle r="42" fill={color} stroke={INK} strokeWidth="5" />
        <Face awake={awake} light />
      </svg>
    )
  return (
    <svg viewBox="-80 -80 160 160" aria-hidden="true">
      <defs><clipPath id={clip}><circle r="46" /></clipPath></defs>
      {/* One moon per unit of the table: planet 7 has 7 moons. */}
      {!bare && <Moons count={table} />}
      <circle r="46" fill={color} />
      <g clipPath={`url(#${clip})`} fill={shade}>
        {look === 'craters' && <><circle cx="-28" cy="-28" r="10" /><circle cx="30" cy="26" r="12" /><circle cx="24" cy="-34" r="6" /><circle cx="-30" cy="26" r="6" /></>}
        {look === 'stripes' && <><path d="M-50 -34q50 14 100 0v10q-50 14 -100 0z" /><path d="M-50 20q50 14 100 0v14q-50 14 -100 0z" /></>}
        {look === 'caps' && <><path d="M-50 -50h100v22q-12 10 -25 0t-25 0t-25 0t-25 0z" /><path d="M-50 50h100v-18q-16 -10 -33 0t-33 0t-34 0z" /></>}
        {look === 'ring' && <path d="M50 -50v100h-100q80 -10 100 -100z" />}
      </g>
      <circle r="46" fill="none" stroke={INK} strokeWidth="5" />
      {look === 'ring' && (
        <g fill="none" strokeLinecap="round" transform="rotate(-14)">
          <path d="M-45 12C-72 30 -30 40 0 38S72 30 45 12" stroke={INK} strokeWidth="15" />
          <path d="M-45 12C-72 30 -30 40 0 38S72 30 45 12" stroke="#fff3d6" strokeWidth="7" />
        </g>
      )}
      <Face awake={awake} />
    </svg>
  )
}

// These first show up mid-race, so they must already be loaded.
if (SPRITES) for (const name of [...TABLES.map((table) => `awake-${table}`), 'rock', 'rock-gold', 'hand-1', 'hand-2', 'hand-3', 'hand-4']) new Image().src = `/sprites/${name}.png`

/** A left hand, palm forward, with 1 to 4 raised fingers. To place in an svg, 67 × 75. */
export const Hand = ({ raised }: { raised: number }) => <image href={`/sprites/hand-${raised}.png`} x="4" width="67" height="75" />

export const SHIPS = [
  { name: 'Comète', body: '#ff6b57', fin: '#ffd04a', stars: 0 },
  { name: 'Menthe', body: '#3ecfbd', fin: '#ff8fb1', stars: 12 },
  { name: 'Éclair', body: '#ffd04a', fin: '#6cc7f2', stars: 20 },
]

export function Ship({ kind, turbo = 0 }: { kind: number; turbo?: number }) {
  const { body, fin } = SHIPS[kind]
  const flame = { width: 18 + turbo * 26, height: 30 + turbo * 5 }
  if (SPRITES)
    return (
      <svg viewBox="-125 -50 215 100" aria-hidden="true">
        {turbo > 0 && (
          <g className="flame">
            <image href="/sprites/flame.png" x={-46 - flame.width} y={-flame.height / 2} {...flame} preserveAspectRatio="none" />
          </g>
        )}
        <image href={`/sprites/ship-${kind}.png`} x="-68" y="-59" width="150" height="118" />
      </svg>
    )
  return (
    <svg viewBox="-125 -50 215 100" aria-hidden="true">
      {turbo > 0 && (
        <g className="flame">
          <path d={`M-50 -20Q${-75 - turbo * 40} 0 -50 20z`} fill="#ff9f5a" stroke={INK} strokeWidth="5" strokeLinejoin="round" />
          <path d={`M-50 -10Q${-62 - turbo * 22} 0 -50 10z`} fill="#fff3d6" />
        </g>
      )}
      <g stroke={INK} strokeWidth="5" strokeLinejoin="round">
        <path d="M-40 -18L-58 -44H-28L0 -22zM-40 18L-58 44H-28L0 22z" fill={fin} />
        <path d="M-50 -20Q20 -44 80 0Q20 44 -50 20z" fill={body} />
        <path d="M46 -19Q66 -11 80 0Q66 11 46 19Q54 0 46 -19z" fill="#fff3d6" />
        <circle cx="12" r="16" fill="#bfeaff" />
      </g>
      <path d="M4 -5q3 -6 9 -6" stroke="#fff" strokeWidth="5" strokeLinecap="round" fill="none" />
      <path d="M-38 0h22" stroke={INK} strokeWidth="5" strokeLinecap="round" />
    </svg>
  )
}

export function Rock({ golden }: { golden: boolean }) {
  if (SPRITES)
    return (
      <svg viewBox="-55 -55 110 110" aria-hidden="true">
        <image href={`/sprites/rock${golden ? '-gold' : ''}.png`} x="-55" y="-55" width="110" height="110" />
      </svg>
    )
  const [body, shade] = golden ? ['#ffd04a', '#e59a1c'] : ['#b9a394', '#8d7566']
  return (
    <svg viewBox="-55 -55 110 110" aria-hidden="true">
      <path d="M-14 -44L16 -46L40 -26L46 4L34 32L8 46L-22 40L-44 18L-42 -14z" fill={body} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
      <g fill={shade}>
        <circle cx="-14" cy="-14" r="10" /><circle cx="18" cy="12" r="13" /><circle cx="-16" cy="22" r="6" /><circle cx="20" cy="-24" r="6" />
      </g>
      {golden && <path d="M-30 -8Q-26 -28 -8 -34" fill="none" stroke="#fff3d6" strokeWidth="6" strokeLinecap="round" />}
    </svg>
  )
}

export function Star({ on }: { on: boolean }) {
  return (
    <svg className="star" viewBox="-26 -26 52 52" aria-hidden="true">
      <path d="M0 -20L6 -7L20 -6L9 4L13 18L0 10L-13 18L-9 4L-20 -6L-6 -7z" fill={on ? '#ffd04a' : 'var(--space-light)'} stroke={INK} strokeWidth="5" strokeLinejoin="round" />
    </svg>
  )
}

export const Stars = ({ count }: { count: number }) => (
  <span className="stars" role="img" aria-label={`${count} étoile${count > 1 ? 's' : ''} sur 3`}>
    {[1, 2, 3].map((n) => <Star key={n} on={count >= n} />)}
  </span>
)
