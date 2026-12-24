import test from 'node:test'
import assert from 'node:assert/strict'
import { createOrder, pictures, themes } from '../app/jigsaw/book.ts'
import { readSave } from '../app/jigsaw/usePuzzle.ts'

test('picture book has sixteen pictures per theme with five difficulty levels', () => {
  assert.deepEqual(themes.map((theme) => theme.id), ['animals', 'houses', 'vehicles', 'food'])
  for (const theme of themes) {
    const group = pictures.filter((picture) => picture.theme === theme.id)
    assert.equal(group.length, 16)
    assert.deepEqual(group.map((picture) => picture.count), [12, 12, 12, 12, 12, 12, 16, 16, 16, 16, 20, 20, 30, 30, 40, 40])
    assert.ok(group.every((picture) => picture.src === `/jigsaw/${picture.id}.webp`))
  }
})

test('shuffle always gives each piece exactly once', () => {
  for (const count of [12, 16, 20, 30, 40]) {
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

test('30 and 40 piece puzzle progress restores complete orders and placements', () => {
  const order30 = createOrder(30, () => 0)
  const order40 = createOrder(40, () => 0.5)
  const placed30 = [0, 4, 9, 17, 29]
  const placed40 = [1, 7, 15, 23, 31, 39]
  const restored = readSave(JSON.stringify({
    puzzles: {
      'animals-13': { order: order30, placed: placed30 },
      'animals-14': { order: order30, placed: placed30 },
      'animals-15': { order: order40, placed: placed40 },
      'animals-16': { order: order40, placed: placed40 },
    },
  }))
  assert.deepEqual(restored.puzzles['animals-13'], { order: order30, placed: placed30 })
  assert.deepEqual(restored.puzzles['animals-14'], { order: order30, placed: placed30 })
  assert.deepEqual(restored.puzzles['animals-15'], { order: order40, placed: placed40 })
  assert.deepEqual(restored.puzzles['animals-16'], { order: order40, placed: placed40 })
})
