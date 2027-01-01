import { type Atlas, type Batch, type Paint } from './renderer'
import { clamp, tau } from './math'
import { Effects, oval, soap, type Touch, type PlaySound, type Game } from './common'

const colors = [0xfa5476, 0xff953b, 0xffcc38, 0x48d796, 0x27bfea, 0x7970f9, 0xd675f5]
function rainbow(i: number) {
  const n = Math.floor(i),
    f = i - n
  const a = colors[n % colors.length],
    b = colors[(n + 1) % colors.length]
  const mix = (s: number) => Math.round(((a >> s) & 255) * (1 - f) + ((b >> s) & 255) * f)
  return mix(16) * 65536 + mix(8) * 256 + mix(0)
}

function star(c: Paint) {
  c.translate(128, 128)
  c.lineJoin = 'round'
  const g = c.createLinearGradient(0, -90, 0, 90)
  g.addColorStop(0, '#fff5a2')
  g.addColorStop(0.53, '#ffdc39')
  g.addColorStop(1, '#ffa729')
  c.strokeStyle = g
  c.lineWidth = 42
  c.fillStyle = g
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (i * tau) / 10,
      r = i % 2 ? 56 : 100
    c.lineTo(r * Math.sin(a), -r * Math.cos(a))
  }
  c.closePath()
  c.stroke()
  c.fill()
  for (const side of [-1, 1]) {
    c.fillStyle = '#ff9960'
    oval(c, side * 48, 16, 15, 9)
    c.fillStyle = '#592734'
    oval(c, side * 32, -2, 9, 14)
    c.fillStyle = '#fff'
    oval(c, side * 32 - 2, -7, 3.5, 4)
  }
  c.fillStyle = '#992d3e'
  c.beginPath()
  c.arc(0, 13, 17, 0, Math.PI)
  c.fill()
  c.fillStyle = '#ff8592'
  oval(c, 0, 24, 10, 5)
}

type Mark = { x: number; y: number; size: number; age: number; color: number; stamp: boolean }
export function draw(a: Atlas, sound: PlaySound): Game {
  const paper = a.make(640, 640, (c) => {
    c.fillStyle = '#fff8e9'
    c.fillRect(0, 0, 640, 640)
    c.fillStyle = '#d4a9893a'
    for (let y = 16; y < 640; y += 32) for (let x = 16; x < 640; x += 32) oval(c, x, y, 1.75, 1.75)
  })
  const face = a.make(256, 256, star),
    orb = soap(a, 325)
  const fx = new Effects(a)
  const marks: Mark[] = [],
    strokes = new Map<number, { phase: number; dist: number }>()
  let w = 1,
    h = 1,
    time = 0,
    unit = 36,
    index = 0,
    demo = true
  function resize(width: number, height: number) {
    for (const p of marks) {
      p.x *= width / w
      p.y *= height / h
    }
    w = width
    h = height
    unit = clamp(Math.min(w, h) * 0.085, 27, 64)
  }
  function touch(p: Touch, prev?: Touch) {
    demo = false
    if (!prev) {
      const phase = (index++ * 2) % colors.length
      strokes.set(p.id, { phase, dist: 0 })
      marks.push({ x: p.x, y: p.y, size: unit * 2.1, age: 0, color: colors[phase], stamp: true })
      fx.burst(p.x, p.y, 13, colors[phase], 1.3)
      sound(440 + phase * 45, 'paint')
    } else {
      const s = strokes.get(p.id)
      if (!s) return
      const dx = p.x - prev.x,
        dy = p.y - prev.y,
        d = Math.hypot(dx, dy)
      if (d < 0.4) return
      const steps = Math.ceil(d / (unit * 0.18))
      for (let j = 1; j <= steps; j++) {
        const t = j / steps
        s.phase += d / steps / (unit * 1.35)
        marks.push({
          x: prev.x + t * dx,
          y: prev.y + t * dy,
          size: unit * (1 + 0.1 * Math.sin(s.phase * 3)),
          color: rainbow(s.phase),
          age: 0,
          stamp: false,
        })
      }
      s.dist += d
      if (s.dist > unit * 1.8) {
        fx.burst(p.x, p.y, 4, rainbow(s.phase), 0.68)
        s.dist = 0
        sound(350 + (s.phase % 7) * 54, 'paint')
      }
    }
    if (marks.length > 2300) marks.splice(0, marks.length - 2300)
  }
  function frame(b: Batch, dt: number) {
    time += dt
    for (let i = 0; i < w; i += 640)
      for (let j = 0; j < h; j += 640) b.sprite(paper, i + 320, j + 320, 640)
    if (demo) {
      // A short example stroke follows the same path as the smiling star.
      const f = (Math.sin(time * 0.92 - 1.9) + 1) / 2
      const path = (t: number) => h * (0.5 + 0.115 * Math.sin(t * 7.8 + 0.3))
      const length = Math.min(w * 0.62, unit * 14),
        left = (w - length) * 0.5
      for (let k = 0; k < 7; k++)
        for (let j = 0; j < 110; j++) {
          const t = (j / 110) * (f * 0.46 + 0.54),
            d = unit * (0.08 + 0.25 * Math.sqrt(j / 110))
          b.sprite(fx.dot, left + length * t, path(t) + (k - 3) * d * 0.7, d, d, 0, 1, colors[k])
        }
      for (let i = 0; i < 14; i++) {
        const t = i / 14,
          d = (0.25 + 0.17 * Math.sin(time * 2.5 + i)) * unit
        b.sprite(
          fx.star,
          left + t * length,
          path(t) + (i % 2 ? -1 : 1) * unit * (1.5 + 0.5 * Math.sin(i)),
          d,
          d,
          time * 0.2,
          0.9,
          colors[i % 7],
        )
      }
      b.sprite(
        face,
        left + length * (f * 0.46 + 0.54),
        path(f * 0.46 + 0.54),
        unit * 3,
        unit * 3,
        Math.sin(time * 1.5) * 0.17,
      )
    }
    let count = 0
    for (const p of marks) {
      p.age += dt
      if (p.age >= 8) continue
      const alpha = clamp((8 - p.age) / 2, 0, 1)
      const d =
        p.size *
        (p.stamp
          ? 1 - 0.55 * Math.exp(-14 * p.age) + 0.14 * Math.sin(p.age * 15) * Math.exp(-4 * p.age)
          : 1) *
        alpha
      b.sprite(fx.dot, p.x, p.y, d, d, 0, alpha, p.color)
      if (p.stamp) {
        if (p.age < 0.5)
          b.sprite(
            fx.ring,
            p.x,
            p.y,
            d * (1 + 2 * p.age),
            d * (1 + 2 * p.age),
            0,
            1 - 2 * p.age,
            p.color,
          )
        b.sprite(orb, p.x, p.y, d * 1.04, d * 1.04, 0, alpha * 0.78)
        b.sprite(face, p.x, p.y, d * 0.77, d * 0.77, 0.22 * Math.sin(time * 2 + p.x), alpha)
      }
      marks[count++] = p
    }
    marks.length = count
    fx.draw(b, dt)
  }
  return {
    touch,
    release: (id) => strokes.delete(id),
    frame,
    resize,
    idle: () => !demo && marks.length === 0 && fx.particles.length === 0,
  }
}
