import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asText, expected, learn, MIX, reached, solve, starsFor, strategy, tableOf, turboFor, type Question } from './game.ts'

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

test('hints follow the classroom strategies', () => {
  const add = (a: number, b: number) => strategy({ a, b, galaxy: 'add' })
  assert.equal(strategy(mult(9, 5)), '9 × 5 = 10 × 5 − 5')
  assert.equal(strategy(mult(7, 9)), '7 × 9 = 10 × 7 − 7')
  assert.equal(strategy(mult(6, 7)), '6 × 7 = 5 × 7 + 7')
  assert.equal(add(6, 7), '6 + 7 = 6 + 6 + 1')
  assert.equal(add(8, 5), '8 + 5 = 8 + 2 + 3')
  assert.equal(add(2, 9), '2 + 9 = 9 + 1 + 1')
  assert.equal(add(3, 5), 'Pars de 5 et avance de 3')
})

test('every worked-out hint gives the right result', () => {
  for (const galaxy of ['mult', 'add'] as const)
    for (let t = 2; t <= 10; t++)
      for (const q of tableOf(galaxy, t)) {
        const sum = strategy(q).split(' = ')[1]
        if (!sum) continue
        const js = sum
          .replace(/^(\d+) dizaines?$/, '10 * $1')
          .replace('la moitié de', '0.5 *')
          .replace('le double de', '2 *')
          .replaceAll('×', '*')
          .replaceAll('−', '-')
        assert.equal(Function(`return ${js}`)(), solve(q), strategy(q))
      }
})

test('missed questions are remembered, then forgotten once answered right', () => {
  const once = learn({}, result([mult(7, 8)], [mult(7, 8), mult(7, 3)]))
  assert.deepEqual(once, { '7-8': 1 })
  assert.deepEqual(learn(once, result([], [mult(7, 8)])), {})
  assert.deepEqual(learn({ '7-8': 3 }, result([mult(7, 8)], [])), { '7-8': 3 })
})
