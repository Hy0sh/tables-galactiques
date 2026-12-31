import { Fragment, type CSSProperties } from 'react'
import { Hand } from './art'
import type { Block, Question, Way } from './game'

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

// One block per part of the sum, labelled as in the text.
function Blocks({ blocks, label }: { blocks: Block[]; label: boolean }) {
  return (
    <span className="blocks" role="img" aria-label={blocks.map((b) => `${b.rows} rangées de ${b.columns} points${b.gone ? `, dont ${b.gone} en moins` : ''}`).join(' plus ')}>
      {blocks.map(({ rows, columns, gone }, side) => (
        <Fragment key={side}>
          {side > 0 && <b>+</b>}
          <span>
            <span className={side ? 'rows two' : 'rows'} style={{ '--columns': columns } as CSSProperties}>
              {Array.from({ length: rows * columns }, (_, i) => <i key={i} className={i < (rows - gone) * columns ? '' : 'gone'} />)}
            </span>
            {label && <small>{rows > 1 ? `${rows} × ${columns}` : columns}</small>}
          </span>
        </Fragment>
      ))}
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

// One hop per unit; the answer stays hidden: the landing number, or the hops to count.
function HopLine({ a, b, hole }: Question) {
  const start = hole ? a : Math.max(a, b), hops = hole ? b : Math.min(a, b)
  return (
    <svg className="hops" viewBox={`-12 0 ${hops * 24 + 24} 46`} style={{ width: `${hops * 2 + 2}em` }} role="img" aria-label={`${hops} pas à partir de ${start}`}>
      <path className="axis" d={`M0 26H${hops * 24}`} />
      {Array.from({ length: hops }, (_, i) => <path key={i} className="hop" d={`M${i * 24} 26q12 -34 24 0`} />)}
      {Array.from({ length: hops + 1 }, (_, i) => <circle key={i} cx={i * 24} cy="26" r="3.5" />)}
      <text x="0" y="45">{start}</text>
      <text x={hops * 24} y="45">{hole ? a + b : '?'}</text>
    </svg>
  )
}

export function Drawing({ way, question }: { way: Way; question: Question }) {
  if (way.blocks) return <Blocks blocks={way.blocks} label={!question.hole} />
  if (way.id === 'fingers') return <Hands {...question} />
  if (way.id === 'line') return <HopLine {...question} />
  return <TenFrames {...question} id={way.id} />
}
