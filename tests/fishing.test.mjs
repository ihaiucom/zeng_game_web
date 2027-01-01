import test from 'node:test'
import assert from 'node:assert/strict'
import { Hunt, aim, catchable, COMBO_TIME, GOLD_TIME } from '../src/hunt.ts'
import { Models } from '../src/models.ts'

const fish = { x: 78, y: 44, caught: -1, size: 16, appear: 1 }
test('a near miss snaps to a visible fish, but open water stays tappable', () => {
  const tap = { x: 100, y: 45 }
  assert.deepEqual(aim(tap, [fish], 40, 200, 100), { x: 78, y: 44 })
  assert.deepEqual(aim(tap, [fish], 10, 200, 100), tap)
  assert.deepEqual(
    aim(
      tap,
      [
        { ...fish, caught: 0 },
        { ...fish, appear: 0 },
      ],
      40,
      200,
      100,
    ),
    tap,
  )
  assert.deepEqual(aim({ x: -18, y: 113 }, [], 40, 200, 100), { x: 0, y: 100 })
})
test('two overlapping nets can only collect the same body once', () => {
  const f = { ...fish },
    net = { x: 100, y: 44 }
  assert.equal(catchable(net, f, 15), true)
  assert.equal(catchable(net, f, 12), false)
  f.caught = 0
  assert.equal(catchable(net, f, 55), false)
  assert.equal(catchable(net, { ...fish, appear: 0.01 }, 55), false)
})
test('a chain awards a bonus on the third catch and expires on idle', () => {
  const h = new Hunt()
  assert.equal(h.collect(0), 0)
  assert.equal(h.combo, 0)
  h.collect(1)
  h.collect(1)
  assert.equal(h.collect(1), 2)
  h.advance(COMBO_TIME)
  assert.equal(h.combo, 0)
  assert.equal(h.score, 4)
  assert.equal(h.progress, 4 / 12)
})
test('gold doubles pearl value without chaining further rounds, then advances', () => {
  const h = new Hunt()
  h.collect(12)
  assert.equal(h.gold, GOLD_TIME)
  assert.equal(h.level, 2)
  assert.equal(h.progress, 1)
  h.advance(GOLD_TIME / 2)
  assert.equal(h.collect(15), 30)
  assert.equal(h.progress, 0.5)
  h.advance(GOLD_TIME / 2)
  assert.equal(h.progress, 0)
  assert.equal(h.target, 18)
  // A gold shot still in flight keeps the promised bonus.
  assert.equal(h.collect(2, true), 4)
  assert.equal(h.score, 46)
  assert.equal(h.pearls, 4)
})
test('a model retains the same indexed mesh across frames and viewport changes', () => {
  const m = new Models()
  const mesh = m.mesh(() =>
    m.surface({ x: 0, y: 0, w: 4, h: 4 }, 1, 1, (s, t) => ({ p: [s, t, 0], n: [0, 0, 1], uv: [s, t] })),
  )
  assert.equal(mesh.count, 6)
  assert.equal(m.vertices.length, 40)
  assert.ok(m.indices.every((i) => i >= 0 && i < 4))
  m.begin({ w: 800, h: 600, used: 48 })
  m.place(mesh, 400, 300, 100, 0, 0, 0.5)
  assert.deepEqual([...m.transforms.slice(0, 3)], [0, 0, 0.25])
  m.begin({ w: 400, h: 800, used: 144 })
  assert.equal(m.split, 144)
  assert.equal(m.draws.length, 0)
  m.place(mesh, 200, 400, 100, 0, 0, 0.5)
  assert.deepEqual([...m.transforms.slice(0, 3)], [0, 0, 0.5])
  assert.equal(m.indices.length, 6)
})
