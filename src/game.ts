// Rules of a race. Questions themselves are drawn in Rust: see src-tauri/src/game.rs.
export type Galaxy = 'mult' | 'add'
// With a hole, b is the number to find: 5 × ? = 40 or 5 + ? = 8.
export type Question = { a: number; b: number; galaxy: Galaxy; hole?: boolean }
export type Result = { correct: number; score: number; missed: Question[]; solved: Question[] }

export const MIX = 0
export const TABLES = [2, 3, 4, 5, 6, 7, 8, 9, 10, MIX]
// The additions are for a younger player: slower asteroids, fewer answers per star, dots to count.
export const RULES: Record<Galaxy, { goals: number[]; approach: number; hintAfter?: number }> = {
  mult: { goals: [8, 14, 20], approach: 9 },
  add: { goals: [5, 9, 13], approach: 16, hintAfter: 5000 },
}
export const RACE_MS = Number(new URLSearchParams(globalThis.location?.search ?? '').get('t') ?? 60) * 1000

export const solve = ({ a, b, galaxy }: Question) => (galaxy === 'add' ? a + b : a * b)
export const expected = (q: Question) => (q.hole ? q.b : solve(q))
export const asText = ({ a, b, galaxy }: Question) => `${a} ${galaxy === 'add' ? '+' : '×'} ${b}`
export const starsFor = (correct: number, galaxy: Galaxy) => RULES[galaxy].goals.filter((goal) => correct >= goal).length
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
