import test from 'node:test'
import assert from 'node:assert/strict'
import { createOrder, pictures, themes } from '../app/jigsaw/book.ts'
import { readSave } from '../app/jigsaw/usePuzzle.ts'

test('picture book has twelve pictures per theme with beginner friendly piece counts', () => {
  assert.deepEqual(themes.map((theme) => theme.id), ['animals', 'houses', 'vehicles', 'food'])
  for (const theme of themes) {
    const group = pictures.filter((picture) => picture.theme === theme.id)
    assert.equal(group.length, 12)
    assert.equal(group[0].count, 12)
    assert.equal(group[5].count, 12)
    assert.equal(group[6].count, 16)
    assert.equal(group[9].count, 16)
    assert.equal(group[10].count, 20)
    assert.equal(group[11].count, 20)
    assert.ok(group.every((picture) => picture.src === `/jigsaw/${picture.id}.webp`))
  }
})

test('shuffle always gives each piece exactly once', () => {
  for (const count of [12, 16, 20]) {
    const order = createOrder(count)
    assert.equal(order.length, count)
    assert.deepEqual([...order].sort((a, b) => a - b), Array.from({ length: count }, (_, i) => i))
  }
})

test('saved progress is restored while invalid or damaged data is safely discarded', () => {
  const valid = readSave(JSON.stringify({
    theme: 'food',
    sound: false,
    puzzles: { 'food-01': { order: [2, 0, 1, ...Array.from({ length: 9 }, (_, i) => i + 3)], placed: [2, 2, 0] } },
    completed: ['food-01', 'missing-picture'],
  }))
  assert.equal(valid.theme, 'food')
  assert.equal(valid.sound, false)
  assert.deepEqual(valid.puzzles['food-01'].placed, [2, 0])
  assert.deepEqual(valid.completed, ['food-01'])

  const malformed = readSave('{ broken json')
  assert.equal(malformed.theme, 'animals')
  assert.deepEqual(malformed.puzzles, {})
  assert.deepEqual(readSave(null).completed, [])
})
