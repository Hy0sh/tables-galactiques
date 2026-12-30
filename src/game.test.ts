import assert from 'node:assert/strict'
import { test } from 'node:test'
import { asText, expected, MIX, nextQuestion, rollGold, solve, starsFor, TABLES, turboFor, type Question } from './game.ts'

test('solves and writes both kinds of questions', () => {
  assert.equal(solve({ a: 7, b: 8, galaxy: 'mult' }), 56)
  assert.equal(solve({ a: 7, b: 8, galaxy: 'add' }), 15)
  assert.equal(asText({ a: 7, b: 8, galaxy: 'add' }), '7 + 8')
  assert.equal(expected({ a: 5, b: 8, galaxy: 'mult' }), 40)
  assert.equal(expected({ a: 5, b: 8, galaxy: 'mult', hole: true }), 8)
})

test('holes appear in both galaxies, only when allowed', () => {
  const holes = (galaxy: 'mult' | 'add', allowed: boolean) =>
    Array.from({ length: 300 }, () => nextQuestion(galaxy, 7, allowed)).filter((q) => q.hole).length
  assert.ok(holes('mult', true) > 50)
  assert.equal(holes('mult', false), 0)
  assert.ok(holes('add', true) > 50)
  assert.equal(holes('add', false), 0)
  assert.equal(expected({ a: 5, b: 3, galaxy: 'add', hole: true }), 3)
})

test('questions stay in their table and never repeat the same answer in a row', () => {
  for (const galaxy of ['mult', 'add'] as const)
    for (const table of TABLES) {
      let previous: Question | undefined
      for (let i = 0; i < 300; i++) {
        const q = nextQuestion(galaxy, table, true, previous)
        if (table !== MIX) assert.equal(q.a, table)
        assert.ok(q.b >= (galaxy === 'add' ? 1 : 2) && q.b <= 10)
        if (previous) assert.notEqual(solve(q), solve(previous))
        if (rollGold(q)) assert.ok(q.b >= 6 && q.b <= 9)
        previous = q
      }
    }
})

test('star and turbo thresholds', () => {
  assert.deepEqual([7, 8, 14, 20].map((n) => starsFor(n, 'mult')), [0, 1, 2, 3])
  assert.deepEqual([4, 5, 9, 13].map((n) => starsFor(n, 'add')), [0, 1, 2, 3])
  assert.deepEqual([2, 3, 6].map(turboFor), [1, 2, 3])
})
