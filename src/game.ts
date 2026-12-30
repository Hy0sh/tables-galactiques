// Prototype rules: this file is meant to move to the Rust side of the Tauri app.
export type Galaxy = 'mult' | 'add'
// With a hole, b is the number to find: 5 × ? = 40 or 5 + ? = 8.
export type Question = { a: number; b: number; galaxy: Galaxy; hole?: boolean }
export type Result = { correct: number; score: number; missed: Question[] }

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

const pick = <T,>(items: T[]) => items[Math.floor(Math.random() * items.length)]
// 6 to 9 appear twice: those are the ones that need practice.
const FACTORS = [2, 3, 4, 5, 6, 6, 7, 7, 8, 8, 9, 9, 10]
const ADDENDS = [1, 2, 3, 4, 5, 6, 7, 8, 9, 10]

const isHard = (n: number) => n >= 6 && n <= 9
// Gold rewards the numbers that need practice the most.
export const rollGold = ({ b }: Question) => isHard(b) && Math.random() < 0.25

export function nextQuestion(galaxy: Galaxy, table: number, holes: boolean, previous?: Question): Question {
  const a = table === MIX ? pick(FACTORS) : table
  const b = pick(galaxy === 'add' ? ADDENDS : FACTORS)
  const next = { a, b, galaxy, hole: holes && Math.random() < 1 / 3 }
  return previous && solve(next) === solve(previous) ? nextQuestion(galaxy, table, holes, previous) : next
}
