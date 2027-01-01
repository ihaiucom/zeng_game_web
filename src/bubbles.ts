import { type Atlas, type Batch } from './renderer'
import { rand, clamp, nearSegment, tau } from './math'
import { background, Effects, soap, type Touch, type PlaySound, type Game } from './common'
import { instruments, tints, shellSize } from './bubble-notes'
import { crossedKeys, keyAt } from './music'

type Orb = { x: number; y: number; r: number; vy: number; phase: number; kind: number; age: number }
export function bubbles(a: Atlas, sound: PlaySound, img: HTMLImageElement): Game {
  const sea = background(a, img)
  let backdrop = sea
  const bubbles = [310, 18, 110, 178, 242].map((h) => soap(a, h))
  const fx = new Effects(a),
    orbs: Orb[] = []
  const music = instruments(a, fx, sound)
  const rings: { x: number; y: number; r: number; age: number }[] = []
  let w = 1,
    h = 1,
    unit = 0,
    keyLine = 0,
    count = 0,
    time = 0,
    delay = 0
  function spawn(x?: number, y?: number) {
    const r = unit * rand(0.72, 1.28)
    const x0 = x ?? rand(r, w - r)
    orbs.push({
      x: x0,
      y: y ?? keyLine,
      vy: rand(22, 46),
      r,
      phase: rand(0, tau),
      kind: keyAt(x0, w),
      age: 0,
    })
  }
  function resize(width: number, height: number) {
    w = width
    h = height
    keyLine = h - shellSize(w, h) - 10
    // Keep the reef and the little octopus in frame without stretching them.
    const span = Math.min(1, w / h)
    backdrop = { ...sea, x: sea.x + (1 - span) * sea.w * 0.4, w: sea.w * span }
    unit = clamp(Math.min(w, h) * 0.108, 34, 78)
    count = clamp(Math.round((w * h) / (unit * unit * 13)), 12, 36)
    orbs.length = 0
    rings.length = 0
    music.reset()
    const cols = Math.max(2, Math.round(Math.sqrt((count * w) / h)))
    for (let i = 0; i < count; i++) {
      spawn(
        (((i % cols) + rand(0.34, 0.66)) * w) / cols,
        ((Math.floor(i / cols) + rand(0.3, 0.7)) * keyLine) / Math.ceil(count / cols),
      )
    }
  }
  function touch(p: Touch, prev?: Touch) {
    const key = keyAt(p.x, w)
    const keys = prev ? crossedKeys(keyAt(prev.x, w), key) : []
    if (p.y >= keyLine) {
      if (!prev || (keys.length === 0 && prev.y < keyLine)) {
        music.play(key, p.x, p.y, unit * 1.4)
      } else {
        for (const k of keys) music.play(k, ((k + 0.5) * w) / tints.length, p.y, unit * 1.4)
      }
      return
    }
    const hits: Orb[] = []
    for (let i = orbs.length - 1; i >= 0; i--) {
      const v = orbs[i]
      if (v.y >= keyLine || !nearSegment(v, prev ?? p, p, Math.min(v.r, keyLine - v.y) + 15)) continue
      hits.push(v)
      orbs.splice(i, 1)
      if (rings.length < 28) rings.push({ x: v.x, y: v.y, r: v.r, age: 0 })
      fx.burst(v.x, v.y, 12, tints[v.kind], v.r / 32)
      fx.burst(v.x, v.y, 6, 0xffffff, v.r / 32, bubbles[v.kind])
    }
    // Traverse keys in swipe order, even when one pointer event spans many bubbles.
    if (keys.length) {
      for (const k of keys) {
        const v = hits.find((o) => o.kind === k)
        music.play(k, v?.x ?? ((k + 0.5) * w) / tints.length, v?.y ?? p.y, unit * 1.36)
      }
    } else if (hits.length) {
      for (const v of hits) music.play(v.kind, v.x, v.y, v.r * 1.48)
    }
    if (!hits.length && !prev) {
      // Empty water is interactive too, even for a very short tap.
      if (orbs.length >= count + 5) orbs.shift()
      spawn(p.x, Math.min(p.y, keyLine - unit * 0.6))
      fx.burst(p.x, p.y, 10, 0xffefa4)
      music.play(key, p.x, p.y, unit * 1.36)
    } else if (!hits.length && prev && Math.hypot(p.x - prev.x, p.y - prev.y) > 3) {
      fx.burst(p.x, p.y, 2, 0xbefaff, 0.55)
    }
  }
  function frame(b: Batch, dt: number) {
    time += dt
    delay -= dt
    if (w <= h) b.sprite(backdrop, w / 2, h / 2, w, h)
    else {
      const visible = Math.max(0.53, h / w)
      const sky = visible * 0.18,
        reef = visible * 0.5
      const top = { ...sea, h: sky * sea.h }
      const bottom = { ...sea, y: sea.y + sea.h * (1 - reef), h: reef * sea.h }
      const center = { ...sea, y: sea.y + top.h, h: sea.h - top.h - bottom.h }
      b.sprite(top, w * 0.5, h * 0.09, w, h * 0.18)
      b.sprite(center, w * 0.5, h * 0.34, w, h * 0.32)
      b.sprite(bottom, w * 0.5, h * 0.75, w, h * 0.5)
    }
    if (orbs.length < count && delay <= 0) {
      spawn()
      delay = 0.29
    }
    for (let i = 0; i < 45; i++) {
      const x = ((i * 0.618) % 1) * w + 8 * Math.sin(i + time * 0.6),
        y = h - ((i * 0.137 * h + time * 9) % h)
      b.sprite(fx.glow, x, y, 10, 10, 0, 0.38)
      if (i % 5 === 1) b.sprite(fx.star, x, y, 14, 15, 0, 0.48 + 0.36 * Math.sin(time * 1.3 + i))
    }
    for (const [i, v] of orbs.entries()) {
      v.age += dt
      v.y -= dt * v.vy
      v.x += dt * 11 * Math.cos(v.phase + time * 0.8)
      for (let j = 0; j < i; j++) {
        const o = orbs[j],
          dx = v.x - o.x,
          dy = v.y - o.y
        const d = Math.hypot(dx, dy) || 1
        const push = (Math.max(0, (v.r + o.r) * 0.94 - d) * Math.min(0.3, dt * 3)) / d
        v.x += dx * push
        v.y += dy * push
        o.x -= dx * push
        o.y -= dy * push
      }
      v.x = clamp(v.x, v.r * 0.7, w - v.r * 0.7)
      if (v.y < -v.r) {
        v.y = keyLine
        v.x = rand(v.r, w - v.r)
      }
      const k = 1 + 0.026 * Math.sin(v.phase + time * 2)
      const d = Math.min(v.r * Math.min(1, 0.3 + v.age * 3), keyLine - v.y) * 2
      v.kind = keyAt(v.x, w)
      b.sprite(bubbles[v.kind], v.x, v.y, d * k, d / k, 0.13 * Math.sin(time + v.phase))
      b.sprite(
        music.notes[v.kind],
        v.x,
        v.y,
        d * 0.5,
        d * 0.5,
        0.16 * Math.sin(time * 2 + v.phase),
        0.9,
      )
    }
    for (let i = rings.length - 1; i >= 0; i--) {
      const v = rings[i],
        t = (v.age += dt) / 0.32
      if (t >= 1) {
        rings.splice(i, 1)
        continue
      }
      const d = v.r * (2 + t * 0.9)
      b.sprite(fx.ring, v.x, v.y, d, d, 0, 0.72 * (1 - t))
    }
    fx.draw(b, dt)
    music.render(b)
  }
  return { resize, touch, frame, pause: music.reset, release() {} }
}
