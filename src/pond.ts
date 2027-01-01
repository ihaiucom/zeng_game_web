import { type Atlas, type Batch, type Tile } from './renderer'
import { background, Effects, type Game, type PlaySound, type Touch } from './common'
import { rand, clamp, deltaAngle, tau, type Point } from './math'
import { koi, lily, flower } from './koi'

type Fish = Point & {
  angle: number
  speed: number
  beat: number
  turn: number
  length: number
  skin: Tile
  goal: Point
  wait: number
}
type Wave = Point & { r: number; age: number; power: number }

// Integrate the heading along a flexible spine. Separate strips let the tail
// lag behind turns without changing the length of the fish.
function swim(b: Batch, f: Fish, shadow: boolean) {
  const n = 30,
    step = f.length / n,
    half = (f.length * 130) / 600
  let x = f.x + (shadow ? half * 0.47 : 0),
    y = f.y + (shadow ? half * 0.85 : 0)
  let lx = 0,
    ly = 0,
    rx = 0,
    ry = 0
  b.tint(shadow ? 0x032131 : 0xffffff, shadow ? 0.31 : 0.98)
  for (let i = 0; i <= n; i++) {
    const t = i / n
    const angle = f.angle + Math.sin(f.beat - 5.2 * t) * (0.045 + 0.78 * t * t) - f.turn * t * 0.44
    const dx = Math.cos(angle),
      dy = Math.sin(angle)
    if (i) {
      x -= dx * step
      y -= dy * step
    }
    const px = x - dy * half,
      py = y + dx * half,
      qx = x + dy * half,
      qy = y - dx * half
    if (i) b.quad(f.skin, lx, ly, px, py, qx, qy, rx, ry, (i - 1) / n, t)
    lx = px
    ly = py
    rx = qx
    ry = qy
  }
}

// Refract the painted riverbed on a coarse mesh. Waves only update nearby
// vertices, keeping fragment cost independent of the number of touches.
const NX = 52,
  NY = 36
function waterMesh() {
  const flow = new Float32Array((NX + 1) * (NY + 1) * 2)
  const stride = 2 * (NX + 1)
  return (b: Batch, tex: Tile, waves: Wave[], time: number) => {
    const sx = b.w / NX,
      sy = b.h / NY
    for (let j = 0; j <= NY; j++)
      for (let i = 0; i <= NX; i++) {
        const k = j * stride + 2 * i
        flow[k] = i / NX + 0.0016 * Math.sin(i * 0.48 + j * 0.64 + time * 0.9)
        flow[k + 1] = j / NY + 0.0019 * Math.sin(j * 0.48 - i * 0.28 - time * 0.73)
      }
    for (const p of waves) {
      const range = p.r + 50
      const endX = Math.min(NX, (p.x + range) / sx),
        endY = Math.min(NY, (p.y + range) / sy)
      for (let j = Math.max(0, Math.ceil((p.y - range) / sy)); j <= endY; j++)
        for (let i = Math.max(0, Math.ceil((p.x - range) / sx)); i <= endX; i++) {
          const x = sx * i - p.x,
            y = sy * j - p.y,
            d = Math.sqrt(x * x + y * y) || 1
          const q = (d - p.r) / 50
          if (Math.abs(q) >= 1) continue
          const k = j * stride + 2 * i
          const displacement =
            (12 * Math.sin(q * 5) * (1 - q * q) ** 2 * (1 - p.age / 1.55) * p.power) / d
          flow[k] += (displacement * x) / b.w
          flow[k + 1] += (displacement * y) / b.h
        }
    }
    b.tint()
    function vertex(i: number, j: number) {
      const k = j * stride + i * 2
      b.vertex(
        i * sx,
        j * sy,
        tex.x + tex.w * clamp(flow[k], 0, 1),
        tex.y + tex.h * clamp(flow[k + 1], 0, 1),
      )
    }
    for (let j = 0; j < NY; j++)
      for (let i = 0; i < NX; i++) {
        vertex(i, j)
        vertex(i + 1, j)
        vertex(i + 1, j + 1)
        vertex(i + 1, j + 1)
        vertex(i, j + 1)
        vertex(i, j)
      }
  }
}

