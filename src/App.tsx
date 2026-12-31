import { useCallback, useEffect, useRef, useState } from 'react'
import { SHIPS } from './art'
import { GalaxyMap } from './GalaxyMap'
import { learn, reached, starsFor, type Galaxy, type Question, type Result } from './game'
import { Pilot } from './Pilot'
import { Profiles } from './Profiles'
import { Race } from './Race'
import { Results } from './Results'
import { allStars, firstAsleep, newProfile, raceQuestions, saveProfiles, type Profile } from './save'
import { setMuted, sound } from './sound'

const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

function Sky({ speed }: { speed: number }) {
  const ref = useRef<HTMLDivElement>(null)
  const target = useRef(speed)
  useEffect(() => { target.current = speed }, [speed])
  useEffect(() => {
    if (calm) return
    let id = 0, x = 0, current = 0, last = performance.now()
    const frame = (now: number) => {
      const dt = Math.min(now - last, 100) / 1000
      last = now
      current += (target.current - current) * Math.min(1, dt * 3)
      x += current * dt
      ref.current?.style.setProperty('--x', String(-x))
      id = requestAnimationFrame(frame)
    }
    id = requestAnimationFrame(frame)
    return () => cancelAnimationFrame(id)
  }, [])
  return <div className="sky" ref={ref} />
}

export function App({ saved }: { saved: Profile[] }) {
  const [profiles, setProfiles] = useState(saved)
  const [problem, setProblem] = useState(false)
  const [questions, setQuestions] = useState<Question[]>([])
  const [playerId, setPlayerId] = useState<string>()
  const [screen, setScreen] = useState<'map' | 'profile' | 'race' | 'results'>('map')
  const [table, setTable] = useState(2)
  const [outcome, setOutcome] = useState<{ result: Result; best: boolean; wasAwake: boolean; unlocked?: string }>()
  const [turbo, setTurbo] = useState(1)
  const [quiet, setQuiet] = useState(false)
  const player = profiles.find((p) => p.id === playerId)
  const galaxy = player?.galaxy ?? 'mult'

  useEffect(() => {
    saveProfiles(profiles).then(() => setProblem(false), () => setProblem(true))
  }, [profiles])

  const update = useCallback((next: Profile) => {
    setProfiles((all) => all.map((p) => (p.id === next.id ? next : p)))
  }, [])

  function enter(profile: Profile) {
    setPlayerId(profile.id)
    setTable(firstAsleep(profile.records[profile.galaxy]))
    setScreen('map')
  }

  function create(name: string, avatar: number, start: Galaxy) {
    const profile = newProfile(name, avatar, start)
    setProfiles([...profiles, profile])
    enter(profile)
  }

  async function launch() {
    if (!player) return
    setQuestions(await raceQuestions(player, table))
    setScreen('race')
  }

  const finish = useCallback((result: Result) => {
    if (!player) return
    const old = player.records[galaxy][table] ?? { stars: 0, score: 0 }
    const record = { stars: Math.max(old.stars, starsFor(reached(result.solved, galaxy, table), galaxy)), score: Math.max(old.score, result.score) }
    const next = {
      ...player,
      records: { ...player.records, [galaxy]: { ...player.records[galaxy], [table]: record } },
      mistakes: { ...player.mistakes, [galaxy]: learn(player.mistakes[galaxy], result) },
    }
    const before = allStars(player)
    const after = allStars(next)
    update(next)
    setOutcome({
      result,
      best: result.score > old.score,
      wasAwake: old.stars > 0,
      unlocked: SHIPS.find((s) => s.stars > before && s.stars <= after)?.name,
    })
    setScreen('results')
    sound.finish()
  }, [player, galaxy, table, update])

  return (
    <div className={`app ${galaxy}`}>
      <Sky speed={player && screen === 'race' ? 140 * turbo ** 1.6 : 0} />
      <main className="stage">
        {!player && <Profiles profiles={profiles} onPick={(id) => enter(profiles.find((p) => p.id === id)!)} onCreate={create} />}
        {player && screen === 'map' && (
          <GalaxyMap
            {...{ player, galaxy, table, setTable }}
            onGalaxy={(next) => { update({ ...player, galaxy: next }); setTable(firstAsleep(player.records[next])) }}
            onShip={(ship) => update({ ...player, ship })}
            onProfile={() => setScreen('profile')}
            onLeave={() => setPlayerId(undefined)}
            onLaunch={launch}
          />
        )}
        {player && screen === 'profile' && <Pilot player={player} onChange={update} onBack={() => setScreen('map')} />}
        {player && screen === 'race' && (
          <Race
            {...{ galaxy, table, questions }}
            ship={player.ship}
            stars={player.records[galaxy][table]?.stars ?? 0}
            aided={player.aided}
            showTable={player.showTable}
            help={player.help[galaxy]}
            onTurbo={setTurbo}
            onFinish={finish}
            onQuit={() => setScreen('map')}
          />
        )}
        {player && screen === 'results' && outcome && (
          <Results {...outcome} galaxy={galaxy} table={table} onReplay={launch} onMap={() => setScreen('map')} />
        )}
        {problem && <p className="problem" role="alert">La sauvegarde ne fonctionne pas : appelle un adulte avant de fermer le jeu.</p>}
        <button className="plain mute" onClick={() => { setMuted(!quiet); setQuiet(!quiet) }}>
          {quiet ? 'Remettre le son' : 'Couper le son'}
        </button>
      </main>
    </div>
  )
}
