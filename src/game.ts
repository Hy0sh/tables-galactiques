// Rules of a race. Questions themselves are drawn in Rust: see src-tauri/src/game.rs.
export type Galaxy = 'mult' | 'add'
// With a hole, b is the number to find: 5 × ? = 40 or 5 + ? = 8.
export type Question = { a: number; b: number; galaxy: Galaxy; hole?: boolean }
export type Result = { correct: number; score: number; missed: Question[]; solved: Question[] }

export const MIX = 0
export const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, MIX]
// The additions are for a younger player: slower asteroids, fewer answers for the last stars.
// The first goal is the size of a table, and first is the smallest number added or multiplied.
export const RULES: Record<Galaxy, { goals: number[]; approach: number; first: number }> = {
  mult: { goals: [9, 14, 20], approach: 9, first: 2 },
  add: { goals: [10, 12, 14], approach: 16, first: 1 },
}
export const HINT_MS = 5000
export const RACE_MS = Number(new URLSearchParams(globalThis.location?.search ?? '').get('t') ?? 60) * 1000

export const solve = ({ a, b, galaxy }: Question) => (galaxy === 'add' ? a + b : a * b)
export const expected = (q: Question) => (q.hole ? q.b : solve(q))
export const asText = ({ a, b, galaxy }: Question) => `${a} ${galaxy === 'add' ? '+' : '×'} ${b}`
export const tableOf = (galaxy: Galaxy, table: number): Question[] =>
  Array.from({ length: RULES[galaxy].goals[0] }, (_, i) => ({ a: table, b: RULES[galaxy].first + i, galaxy }))

/** Repeats only count once the whole table is done, or one answer per table in the black hole. */
export function reached(solved: Question[], galaxy: Galaxy, table: number) {
  const distinct = new Set(solved.map(({ a, b }) => (table === MIX ? a : b))).size
  const whole = table === MIX ? TABLES.length - 1 : RULES[galaxy].goals[0]
  return distinct < whole ? distinct : solved.length
}
export const starsFor = (count: number, galaxy: Galaxy) => RULES[galaxy].goals.filter((goal) => count >= goal).length

// Easiest first: 7 × 9 is worked out from 9, not from 7.
const TRICKS: [factor: number, trick: (n: number) => string][] = [
  [10, (n) => `${n} dizaine${n > 1 ? 's' : ''}`],
  [2, (n) => `${n} + ${n}`],
  [9, (n) => `10 × ${n} − ${n}`],
  [5, (n) => `la moitié de 10 × ${n}`],
  [4, (n) => `le double de 2 × ${n}`],
  [3, (n) => `2 × ${n} + ${n}`],
  [6, (n) => `5 × ${n} + ${n}`],
  [8, (n) => `le double de 4 × ${n}`],
  [7, (n) => `5 × ${n} + 2 × ${n}`],
]

/** The classroom way to work a question out, without its result. */
export function strategy(question: Question) {
  const { a, b, galaxy } = question
  const small = Math.min(a, b), big = Math.max(a, b)
  if (galaxy === 'mult') {
    const [factor, trick] = TRICKS.find(([f]) => f === a || f === b)!
    return `${asText(question)} = ${trick(factor === a ? b : a)}`
  }
  if (small === big) return `${asText(question)}, c'est le double de ${a}`
  if (big === 10) return `Une dizaine et encore ${small}`
  if (small === 1) return `Quel nombre vient juste après ${big} ?`
  if (small + big === 10) return 'La boîte de dix est-elle pleine ?'
  if (big - small === 1) return `${asText(question)} = ${small} + ${small} + 1`
  if (small + big > 10) return `${asText(question)} = ${big} + ${10 - big} + ${small + big - 10}`
  return `Pars de ${big} et avance de ${small}`
}
export const SPRINT_MS = 10_000
export const SUPER_CHARGE = 8
export const SUPER_POINTS = 100
export const turboFor = (streak: number) => (streak >= 6 ? 3 : streak >= 3 ? 2 : 1)

const isHard = (n: number) => n >= 6 && n <= 9
// Gold rewards the numbers that need practice the most.
export const rollGold = ({ b }: Question) => isHard(b) && Math.random() < 0.25

export type Mistakes = Record<string, number>
const keyOf = ({ a, b }: Question) => `${a}-${b}`

/** Missed pairs weigh more in the next races, until they are answered right again. */
export function learn(mistakes: Mistakes, { missed, solved }: Result): Mistakes {
  const next = { ...mistakes }
  const failed = new Set(missed.map(keyOf))
  for (const key of failed) next[key] = Math.min(3, (next[key] ?? 0) + 1)
  for (const key of new Set(solved.map(keyOf))) {
    if (failed.has(key) || !next[key]) continue
    next[key] -= 1
    if (!next[key]) delete next[key]
  }
  return next
}