export function pond(a: Atlas, sound: PlaySound, img: HTMLImageElement): Game {
  const floor = background(a, img)
  const skins = [0, 1, 2].map((k) => a.make(600, 260, (c) => koi(c, k)))
  const pad = a.make(256, 256, lily),
    lotus = a.make(256, 256, flower)
  const fx = new Effects(a),
    water = waterMesh()
  const shoal: Fish[] = [],
    waves: Wave[] = []
  const targets = new Map<number, Touch>()
  let w = 1,
    h = 1,
    unit = 100,
    time = 0,
    last: Point = { x: 0, y: 0 },
    linger = 0
  const randomGoal = () => ({ x: rand(0.16, 0.84) * w, y: rand(0.16, 0.84) * h })
  function resize(width: number, height: number) {
    w = width
    h = height
    unit = clamp(Math.min(w, h) * 0.315, 110, 240)
    shoal.length = 0
    waves.length = 0
    const n = clamp(Math.round((w * h) / (unit * unit * 3.3)), 5, 9)
    for (let i = 0; i < n; i++) {
      const t = (i * tau) / n
      shoal.push({
        x: w * (0.5 + 0.29 * Math.cos(t)),
        y: h * (0.5 + 0.29 * Math.sin(t)),
        angle: t + 2,
        length: unit * (i === 0 ? 1.14 : rand(0.64, 1)),
        speed: unit * 0.31,
        beat: i,
        turn: 0,
        skin: skins[i % 3],
        goal: randomGoal(),
        wait: rand(1, 4),
      })
    }
  }
  function touch(p: Touch, prev?: Touch) {
    const anchor = targets.get(p.id)
    if (prev && anchor && Math.hypot(anchor.x - p.x, anchor.y - p.y) < 16) return
    targets.set(p.id, p)
    last = p
    linger = 2.5
    const power = prev ? 0.43 : 1
    if (waves.length >= 16) waves.shift()
    waves.push({ x: p.x, y: p.y, age: 0, r: 8, power })
    fx.burst(p.x, p.y, prev ? 3 : 13, 0xc2ffff, power)
    if (!prev) sound(rand(360, 535), 'drop')
  }
  function update(f: Fish, i: number, goal: Point | undefined, dt: number) {
    const l = f.length
    f.wait -= dt
    if (f.wait < 0 || Math.hypot(f.goal.x - f.x, f.goal.y - f.y) < l * 0.32) {
      f.goal = randomGoal()
      f.wait = rand(3.5, 7)
    }
    const p = goal ?? f.goal
    const dx = p.x - f.x,
      dy = p.y - f.y,
      d = Math.hypot(dx, dy)
    let aim = Math.atan2(dy, dx)
    const radius = l * (0.19 + 0.045 * i)
    if (goal && d < radius * 2) aim += clamp(2 - d / radius, 0, 1.55) * (i % 2 ? 1 : -1) * 1.3
    let ax = Math.cos(aim),
      ay = Math.sin(aim)
    for (const o of shoal) {
      if (o === f) continue
      const x = f.x - o.x,
        y = f.y - o.y,
        dist = Math.hypot(x, y) || 0.01
      const force = clamp(1 - dist / (l * 0.49), 0, 1) * 1.6
      ax += (x / dist) * force
      ay += (y / dist) * force
    }
    const margin = l * 0.32
    ax += ((Math.max(0, margin - f.x) - Math.max(0, f.x - w + margin)) * 1.8) / margin
    ay += ((Math.max(0, margin - f.y) - Math.max(0, f.y - h + margin)) * 1.8) / margin
    const delta = deltaAngle(f.angle, Math.atan2(ay, ax))
    const turn = clamp(delta * 2.5, -2.55, 2.55)
    f.turn += (turn - f.turn) * Math.min(1, dt * 4)
    f.angle += f.turn * dt
    const v = goal ? clamp(d / l, 0.23, 1.15) : 0.31 + 0.08 * Math.sin(time + i)
    f.speed += (v * l - f.speed) * Math.min(1, dt * 2)
    f.beat += dt * (2.7 + (f.speed / l) * 4)
    const step = dt * f.speed * (1 - 0.24 * Math.abs(turn))
    f.x = clamp(f.x + Math.cos(f.angle) * step, 8, w - 8)
    f.y = clamp(f.y + Math.sin(f.angle) * step, 8, h - 8)
  }
  function frame(b: Batch, dt: number) {
    time += dt
    linger -= dt
    const active = Array.from(targets.values())
    water(b, floor, waves, time)
    shoal.forEach((f, i) => {
      const goal = active.length ? active[i % active.length] : linger > 0 ? last : undefined
      update(f, i, goal, dt)
      swim(b, f, true)
    })
    for (const f of shoal) swim(b, f, false)
    for (let i = 0; i < 64; i++) {
      const x = w * ((0.1 + i * 0.617) % 1) + Math.sin(time * 0.34 + i) * 21,
        y = h * ((0.085 + i * 0.277) % 1) + Math.cos(time * 0.4 + i) * 13
      const d = unit * (0.042 + 0.036 * Math.sin(time * 1.9 + i * 7.54))
      b.sprite(fx.glow, x, y, d * 2, d * 2, 0, 0.27, 0xcafffa)
      if (i % 3 === 0) b.sprite(fx.star, x, y, d, d, 0, 0.78)
    }
    for (const [x, y, r, angle] of [
      [0.045, 0.13, 0.62, -0.6],
      [0.15, 0.04, 0.52, 1.3],
      [0.91, 0.87, 0.64, 3.6],
      [0.79, 0.96, 0.42, 2.1],
      [0.99, 0.76, 0.4, 1.5],
    ]) {
      const d = r * unit,
        k = angle + 0.05 * Math.sin(time * 0.61 + angle)
      b.sprite(pad, x * w + 3, y * h + 8, d, d, k, 0.38, 0x001915)
      b.sprite(pad, x * w, y * h, d, d, k)
    }
    b.sprite(lotus, 0.105 * w, 0.092 * h, unit * 0.52, unit * 0.52, 0.13 * Math.sin(time * 0.46))
    for (let i = waves.length - 1; i >= 0; i--) {
      const p = waves[i]
      p.age += dt
      p.r += dt * (73 + 52 * p.power)
      if (p.age >= 1.55) {
        waves.splice(i, 1)
        continue
      }
      const d = 2 * p.r,
        alpha = p.power * (1 - p.age / 1.55)
      b.sprite(fx.ring, p.x, p.y + 3, d, d, 0, alpha * 0.55, 0x00556c)
      b.sprite(fx.ring, p.x, p.y, d, d, 0, alpha * 0.9, 0xb4fff7)
      b.sprite(fx.ring, p.x, p.y, d * 0.78, d * 0.78, 0, alpha * 0.44)
    }
    fx.draw(b, dt)
  }
  return {
    touch,
    release: (id) => {
      targets.delete(id)
      linger = 2
    },
    frame,
    resize,
  }
}
