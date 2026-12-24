import test from 'node:test'
import assert from 'node:assert/strict'
import { edgeDirection, piecePath, puzzleGrid } from '../app/jigsaw/pieces.ts'

const counts = [12, 16, 20, 30, 40]

function commands(path) {
  return [...path.matchAll(/([A-Z])([^A-Z]*)/g)].map(([, command, values]) => ({
    command,
    values: values.trim() ? values.trim().split(/[ ,]+/).map(Number) : [],
  }))
}

function edgeCurves(path, side, height) {
  const all = commands(path).filter(({ command }) => command === 'C').map(({ values }) => values)
  const selected = all.filter((values) => {
    const points = Array.from({ length: 3 }, (_, i) => [values[i * 2], values[i * 2 + 1]])
    if (side === 'right') return points.every(([x, y]) => x >= 78 && y >= height * .2 && y <= height * .8)
    if (side === 'left') return points.every(([x, y]) => x <= 22 && y >= height * .2 && y <= height * .8)
    if (side === 'top') return points.every(([x, y]) => x >= 20 && x <= 80 && y <= height * .22)
    return points.every(([x, y]) => x >= 20 && x <= 80 && y >= height * .78)
  })
  return selected
}

function assertComplementary(forward, reverse, axis, baseline, forwardStart, reverseStart) {
  assert.equal(forward.length, 3)
  assert.equal(reverse.length, 3)
  const expand = (list, start) => {
    const points = [start]
    for (const curve of list) {
      for (let point = 0; point < 6; point += 2) points.push([curve[point], curve[point + 1]])
    }
    return points
  }
  const a = expand(forward, forwardStart)
  const b = expand(reverse, reverseStart)
  for (let i = 0; i < a.length; i++) {
    const p = a[i]
    const q = b[b.length - 1 - i]
    assert.ok(Math.abs(p[axis] - q[axis]) < 1e-8, 'curve axis mismatch ' + p[axis] + ' vs ' + q[axis])
    assert.ok(Math.abs(p[1 - axis] - q[1 - axis] - baseline) < 1e-8, 'global edge depth mismatch')
  }
}

for (const count of counts) {
  test(count + ' piece geometry has straight outside edges and valid paths', () => {
    const { columns, rows, cellHeight } = puzzleGrid(count)
    assert.equal(columns * rows, count)
    assert.equal((rows * cellHeight) / (columns * 100), 3 / 4)
    assert.deepEqual({ columns, rows }, ({
      12: { columns: 4, rows: 3 },
      16: { columns: 4, rows: 4 },
      20: { columns: 5, rows: 4 },
      30: { columns: 6, rows: 5 },
      40: { columns: 8, rows: 5 },
    })[count])

    for (let piece = 0; piece < count; piece++) {
      const row = Math.floor(piece / columns)
      const column = piece % columns
      const path = piecePath(piece, columns, rows).d
      assert.match(path, /^M 0 0 /)
      assert.match(path, / Z$/)
      assert.ok(path.length > 30)
      assert.equal(edgeDirection(piece, 'top', columns, rows), row === 0 ? 0 : edgeDirection(piece - columns, 'bottom', columns, rows))
      assert.equal(edgeDirection(piece, 'bottom', columns, rows), row === rows - 1 ? 0 : edgeDirection(piece + columns, 'top', columns, rows))
      assert.equal(edgeDirection(piece, 'left', columns, rows), column === 0 ? 0 : edgeDirection(piece - 1, 'right', columns, rows))
      assert.equal(edgeDirection(piece, 'right', columns, rows), column === columns - 1 ? 0 : edgeDirection(piece + 1, 'left', columns, rows))

      const nums = path.match(/-?\d+(?:\.\d+)?/g)?.map(Number) ?? []
      assert.ok(nums.length > 20, 'path should contain coordinates')
      assert.ok(nums.every(Number.isFinite), 'path coordinates should be finite')
      const tab = Math.min(100, cellHeight) * .19
      assert.ok(nums.every((n) => n >= -tab && n <= Math.max(100, cellHeight) + tab), 'path coordinates should remain in the expected tab envelope')
    }
  })

  test(count + ' piece neighboring curves match in reverse', () => {
    const { columns, rows, cellHeight } = puzzleGrid(count)
    for (let row = 0; row < rows; row++) {
      for (let column = 0; column < columns; column++) {
        const piece = row * columns + column
        const ownPath = piecePath(piece, columns, rows).d
        if (column + 1 < columns) {
          const neighborPath = piecePath(piece + 1, columns, rows).d
          assertComplementary(edgeCurves(ownPath, 'right', cellHeight), edgeCurves(neighborPath, 'left', cellHeight), 1, 100,
            [100, cellHeight * .28], [0, cellHeight * .72])
        }
        if (row + 1 < rows) {
          const neighborPath = piecePath(piece + columns, columns, rows).d
          assertComplementary(edgeCurves(ownPath, 'bottom', cellHeight), edgeCurves(neighborPath, 'top', cellHeight), 0, cellHeight,
            [72, cellHeight], [28, 0])
        }
      }
    }
  })
}
