import test from 'node:test'
import assert from 'node:assert/strict'
import { buildRegionLabels } from '../app/coloring/paint.ts'

test('closed outline separates interior from exterior', () => {
  const width = 7, height = 7
  const ink = new Uint8Array(width * height)
  for (let x = 1; x <= 5; x++) {
    ink[1 * width + x] = 1
    ink[5 * width + x] = 1
  }
  for (let y = 1; y <= 5; y++) {
    ink[y * width + 1] = 1
    ink[y * width + 5] = 1
  }
  const regions = buildRegionLabels(ink, width, height)
  assert.equal(regions[3 * width + 3], regions[2 * width + 2])
  assert.notEqual(regions[3 * width + 3], regions[0])
  assert.equal(regions[3 * width + 3], 2)
  assert.equal(regions[0], 1)
})

test('open outline remains one reachable region', () => {
  const width = 5, height = 5
  const ink = new Uint8Array(width * height)
  for (let y = 0; y < height - 1; y++) ink[y * width + 2] = 1
  const regions = buildRegionLabels(ink, width, height)
  assert.equal(regions[0], regions[4])
  assert.equal(regions[0], 1)
})

test('ink pixels inherit a nearby closed region for antialiased edge coverage', () => {
  const width = 7, height = 7
  const ink = new Uint8Array(width * height)
  for (let x = 1; x <= 5; x++) { ink[1 * width + x] = 1; ink[5 * width + x] = 1 }
  for (let y = 1; y <= 5; y++) { ink[y * width + 1] = 1; ink[y * width + 5] = 1 }
  const regions = buildRegionLabels(ink, width, height)
  assert.notEqual(regions[3 * width + 3], 0)
  assert.notEqual(regions[1 * width + 3], 0)
})
