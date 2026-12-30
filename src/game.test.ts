import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asText, expected, learn, solve, starsFor, turboFor, type Question } from './game.ts'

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
  assert.deepEqual([7, 8, 14, 20].map((n) => starsFor(n, 'mult')), [0, 1, 2, 3])
  assert.deepEqual([4, 5, 9, 13].map((n) => starsFor(n, 'add')), [0, 1, 2, 3])
  assert.deepEqual([2, 3, 6].map(turboFor), [1, 2, 3])
})

test('missed questions are remembered, then forgotten once answered right', () => {
  const once = learn({}, result([mult(7, 8)], [mult(7, 8), mult(7, 3)]))
  assert.deepEqual(once, { '7-8': 1 })
  assert.deepEqual(learn(once, result([], [mult(7, 8)])), {})
  assert.deepEqual(learn({ '7-8': 3 }, result([mult(7, 8)], [])), { '7-8': 3 })
})
