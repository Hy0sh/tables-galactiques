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
// The third star is earned without any help.
export const AIDED_STARS = 2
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

export type Method = 'split' | 'double' | 'fingers' | 'rows' | 'ten' | 'jump' | 'line'
export const METHODS: Record<Galaxy, { id: Method; name: string }[]> = {
  mult: [{ id: 'split', name: 'Décomposer' }, { id: 'double', name: 'Doubles et moitiés' }, { id: 'fingers', name: 'Avec les doigts' }, { id: 'rows', name: 'Rangées de points' }],
  add: [{ id: 'double', name: 'Doubles' }, { id: 'ten', name: 'Boîte de dix' }, { id: 'jump', name: 'Plus 10, moins 1' }, { id: 'line', name: 'Avancer sur la ligne' }],
}

/** Rows of dots; the last ones may be taken away, as in 10 × 7 − 7. */
export type Block = { rows: number; columns: number; gone: number }
export type Way = { id: Method; text: string; blocks?: Block[] }
const block = (rows: number, columns: number, gone = 0): Block => ({ rows, columns, gone })

// Easiest first: 7 × 9 is worked out from 9, not from 7. The blocks draw what the text says.
const TRICKS: [factor: number, id: Method, trick: (n: number) => string, draw: (n: number) => Block[]][] = [
  [10, 'split', (n) => `${n} dizaine${n > 1 ? 's' : ''}`, (n) => [block(n, 10)]],
  [2, 'double', (n) => `${n} + ${n}`, (n) => [block(1, n), block(1, n)]],
  [9, 'split', (n) => `10 × ${n} − ${n}`, (n) => [block(10, n, 1)]],
  [5, 'double', (n) => `la moitié de 10 × ${n}`, (n) => [block(10, n, 5)]],
  [4, 'double', (n) => `le double de 2 × ${n}`, (n) => [block(2, n), block(2, n)]],
  [3, 'split', (n) => `2 × ${n} + ${n}`, (n) => [block(2, n), block(1, n)]],
  [6, 'split', (n) => `5 × ${n} + ${n}`, (n) => [block(5, n), block(1, n)]],
  [8, 'double', (n) => `le double de 4 × ${n}`, (n) => [block(4, n), block(4, n)]],
  [6, 'double', (n) => `le double de 3 × ${n}`, (n) => [block(3, n), block(3, n)]],
  [7, 'split', (n) => `5 × ${n} + 2 × ${n}`, (n) => [block(5, n), block(2, n)]],
  [8, 'split', (n) => `10 × ${n} − 2 × ${n}`, (n) => [block(10, n, 2)]],
]

/** The classroom ways to work a question out, without its result: only those that help, best one first. */
export function waysFor(question: Question): Way[] {
  const { a, b, galaxy } = question
  const small = Math.min(a, b), big = Math.max(a, b)
  const sum = asText(question)
  if (question.hole)
    return galaxy === 'mult'
      ? [{ id: 'rows', text: `Combien de rangées de ${a} pour faire ${a * b} ?`, blocks: [block(b, a)] }]
      : [{ id: 'line', text: `Pars de ${a} et avance jusqu'à ${a + b}` }]
  if (galaxy === 'mult') {
    const ways = TRICKS
      .filter(([factor]) => factor === a || factor === b)
      .map(([factor, id, trick, draw]) => {
        const n = factor === a ? b : a
        return { id, text: `${sum} = ${trick(n)}`, blocks: draw(n) }
      })
    // On each hand, raise what goes beyond 5: raised fingers are tens, folded ones are multiplied.
    const fingers: Way[] = isHard(a) && isHard(b)
      ? [{ id: 'fingers', text: `${sum} = ${a + b - 10} dizaines + ${10 - a} × ${10 - b}` }]
      : []
    return [
      ...ways.filter((way, i) => ways.findIndex((w) => w.id === way.id) === i),
      ...fingers,
      { id: 'rows', text: `${small} rangées de ${big}`, blocks: [block(small, big)] },
    ]
  }
  const double: Way[] =
    small === big ? [{ id: 'double', text: `${sum}, c'est le double de ${a}` }]
    : big - small === 1 && small > 1 ? [{ id: 'double', text: `${sum} = ${small} + ${small} + 1` }]
    : []
  const ten: Way = {
    id: 'ten',
    text: big === 10 ? `Une dizaine et encore ${small}`
      : small + big === 10 ? 'La boîte de dix est-elle pleine ?'
      : small + big > 10 ? `${sum} = ${big} + ${10 - big} + ${small + big - 10}`
      : 'Compte les cases remplies',
  }
  const jump: Way[] = big === 9 && small > 1 ? [{ id: 'jump', text: `${sum} = ${small} + 10 − 1` }] : []
  const line: Way = { id: 'line', text: `Pars de ${big} et avance de ${small}` }
  if (big === 10) return [ten, ...double, line]
  return small + big < 10 ? [...double, line, ten] : [...double, ten, ...jump, line]
}
const MEMOS: Record<string, string> = {
  '3-4': '1, 2, 3, 4 : 12 = 3 × 4',
  '4-6': 'Six fois quatre, vingt-quatre',
  '5-5': 'Cinq fois cinq, vingt-cinq',
  '5-7': 'Sept fois cinq, trente-cinq',
  '5-9': 'Neuf fois cinq, quarante-cinq',
  '6-6': 'Six fois six, trente-six',
  '6-8': 'Six fois huit, quarante-huit',
  '7-8': '5, 6, 7, 8 : 56 = 7 × 8',
}
const DOUBLES: Record<number, string> = {
  2: '2 + 2 : les 4 roues d\'une voiture',
  3: '3 + 3 : les 6 pattes d\'une fourmi',
  4: '4 + 4 : les 8 pattes d\'une araignée',
  5: '5 + 5 : les 10 doigts des deux mains',
  6: '6 + 6 : une boîte de 12 œufs',
  7: '7 + 7 : deux semaines, 14 jours',
  8: '8 + 8 : deux pieuvres, 16 bras',
  10: '10 + 10 : 20 doigts, mains et pieds',
}
/** A catchy sentence, only where a good one exists. It holds the result: for corrections, not for hints. */
export function memoFor({ a, b, galaxy }: Question): string | undefined {
  if (galaxy === 'mult') return MEMOS[`${Math.min(a, b)}-${Math.max(a, b)}`]
  if (a === b) return DOUBLES[a]
  return a + b === 10 ? `${a} et ${b} sont amis : ensemble, ils font 10` : undefined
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
