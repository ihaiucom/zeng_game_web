import test from 'node:test'
import assert from 'node:assert/strict'
import { nearSegment, pixelRatio, deltaAngle } from '../src/math.ts'
test('fast swipes and taps pop the bubbles they cross, not the line beyond', () => {
  const p = { x: 20, y: 10 },
    a = { x: 0, y: 0 }
  assert.ok(nearSegment(p, a, { x: 300, y: 0 }, 12))
  assert.ok(nearSegment(p, p, p, 1))
  assert.ok(!nearSegment(p, a, { x: 6, y: 0 }, 12))
})
test('high DPI phones stay within pixel budget', () => {
  assert.ok(pixelRatio(440, 956, 3, 1) <= 2)
  assert.ok(pixelRatio(2304, 1536, 2, 1) ** 2 * 2304 * 1536 <= 2100001)
})
test('fish turn across the angle boundary by the shortest path', () => {
  assert.ok(Math.abs(deltaAngle(Math.PI - 0.1, -Math.PI + 0.1) - 0.2) < 0.001)
})
