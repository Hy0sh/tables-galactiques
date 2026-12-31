import { useEffect, useRef, useState, type CSSProperties } from 'react'
import { Planet, Rock, Ship, Star, WORLDS } from './art'
import {
  asText, expected, HINT_MS, memoFor, MIX, RACE_MS, reached, rollGold, RULES, SPRINT_MS, solve, SUPER_CHARGE, SUPER_POINTS, tableOf, turboFor,
  waysFor,
  type Galaxy, type Method, type Question, type Result, type Way,
} from './game'
import { sound, startMusic } from './sound'

const RETRY_AFTER = 3
// Vertical centre of each flight lane, in cqw.
const LANES = [14.5, 21, 27.5]
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches

type Effect = { id: number; kind: 'hit' | 'gold' | 'shield' | 'super'; x: number; y: number; from?: number; text?: string }

type Props = {
  galaxy: Galaxy
  table: number
  questions: Question[]
  ship: number
  awake: boolean
  showTable: boolean
  help: Method | ''
  onTurbo: (turbo: number) => void
  onFinish: (result: Result) => void
  onQuit: () => void
}

const css = (vars: Record<string, string | number>) => vars as CSSProperties

// Ten-frames, as used in class: the bigger number first, so the other one visibly fills up the ten.
// Otherwise one frame per number, to show the twins of a double or the one missing from 9.
function TenFrames({ a, b, twins }: Question & { twins: boolean }) {
  const big = Math.max(a, b)
  const start = twins ? 10 : big
  const end = start + a + b - big
  return (
    <span className="frames" role="img" aria-label={`${big} points et ${a + b - big} points à compter`}>
      {Array.from({ length: Math.ceil(end / 10) }, (_, frame) => (
        <span key={frame}>
          {Array.from({ length: 10 }, (_, i) => frame * 10 + i).map((n) => <i key={n} className={n < big ? 'one' : n >= start && n < end ? 'two' : ''} />)}
        </span>
      ))}
    </span>
  )
}

function Rows({ a, b }: Question) {
  const [rows, columns] = [Math.min(a, b), Math.max(a, b)]
  return (
    <span className="rows" role="img" aria-label={`${rows} rangées de ${columns} points`} style={css({ '--columns': columns })}>
      {Array.from({ length: a * b }, (_, i) => <i key={i} />)}
    </span>
  )
}

// Index to little finger, palms towards the player.
const FINGERS = [{ x: 12, top: 11 }, { x: 23, top: 6 }, { x: 34, top: 9 }, { x: 45, top: 16 }]

function Hand({ raised }: { raised: number }) {
  // Counting up from the closed fist: thumb first, but four is shown without the thumb.
  const thumb = raised < 4
  const isUp = (i: number) => !thumb || i < raised - 1
  const skin = (
    <>
      <rect x="12" y="32" width="42.5" height="35" rx="14" />
      {thumb && <rect x="8" y="31" width="11" height="28" rx="5.5" transform="rotate(-38 14 56)" />}
      {FINGERS.map(({ x, top }, i) => isUp(i) && <rect key={x} x={x} y={top} width="9.5" height={48 - top} rx="4.75" />)}
    </>
  )
  return (
    <>
      <rect className="cuff" x="16" y="62" width="34.5" height="11" rx="4" />
      <g className="outline">{skin}</g>
      <g className="skin">{skin}</g>
      <g className="folded">
        {FINGERS.map(({ x }, i) => !isUp(i) && <rect key={x} x={x} y="29" width="9.5" height="14" rx="4.75" />)}
        {!thumb && <rect x="14" y="47" width="21" height="10" rx="5" />}
      </g>
    </>
  )
}

// A closed fist is 5, then raise a finger for each number above: raised fingers are tens, folded ones are multiplied.
function Hands({ a, b }: Question) {
  return (
    <svg className="hands" viewBox="0 0 170 90" role="img" aria-label={`Main gauche : ${a - 5} doigts levés, ${10 - a} baissés. Main droite : ${b - 5} levés, ${10 - b} baissés.`}>
      <g transform="translate(10 2)"><Hand raised={a - 5} /></g>
      <g transform="translate(160 2) scale(-1 1)"><Hand raised={b - 5} /></g>
      {[a, b].map((n, side) => <text key={side} x={side ? 127 : 43} y="88">{n} : {n - 5} levé{n > 6 ? 's' : ''}</text>)}
    </svg>
  )
}

