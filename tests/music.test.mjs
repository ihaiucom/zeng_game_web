import { test } from 'node:test'
import assert from 'node:assert/strict'
import { crossedKeys, keyAt, Phrase, pitches } from '../src/music.ts'

test('touch position selects the same five ascending keys on a phone and desktop', () => {
  for (const width of [320, 375, 1280]) {
    pitches.forEach((value, i) => {
      assert.equal(keyAt(((i + 0.5) * width) / 5, width), i)
      if (i) assert.ok(value > pitches[i - 1])
    })
    assert.equal(keyAt(-10, width), 0)
    assert.equal(keyAt(width + 10, width), 4)
  }
})

test('a fast sweep plays in order with a distinct onset for every key', () => {
  for (const [a, b] of [
    [0, 4],
    [4, 0],
  ]) {
    const phrase = new Phrase()
    const notes = [a, ...crossedKeys(a, b)].map((key) => phrase.strike(key, 9))
    assert.deepEqual(
      notes.map((n) => n.pitch),
      a === 0 ? pitches : pitches.slice().reverse(),
    )
    assert.deepEqual(
      notes.map((n) => n.delay),
      [0, 0.125, 0.25, 0.375, 0.5],
    )
    assert.deepEqual(
      notes.map((n) => n.beat),
      [0, 1, 2, 3, 0],
    )
  }
})

test('near-simultaneous palm contacts are bounded and a new phrase starts immediately after rest', () => {
  const phrase = new Phrase()
  const strikes = Array.from({ length: 80 }, (_, i) => phrase.strike(i % 5, 10 + i * 0.001)).filter(
    Boolean,
  )
  assert.equal(strikes.length, 5)
  assert.ok(strikes.every((s) => s.delay <= 0.5))
  assert.deepEqual(phrase.strike(2, 12), { pitch: pitches[2], delay: 0, beat: 0 })
})
