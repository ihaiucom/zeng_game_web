import test from 'node:test'
import assert from 'node:assert/strict'
import { nearSegment, pixelRatio, deltaAngle } from '../src/math.ts'
import { allowTapDrift } from '../src/learn-touch.ts'

test('picture cards accept a small slide exactly once, ignoring drags and cancelled touches', () => {
  const events = {}
  const cancel = allowTapDrift({ addEventListener: (name, fn) => (events[name] = fn) })
  let taps = 0
  const card = {
    closest: (selector) => (selector === 'button' ? card : null),
    matches: () => true,
    getClientRects: () => [{}],
    click: () => taps++,
  }
  function touch(type, x = 0, y = 0, id = 1) {
    const point = { identifier: id, clientX: x, clientY: y }
    let prevented = false
    events[type]({
      target: card,
      touches: type === 'touchend' ? [] : [point],
      changedTouches: [point],
      cancelable: type === 'touchstart',
      preventDefault: () => (prevented = true),
    })
    return prevented
  }
  assert.equal(touch('touchstart'), true)
  touch('touchmove', 24, 12)
  touch('touchend', 28, 18)
  touch('touchend', 28, 18)
  assert.equal(taps, 1)
  touch('touchstart')
  touch('touchmove', 60)
  touch('touchend', 3)
  touch('touchstart')
  touch('touchend', 30, 30)
  touch('touchstart')
  touch('touchcancel')
  touch('touchend')
  touch('touchstart')
  cancel()
  touch('touchend')
  touch('touchstart')
  touch('touchend', 0, 0, 2)
  assert.equal(taps, 1)
  card.closest = (selector) => (selector === 'button' ? card : {})
  assert.equal(touch('touchstart'), false)
  touch('touchend')
  assert.equal(taps, 1)
})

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