// One hop per unit; the landing number stays hidden, it is the answer.
function HopLine({ a, b }: Question) {
  const start = Math.max(a, b), hops = Math.min(a, b)
  return (
    <svg className="hops" viewBox={`-12 0 ${hops * 24 + 24} 46`} style={{ width: `${hops * 2 + 2}cqw` }} role="img" aria-label={`${hops} pas à partir de ${start}`}>
      <path className="axis" d={`M0 26H${hops * 24}`} />
      {Array.from({ length: hops }, (_, i) => <path key={i} className="hop" d={`M${i * 24} 26q12 -34 24 0`} />)}
      {Array.from({ length: hops + 1 }, (_, i) => <circle key={i} cx={i * 24} cy="26" r="3.5" />)}
      <text x="0" y="45">{start}</text>
      <text x={hops * 24} y="45">?</text>
    </svg>
  )
}

function Drawing({ way, question }: { way: Way; question: Question }) {
  if (way.id === 'rows') return <Rows {...question} />
  if (way.id === 'fingers') return <Hands {...question} />
  if (way.id === 'line') return <HopLine {...question} />
  return question.galaxy === 'add' ? <TenFrames {...question} twins={way.id !== 'ten'} /> : null
}

export function Race({ galaxy, table, questions, ship, awake, showTable, help, onTurbo, onFinish, onQuit }: Props) {
  const [count, setCount] = useState(3)
  const [left, setLeft] = useState(RACE_MS)
  const [question, setQuestion] = useState(questions[0])
  const [rock, setRock] = useState({ id: 0, lane: 1, golden: false })
  const [typed, setTyped] = useState('')
  const [hint, setHint] = useState(false)
  const [method, setMethod] = useState(help)
  const [fixing, setFixing] = useState(false)
  const [correct, setCorrect] = useState(0)
  const [streak, setStreak] = useState(0)
  const [charge, setCharge] = useState(0)
  const [score, setScore] = useState(0)
  const [missed, setMissed] = useState<Question[]>([])
  const [solved, setSolved] = useState<Question[]>([])
  const [effects, setEffects] = useState<Effect[]>([])
  const asked = useRef(0)
  const rest = useRef(questions.slice(1))
  const effectId = useRef(0)
  const retries = useRef<{ question: Question; due: number }[]>([])
  const scene = useRef<HTMLDivElement>(null)
  const rockRef = useRef<HTMLDivElement>(null)
  const music = useRef<ReturnType<typeof startMusic>>(undefined)

  const { goals, approach } = RULES[galaxy]
  const turbo = turboFor(streak)
  const started = count === 0
  const sprint = started && left <= SPRINT_MS
  const charged = charge >= SUPER_CHARGE
  // The clock stops during a correction: a mistake never costs time.
  const flying = started && !fixing
  const advanced = reached(solved, galaxy, table)
  const progress = Math.min(advanced / goals[2], 1)
  const shipX = 4 + progress * 10
  const nose = shipX + 18
  const wokenNow = !awake && advanced >= goals[0]
  const learning = !awake && !wokenNow
  const clue = started && (hint || fixing)
  const ways = waysFor(question)
  const way = ways.find((w) => w.id === method) ?? ways[0]
  const otherWay = () => setMethod(ways[(ways.indexOf(way) + 1) % ways.length].id)

  useEffect(() => onTurbo(turbo * (sprint ? 1.5 : 1)), [turbo, sprint, onTurbo])

  useEffect(() => {
    if (count === 0) return
    sound.tick()
    const id = setTimeout(() => setCount(count - 1), 700)
    return () => clearTimeout(id)
  }, [count])

  useEffect(() => {
    if (!started) return
    music.current = startMusic()
    return () => music.current?.stop()
  }, [started])

  useEffect(() => { if (sprint) music.current?.speedUp() }, [sprint])
  useEffect(() => { if (wokenNow) sound.finish() }, [wokenNow])

  useEffect(() => {
    if (!flying) return
    let last = performance.now()
    const id = setInterval(() => {
      const now = performance.now()
      const spent = now - last
      last = now
      setLeft((ms) => Math.max(0, ms - spent))
    }, 100)
    return () => clearInterval(id)
  }, [flying])

  useEffect(() => {
    setHint(false)
    if (!flying || !learning) return
    const id = setTimeout(() => setHint(true), HINT_MS)
    return () => clearTimeout(id)
  }, [question, flying, learning])

  useEffect(() => {
    if (left === 0) onFinish({ correct, score, missed, solved })
  }, [left, correct, score, missed, solved, onFinish])

  function addEffect(effect: Omit<Effect, 'id'>) {
    const id = ++effectId.current
    setEffects((all) => [...all, { ...effect, id }])
    setTimeout(() => setEffects((all) => all.filter((e) => e.id !== id)), 900)
  }

  function shake(strength: number) {
    if (calm) return
    const at = (x: number, y: number) => ({ transform: `translate(${x * strength}cqw, ${y * strength}cqw)` })
    scene.current?.animate([at(0, 0), at(1, -0.6), at(-0.8, 0.7), at(0.4, -0.3), at(0, 0)], 220)
  }

  function rockX() {
    const box = scene.current?.getBoundingClientRect()
    const target = rockRef.current?.getBoundingClientRect()
    if (!box || !target) return 60
    // Aim inside the screen even when the asteroid has only just appeared.
    return Math.min(94, ((target.left + target.width / 2 - box.left) / box.width) * 100)
  }

  function draw() {
    if (rest.current.length < 2) rest.current.push(...questions)
    // A retry may have come in between: never ask for the same result twice in a row, but keep the question for later.
    const next = solve(rest.current[0]) === solve(question) ? 1 : 0
    return rest.current.splice(next, 1)[0]
  }

  function advance() {
    asked.current += 1
    const due = retries.current.findIndex((r) => r.due <= asked.current)
    const next = due >= 0 ? retries.current.splice(due, 1)[0].question : draw()
    setQuestion(next)
    setRock({ id: rock.id + 1, lane: (rock.lane + 1 + Math.floor(Math.random() * 2)) % 3, golden: rollGold(next) })
    setTyped('')
  }

  useEffect(() => {
    if (!fixing) return
    const id = setTimeout(() => { setFixing(false); advance() }, 2200)
    return () => clearTimeout(id)
  }, [fixing])

  function answer(value: string) {
    const target = String(expected(question))
    setTyped(value)
    if (value.length < target.length) return
    if (value === target) {
      const points = 10 * turboFor(streak + 1) * (rock.golden ? 2 : 1) * (sprint ? 2 : 1)
      sound.good(streak)
      sound.boom(rock.golden)
      addEffect({ kind: rock.golden ? 'gold' : 'hit', x: rockX(), y: LANES[rock.lane], from: nose, text: `+${points}` })
      shake(rock.golden ? 0.9 : 0.5)
      setSolved([...solved, question])
      setCorrect(correct + 1)
      setStreak(streak + 1)
      setCharge(Math.min(SUPER_CHARGE, charge + 1))
      setScore(score + points)
      advance()
      return
    }
    sound.wrong()
    setStreak(0)
    setFixing(true)
    if (!missed.some((m) => m.a === question.a && m.b === question.b)) setMissed([...missed, question])
    retries.current.push({ question, due: asked.current + RETRY_AFTER })
  }

  // Points only: stars must be earned by answering, and the question stays.
  function fireSuper() {
    setCharge(0)
    setScore(score + SUPER_POINTS)
    sound.super()
    shake(1.4)
    addEffect({ kind: 'super', x: nose, y: LANES[rock.lane], text: `Super tir +${SUPER_POINTS}` })
  }

  // Too slow: the shield takes it, nothing is lost and the same question comes back.
  function bounce() {
    sound.shield()
    addEffect({ kind: 'shield', x: shipX + 10.5, y: LANES[rock.lane] })
    setRock({ ...rock, id: rock.id + 1 })
  }

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') return onQuit()
      if (e.code === 'Space') {
        e.preventDefault()
        if (flying && charged) fireSuper()
        return
      }
      if (!flying) return
      if (e.key === 'ArrowRight' && clue) return otherWay()
      if (e.key === 'Backspace') return setTyped(typed.slice(0, -1))
      // Physical key, not character: AZERTY digits need Shift on the top row.
      const digit = /^(?:Digit|Numpad)(\d)$/.exec(e.code)?.[1]
      if (digit && !e.repeat) answer(typed + digit)
    }
    addEventListener('keydown', onKey)
    return () => removeEventListener('keydown', onKey)
  })

  const seconds = Math.ceil(left / 1000)
  const answerBox = <strong className="answer">{fixing ? expected(question) : typed}</strong>

  return (
    <div className={`race${fixing ? ' paused' : ''}`}>
      <header>
        <div className={`fuel${sprint ? ' low' : ''}`}>
          <div className="tank"><i style={{ width: `${(left / RACE_MS) * 100}%` }} /></div>
          <b>{seconds} s</b>
        </div>
        <div className="course" role="img" aria-label={`${correct} bonnes réponses`}>
          <i style={{ width: `${progress * 100}%` }} />
          {goals.map((goal) => (
            <span key={goal} style={{ left: `${(goal / goals[2]) * 100}%` }}><Star on={advanced >= goal} /></span>
          ))}
          <span className="marker" style={{ left: `${progress * 100}%` }}><Ship kind={ship} /></span>
        </div>
        <b className="score" key={score}>{score}</b>
      </header>

      <div className="scene" ref={scene}>
        <div className="target" style={{ transform: `scale(${0.45 + progress * 0.75})` }}>
          <div className={wokenNow ? 'waking' : ''}><Planet table={table} awake={awake || wokenNow} /></div>
        </div>
        {wokenNow && <b className="woke">{table === MIX ? 'Réveillé !' : 'Réveillée !'}</b>}

        {(turbo > 1 || sprint) && (
          <div className="rush" aria-hidden="true">
            {[9, 13, 17.5, 23, 26, 31].map((y, i) => (
              <i key={y} style={css({ top: `${y}cqw`, '--time': `${0.9 / turbo + i * 0.07}s`, '--wait': `${-i * 0.23}s` })} />
            ))}
          </div>
        )}

        {started && (
          <div
            key={rock.id}
            ref={rockRef}
            className={`rock${rock.golden ? ' golden' : ''}`}
            style={css({ top: `${LANES[rock.lane]}cqw`, '--end': `${nose + 3}cqw`, '--approach': `${approach}s` })}
            onAnimationEnd={(e) => { if (e.animationName === 'approach') bounce() }}
          >
            <Rock golden={rock.golden} />
          </div>
        )}

        <div className="flyer" style={{ left: `${shipX}cqw`, top: `${LANES[rock.lane]}cqw` }}>
          <Ship kind={ship} turbo={started ? turbo : 0.5} />
          {turbo > 1 && <b key={turbo} className="boost">Turbo ×{turbo}</b>}
        </div>

        {effects.map((e) => (
          <div key={e.id} className={`fx ${e.kind}`} style={{ left: `${e.x}cqw`, top: `${e.y}cqw` }}>
            {e.from !== undefined && <i className="laser" style={{ width: `${Math.max(0, e.x - e.from)}cqw` }} />}
            <i className="blast" />
            {(e.kind === 'hit' || e.kind === 'gold') &&
              Array.from({ length: 8 }, (_, i) => <i key={i} className="shard" style={css({ '--turn': `${i * 45 + 12}deg` })} />)}
            {e.text && <b>{e.text}</b>}
          </div>
        ))}
      </div>

      {sprint && <b className="sprint">Sprint final, points doublés !</b>}

      <div className={`console${fixing ? ' fixing' : ''}`}>
        {!started ? (
          <p className="sum ready">{WORLDS[table].name} dans <strong>{count}</strong></p>
        ) : (
          <p className="sum">
            {question.hole
              ? <>{question.a} {galaxy === 'add' ? '+' : '×'} {answerBox} = {solve(question)}</>
              : <>{asText(question)} = {answerBox}</>}
          </p>
        )}
        {clue && (
          <div className="clue">
            <Drawing way={way} question={question} />
            <b>{way.text}</b>
            {!fixing && ways.length > 1 && (
              // Blurred so that Space keeps firing the super shot.
              <button className="plain" onClick={(e) => { e.currentTarget.blur(); otherWay() }}>Autre méthode →</button>
            )}
          </div>
        )}
        <p className="note" aria-live="polite">
          {fixing
            ? `Presque ! ${memoFor(question) ?? `Retiens bien : ${asText(question)} = ${solve(question)}`}`
            : !started ? 'Prépare tes doigts sur les chiffres'
            : rock.golden ? 'Astéroïde doré : points doublés !'
            : hint ? 'Sers-toi de l\'indice au-dessus'
            : question.hole ? 'Trouve le nombre caché pour tirer'
            : 'Tape la réponse pour tirer'}
        </p>
      </div>

      {showTable && learning && table !== MIX && (
        <ul className="crib" aria-label="Table complète">
          {tableOf(galaxy, table).map((q) => <li key={q.b}>{asText(q)} = <b>{solve(q)}</b></li>)}
        </ul>
      )}

      <div className={`super-tank${charged ? ' ready' : ''}`} role="img" aria-label={`Super tir chargé à ${charge} sur ${SUPER_CHARGE}`}>
        <div>{Array.from({ length: SUPER_CHARGE }, (_, i) => <i key={i} className={i < charge ? 'on' : ''} />)}</div>
        <b>{charged ? 'Appuie sur Espace !' : 'Super tir'}</b>
      </div>
      <button className="plain quit" onClick={onQuit}>Quitter la course</button>
    </div>
  )
}
