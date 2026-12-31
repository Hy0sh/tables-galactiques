import { useEffect, useRef } from 'react'
import { Planet, Ship, SHIPS, Star, Stars, WORLDS } from './art'
import { MIX, TABLES, type Galaxy } from './game'
import { allStars, countStars, type Profile } from './save'

const GALAXIES = [
  { id: 'mult', sign: '×', name: 'Multiplications' },
  { id: 'add', sign: '+', name: 'Additions' },
] as const

const tableLabel = (galaxy: Galaxy, table: number) => {
  if (table === MIX) return galaxy === 'add' ? 'Toutes les additions' : 'Toutes les multiplications'
  return galaxy === 'add' ? `Table d'addition de ${table}` : `Table de ${table}`
}

// The route spirals inwards, from table 2 to the black hole.
const SPOTS = TABLES.map((table, i) => {
  if (table === MIX) return { x: 65, y: 50 }
  const angle = ((180 + i * 48) * Math.PI) / 180
  const r = 1 - i * 0.055
  return { x: 65 + 28.5 * r * Math.cos(angle), y: 50 + 38 * r * Math.sin(angle) }
})

type Props = {
  player: Profile
  galaxy: Galaxy
  table: number
  setTable: (table: number) => void
  onGalaxy: (galaxy: Galaxy) => void
  onShip: (ship: number) => void
  onShowTable: (show: boolean) => void
  onLeave: () => void
  onLaunch: () => void
}

export function GalaxyMap({ player, galaxy, table, setTable, onGalaxy, onShip, onShowTable, onLeave, onLaunch }: Props) {
  const launch = useRef<HTMLButtonElement>(null)
  const index = TABLES.indexOf(table)
  const spot = SPOTS[index]
  const records = player.records[galaxy]
  const record = records[table]
  const total = allStars(player)

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      const step = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key]
      if (!step) return
      e.preventDefault()
      setTable(TABLES[(index + step + TABLES.length) % TABLES.length])
      launch.current?.focus()
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  }, [index, setTable])

  return (
    <div className="map">
      <svg className="route" viewBox="0 0 100 100" preserveAspectRatio="none" aria-hidden="true">
        <polyline points={SPOTS.map((p) => `${p.x},${p.y}`).join(' ')} vectorEffect="non-scaling-stroke" />
      </svg>

      {TABLES.map((t, i) => (
        <button
          key={t}
          className={`world${t === table ? ' chosen' : ''}${t === MIX ? ' hole' : ''}`}
          style={{ left: `${SPOTS[i].x}%`, top: `${SPOTS[i].y}%` }}
          aria-pressed={t === table}
          aria-label={`${WORLDS[t].name}, ${tableLabel(galaxy, t)}`}
          onClick={() => { setTable(t); launch.current?.focus() }}
        >
          <Planet table={t} awake={Boolean(records[t]?.stars)} />
          <span className="tag">{t === MIX ? '?' : t}</span>
        </button>
      ))}
      <div className="map-ship" style={{ left: `${spot.x}%`, top: `${spot.y}%` }}><Ship kind={player.ship} turbo={1} /></div>

      <section className="brief">
        <h1>Tables galactiques</h1>
        <div className="galaxies" role="group" aria-label="Choisir une galaxie">
          {GALAXIES.map(({ id, sign, name }) => (
            <button key={id} aria-pressed={id === galaxy} onClick={() => { onGalaxy(id); launch.current?.focus() }}>
              <b aria-hidden="true">{sign}</b>
              <span>{name}<br />{countStars(player.records[id])} sur 30</span>
            </button>
          ))}
        </div>
        <div className="mission" aria-live="polite">
          <h2>{WORLDS[table].name}</h2>
          <p>{tableLabel(galaxy, table)}</p>
          <Stars count={record?.stars ?? 0} />
          <p>{record?.stars ? `Ton record : ${record.score} points` : 'Encore en plein sommeil. Gagne une étoile pour le réveil !'}</p>
        </div>
        <button ref={launch} className="go" autoFocus onClick={onLaunch}>Décoller</button>
        <p className="hint">Flèches pour choisir, Entrée pour décoller</p>
      </section>

      <button className="player" onClick={onLeave}>
        <Planet table={player.avatar} awake bare />
        <span><b>{player.name}</b><br /><Star on /> {total} étoile{total > 1 ? 's' : ''}<br /><span className="plain">Changer de pilote</span></span>
      </button>
      <label className="show-table">
        <input type="checkbox" checked={player.showTable} onChange={(e) => { onShowTable(e.target.checked); launch.current?.focus() }} />
        Table affichée jusqu'à la 1re étoile
      </label>

      <div className="hangar" role="group" aria-label="Choisir un vaisseau">
        {SHIPS.map((s, i) => (
          <button key={s.name} disabled={total < s.stars} aria-pressed={i === player.ship} onClick={() => onShip(i)}>
            <Ship kind={i} />
            <span>{total < s.stars ? `${s.stars} étoiles` : s.name}</span>
          </button>
        ))}
      </div>
    </div>
  )
}
