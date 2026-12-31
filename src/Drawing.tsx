import type { CSSProperties } from 'react'
import { Hand } from './art'
import type { Question, Way } from './game'

const dots = (count: number, kind: string): string[] => Array(count).fill(kind)

// Ten-frames, as used in class. Each method lays the dots out the way its text reads.
function TenFrames({ a, b, id }: Question & { id: Way['id'] }) {
  const small = Math.min(a, b), big = Math.max(a, b)
  const row = [...dots(big, 'one'), ...dots(small, 'two')]
  const frames =
    id === 'double' ? [dots(small, 'one'), [...dots(small, 'two'), ...dots(big - small, 'extra')]]
    : id === 'jump' ? [dots(small, 'one'), [...dots(9, 'two'), 'gone']]
    : [row.slice(0, 10), row.slice(10)].filter((frame) => frame.length)
  return (
    <span className="frames" role="img" aria-label={`${big} points et ${small} points à compter`}>
      {frames.map((frame, i) => (
        <span key={i}>{Array.from({ length: 10 }, (_, n) => <i key={n} className={frame[n]} />)}</span>
      ))}
    </span>
  )
}

// With a cut, the rows after it change colour: 6 × 7 seen as 5 × 7 + 7.
export function Rows({ a, b, cut = 10 }: Question & { cut?: number }) {
  const [rows, columns] = [Math.min(a, b), Math.max(a, b)]
  return (
    <span className="rows" role="img" aria-label={`${rows} rangées de ${columns} points`} style={{ '--columns': columns } as CSSProperties}>
      {Array.from({ length: a * b }, (_, i) => <i key={i} className={i < cut * columns ? '' : 'two'} />)}
    </span>
  )
}

// A closed fist is 5, then raise a finger for each number above: raised fingers are tens, folded ones are multiplied.
function Hands({ a, b }: Question) {
  return (
    <svg className="hands" viewBox="0 0 170 90" role="img" aria-label={`Main gauche : ${a - 5} doigts levés, ${10 - a} baissés. Main droite : ${b - 5} levés, ${10 - b} baissés.`}>
      <Hand raised={a - 5} />
      <g transform="translate(170 0) scale(-1 1)"><Hand raised={b - 5} /></g>
      {[a, b].map((n, side) => <text key={side} x={side ? 129 : 41} y="88">{n} : {n - 5} levé{n > 6 ? 's' : ''}</text>)}
    </svg>
  )
}

// One hop per unit; the landing number stays hidden, it is the answer.
function HopLine({ a, b }: Question) {
  const start = Math.max(a, b), hops = Math.min(a, b)
  return (
    <svg className="hops" viewBox={`-12 0 ${hops * 24 + 24} 46`} style={{ width: `${hops * 2 + 2}em` }} role="img" aria-label={`${hops} pas à partir de ${start}`}>
      <path className="axis" d={`M0 26H${hops * 24}`} />
      {Array.from({ length: hops }, (_, i) => <path key={i} className="hop" d={`M${i * 24} 26q12 -34 24 0`} />)}
      {Array.from({ length: hops + 1 }, (_, i) => <circle key={i} cx={i * 24} cy="26" r="3.5" />)}
      <text x="0" y="45">{start}</text>
      <text x={hops * 24} y="45">?</text>
    </svg>
  )
}

export function Drawing({ way, question }: { way: Way; question: Question }) {
  if (way.id === 'rows') return <Rows {...question} />
  if (way.id === 'fingers') return <Hands {...question} />
  if (way.id === 'line') return <HopLine {...question} />
  return question.galaxy === 'add' ? <TenFrames {...question} id={way.id} /> : null
}
