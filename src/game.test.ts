import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asText, expected, learn, memoFor, MIX, reached, solve, starsFor, tableOf, turboFor, waysFor, type Question } from './game.ts'

const mult = (a: number, b: number, hole = false): Question => ({ a, b, galaxy: 'mult', hole })
const result = (missed: Question[], solved: Question[]) => ({ correct: solved.length, score: 0, missed, solved })

test('solves and writes both kinds of questions', () => {
  assert.equal(solve(mult(7, 8)), 56)
  assert.equal(solve({ a: 7, b: 8, galaxy: 'add' }), 15)
  assert.equal(asText({ a: 7, b: 8, galaxy: 'add' }), '7 + 8')
  assert.equal(expected(mult(5, 8)), 40)
  assert.equal(expected(mult(5, 8, true)), 8)
})

test('star and turbo thresholds', () => {
  assert.deepEqual([8, 9, 14, 20].map((n) => starsFor(n, 'mult')), [0, 1, 2, 3])
  assert.deepEqual([9, 10, 12, 14].map((n) => starsFor(n, 'add')), [0, 1, 2, 3])
  assert.deepEqual([2, 3, 6].map(turboFor), [1, 2, 3])
})

test('a planet wakes only once its whole table is done', () => {
  const table = tableOf('mult', 7)
  assert.deepEqual(table.map((q) => q.b), [2, 3, 4, 5, 6, 7, 8, 9, 10])
  assert.deepEqual(tableOf('add', 7).map((q) => q.b), [1, 2, 3, 4, 5, 6, 7, 8, 9, 10])
  const repeats = [...table.slice(1), ...table.slice(1)]
  assert.equal(reached(repeats, 'mult', 7), 8)
  assert.equal(reached([...repeats, table[0]], 'mult', 7), 17)
  assert.equal(reached([mult(2, 3), mult(2, 4), mult(3, 3)], 'mult', MIX), 2)
  assert.equal(reached([2, 3, 4, 5, 6, 7, 8, 9, 10].map((a) => mult(a, 5)), 'mult', MIX), 9)
})

test('hints follow the classroom strategies, best one first', () => {
  const add = (a: number, b: number) => waysFor({ a, b, galaxy: 'add' }).map((w) => w.text)
  const times = (a: number, b: number) => waysFor(mult(a, b)).map((w) => w.text)
  assert.deepEqual(times(9, 5), ['9 × 5 = 10 × 5 − 5', '9 × 5 = la moitié de 10 × 9', '5 rangées de 9'])
  assert.deepEqual(times(7, 6), ['7 × 6 = 5 × 7 + 7', '7 × 6 = le double de 3 × 7', '7 × 6 = 3 dizaines + 3 × 4', '6 rangées de 7'])
  assert.ok(times(9, 7).includes('9 × 7 = 6 dizaines + 1 × 3'))
  assert.deepEqual(add(8, 9), ['8 + 9 = 8 + 8 + 1', '8 + 9 = 9 + 1 + 7', '8 + 9 = 8 + 10 − 1', 'Pars de 9 et avance de 8'])
  assert.deepEqual(add(8, 5), ['8 + 5 = 8 + 2 + 3', 'Pars de 8 et avance de 5'])
  assert.deepEqual(add(3, 5), ['Pars de 5 et avance de 3', 'Compte les cases remplies'])
})

test('catchy sentences hold the right result, in both orders', () => {
  assert.equal(memoFor(mult(8, 7)), '5, 6, 7, 8 : 56 = 7 × 8')
  assert.equal(memoFor(mult(7, 8)), memoFor(mult(8, 7)))
  assert.equal(memoFor(mult(7, 7)), undefined)
  const add = (a: number, b: number) => memoFor({ a, b, galaxy: 'add' })
  assert.equal(add(7, 8), undefined)
  assert.equal(add(7, 3), '7 et 3 sont amis : ensemble, ils font 10')
  for (let n = 2; n <= 10; n++) {
    const memo = add(n, n)
    if (memo) assert.match(memo.split(' : ')[1], new RegExp(`\\b${2 * n}\\b`))
  }
})

test('hints never write the hidden number', () => {
  for (const galaxy of ['mult', 'add'] as const)
    for (const q of tableOf(galaxy, 7)) {
      const [way] = waysFor({ ...q, hole: true })
      assert.deepEqual(way.text.match(/\d+/g), ['7', String(solve(q))])
    }
})

test('every worked-out hint gives the right result', () => {
  for (const galaxy of ['mult', 'add'] as const)
    for (let t = 2; t <= 10; t++)
      for (const q of tableOf(galaxy, t)) {
        const ways = waysFor(q)
        assert.equal(new Set(ways.map((w) => w.id)).size, ways.length)
        for (const { text, blocks } of ways) {
          if (blocks) assert.equal(blocks.reduce((dots, b) => dots + (b.rows - b.gone) * b.columns, 0), solve(q), `drawing of ${text}`)
          const sum = text.split(' = ')[1]
          if (!sum) continue
          const js = sum
            .replace(/(\d+) dizaines?/, '10 * $1')
            .replace('la moitié de', '0.5 *')
            .replace('le double de', '2 *')
            .replaceAll('×', '*')
            .replaceAll('−', '-')
          assert.equal(Function(`return ${js}`)(), solve(q), text)
        }
      }
})

test('missed questions are remembered, then forgotten once answered right', () => {
  const once = learn({}, result([mult(7, 8)], [mult(7, 8), mult(7, 3)]))
  assert.deepEqual(once, { '7-8': 1 })
  assert.deepEqual(learn(once, result([], [mult(7, 8)])), {})
  assert.deepEqual(learn({ '7-8': 3 }, result([mult(7, 8)], [])), { '7-8': 3 })
})
