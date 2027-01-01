import type { Game, Touch } from './common'
import { clamp, rand, tau, type Point } from './math'
import { Models } from './models'
import type { Atlas, Batch } from './renderer'
import { makeFish, makeLauncher } from './reef-models'
import { seaArt, seaHud } from './sea-art'
import type { SeaSound } from './sea-audio'
import { Hunt, aim, catchable, GOLD_TIME, pearlValue } from './hunt'

type Fish = Point & {
  kind: number
  size: number
  lane: number
  depth: number
  phase: number
  direction: number
  speed: number
  caught: number
  appear: number
  target: Point
  offset: number
}
type Cast = Point & {
  origin: Point
  age: number
  travel: number
  gold: boolean
  radius: number
  opened: boolean
}
type Loot = Point & { age: number; value: number }
type PlaySea = (type: SeaSound, pan: number, amount?: number) => void

export function fishing(atlas: Atlas, image: HTMLImageElement, sound: PlaySea): Game {
  const art = seaArt(atlas, image),
    { fx, ball, star } = art
  const models = (atlas.models = new Models())
  const skins = makeFish(models, atlas),
    launcher = makeLauncher(models, atlas)
  const ui = seaHud(),
    hunt = new Hunt()
  const fish: Fish[] = [],
    casts: Cast[] = [],
    loot: Loot[] = []
  const fingers = new Map<number, Touch>()
  let aimPoint: Point = { x: 0, y: 0 },
    lastCast = -1,
    ambientAt = 1.2
  const drift = Array.from({ length: 86 }, () => ({
    u: Math.random(),
    v: Math.random(),
    r: rand(0.35, 1),
  }))
  let w = 1,
    h = 1,
    unit = 1,
    time = 0,
    angle = Math.PI / 2,
    kick = 0,
    next = 0,
    turn = 0,
    goalX = 48,
    goalY = 48
  let cannon = 1,
    baseY = 1,
    score = -1,
    combo = -1,
    gold = false,
    nextVoice = 0,
    nextSplash = 0
  const pan = (x: number) => (2 * x) / w - 1

  function spawn(index: number, first = false): Fish {
    const rare = index === 0
    const kind = rare ? 4 : (index + Math.floor(time)) % 4
    const depth = rare ? 0.1 : rand(0.05, 0.96)
    const size = unit * (rare ? 1.43 : 1.19 - 0.55 * depth)
    // Sample several clearings to avoid spawning on a neighbour's face.
    let x = w * 0.47,
      lane = 0.425,
      clearance = -1
    for (let i = 0; i < (first && rare ? 0 : 16); i++) {
      const px = rand(0.09, 0.91) * w,
        py = rand(0.18, 0.79)
      let space = Infinity
      for (const other of fish) {
        if (other.caught >= 0) continue
        space = Math.min(
          space,
          Math.hypot(px - other.x, 1.35 * (py * h - other.y)) / (size + other.size),
        )
      }
      if (space > clearance) {
        x = px
        lane = py
        clearance = space
      }
    }
    const direction = index % 2 === 0 ? 1 : -1
    return {
      kind,
      size,
      depth,
      direction,
      lane,
      x,
      y: lane * h,
      phase: rand(0, tau),
      speed: rand(0.85, 1.48) * (rare ? 0.82 : 1),
      caught: -1,
      appear: first ? 1 : 0,
      target: { x: 0, y: 0 },
      offset: 0,
    }
  }
  function resize(width: number, height: number) {
    const sx = width / w,
      sy = height / h,
      oldUnit = unit
    w = width
    h = height
    unit = clamp(Math.sqrt(w * h) * 0.077, 34, Math.min(120, h * 0.108))
    cannon = clamp(unit * 1.18, 44, h * 0.135)
    baseY = h - cannon * 0.27
    const scale = unit / oldUnit
    for (const f of fish) {
      f.x *= sx
      f.y *= sy
      f.size *= scale
      f.offset *= sy
    }
    for (const c of casts) {
      c.x *= sx
      c.y *= sy
      c.origin.x *= sx
      c.origin.y *= sy
      c.radius *= scale
    }
    for (const p of loot) {
      p.x *= sx
      p.y *= sy
    }
    const count = clamp(Math.round(((w * h) / (unit * unit)) * 0.088), 11, 22)
    if (fish.length > count) fish.length = count
    while (fish.length < count) fish.push(spawn(fish.length, true))
    const shell = ui.hud.querySelector('.shell')!.getBoundingClientRect()
    goalX = shell.x + shell.width / 2
    goalY = shell.y + shell.height / 2
  }

  function cast(p: Point) {
    ui.tip.hidden = true
    aimPoint = p
    lastCast = time
    const powered = hunt.gold > 0
    const radius = unit * (powered ? 2.68 : 1.56)
    const point = aim(p, fish, radius, w, h)
    angle = clamp(Math.atan2(baseY - point.y, point.x - w / 2), 0.2, Math.PI - 0.2)
    const length = cannon * 1.05
    const origin = { x: w / 2 + Math.cos(angle) * length, y: baseY - Math.sin(angle) * length }
    const travel = clamp(
      Math.hypot(origin.x - point.x, origin.y - point.y) / (Math.max(w, h) * 2.93),
      0.078,
      0.27,
    )
    casts.push({ ...point, origin, travel, radius, gold: powered, age: 0, opened: false })
    kick = 1
    next = time + (powered ? 0.27 : 0.39)
    if (time >= nextVoice) {
      sound('cast', pan(point.x))
      nextVoice = time + 0.084
    }
  }

  function open(net: Cast) {
    net.opened = true
    let value = 0
    for (const f of fish) {
      if (!catchable(net, f, net.radius)) continue
      f.caught = 0
      f.target = net
      value += pearlValue[f.kind]
      fx.burst(f.x, f.y, 9, 0xffe592, unit / 58)
    }
    fx.burst(net.x, net.y, 12, 0xbdfaff, unit / 66, art.bubble)
    const isGold = hunt.gold > 0
    const gained = hunt.collect(value, net.gold)
    const x = pan(net.x)
    if (time >= nextSplash) {
      nextSplash = time + 0.08
      sound('splash', x)
      if (gained) sound('pearl', x, hunt.combo)
    }
    if (gained) loot.push({ x: net.x, y: net.y, age: 0, value: gained })
    if (!isGold && hunt.gold) {
      sound('treasure', 0)
      fx.burst(w * 0.5, h * 0.37, 36, 0xffe375, unit / 39, star)
    }
  }

  function swim(dt: number) {
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i]
      f.phase += dt * (4.2 + f.speed * 1.66)
      if (f.caught >= 0) {
        f.caught += dt
        f.x += (f.target.x - f.x) * dt * 6
        f.y += (f.target.y - f.y) * dt * 6
        if (f.caught > 0.38) fish[i] = spawn(i)
        continue
      }
      f.appear = Math.min(1, f.appear + dt * 1.45)
      const wave = time * 1.05 + i * 1.3
      const speed = f.speed * (1 + hunt.level * 0.035) * (1 + 0.12 * Math.sin(f.phase))
      f.x += f.direction * unit * Math.min(speed, 2.24) * dt
      f.y = h * f.lane + unit * (0.34 * Math.sin(wave) + 0.19 * Math.cos(time * 1.8 + i)) + f.offset
      if (
        (f.direction === 1 && f.x > w + 1.5 * f.size) ||
        (f.direction === -1 && f.x < -1.5 * f.size)
      ) {
        f.x = f.direction > 0 ? -f.size * 1.4 : w + f.size * 1.4
        f.lane = rand(0.18, 0.81)
        f.offset = 0
      }
    }
    // School members passing one another steer vertically before their
    // silhouettes overlap. Let them gradually return to their own lanes.
    for (let i = 0; i < fish.length; i++) {
      const f = fish[i]
      if (f.caught >= 0) continue
      let steer = -0.62 * f.offset
      for (let j = 0; j < fish.length; j++) {
        const g = fish[j]
        if (i === j || g.caught >= 0) continue
        const span = f.size + g.size
        const dx = (g.x - f.x) / 1.28,
          dy = (f.y - g.y) * 1.52
        const d2 = dx * dx + dy * dy
        if (d2 < span * span)
          steer += (Math.sign(dy) || Math.sign(i - j)) * (span - Math.sqrt(d2)) * 1.55
      }
      f.offset = clamp(
        f.offset + dt * clamp(steer, -unit, unit),
        (0.175 - f.lane) * h,
        (0.805 - f.lane) * h,
      )
    }
  }

  function water(b: Batch) {
    art.background(b)
    for (let i = 0; i < 6; i++) {
      const slope = (i - 2.5) * 0.22 + 0.07 * Math.sin(time * 0.4 + i)
      b.sprite(
        art.ray,
        w * 0.5 - slope * h * 0.36,
        h * 0.34,
        w * (i % 2 ? 0.12 : 0.24),
        h * 0.87,
        slope,
        0.21 + 0.14 * Math.sin(time * 0.83 + i),
      )
    }
    for (let i = 0; i < drift.length; i++) {
      const { u, v, r } = drift[i],
        x = u * w + Math.sin(i + time * 0.91) * unit * 0.16
      const y = h * ((v + time * r * 0.046) % 1)
      const d = r * unit * (i % 4 ? 0.064 : 0.28)
      b.sprite(i % 4 ? fx.dot : art.bubble, x, h - y, d, d, 0, r * (i % 4 ? 0.53 : 0.62))
    }
    for (const f of fish) {
      if (f.kind !== 4 || f.caught >= 0) continue
      b.sprite(fx.glow, f.x, f.y, f.size * 3.4, f.size * 2.5, 0, 0.48 * f.appear, 0xffed75)
      for (let j = 0; j < 6; j++) {
        const t = (j * tau) / 6 + time * 0.89
        b.sprite(
          fx.star,
          f.x + f.size * Math.cos(t),
          f.y + f.size * 0.73 * Math.sin(t),
          f.size * 0.18 * (1 + Math.sin(t * 3 + time * 4)) * f.appear,
          undefined,
          t,
          1,
          0xfffbcf,
        )
      }
    }
  }

  function drawModels(b: Batch) {
    b.sprite(fx.glow, w / 2, baseY, cannon * 2.1, cannon * 1.1, 0, 0.78, 0x03224f)
    models.begin(b)
    for (const f of fish) {
      const turn = 0.32 + 0.24 * Math.sin(f.phase * 0.31) + 0.106 * Math.sin(f.phase)
      const yaw = f.direction === 1 ? turn : Math.PI - turn
      const hit = Math.max(0, f.caught / 0.38)
      const size = f.size * (1 - hit * hit) * (1 - (1 - f.appear) ** 2)
      const tilt = f.direction * (0.125 * Math.sin(f.phase * 0.27) + hit * 0.9)
      models.place(
        skins[f.kind],
        f.x,
        f.y,
        size,
        yaw,
        tilt,
        0.26 + 0.59 * f.depth,
        f.phase,
        f.depth ** 3 * 0.32 + (1 - f.appear) * 0.57,
        hit * 0.84,
      )
    }
    const recoil = cannon * kick * 0.16
    const flash = hunt.gold ? 0.16 + 0.08 * Math.cos(time * 10) : 0
    models.place(
      launcher.barrel,
      w / 2 - Math.cos(angle) * recoil,
      baseY + Math.sin(angle) * recoil,
      cannon,
      -0.19,
      angle,
      0.156,
      0,
      0,
      flash,
    )
    models.place(launcher.base, w / 2, baseY, cannon, 0, 0, 0.09, 0, 0, flash)
    b.sprite(star, w / 2, baseY - cannon * 0.04, cannon * 0.5, undefined, 0.07 * Math.sin(time * 4))
    const d = cannon * (0.78 + kick * 0.44)
    b.sprite(
      fx.glow,
      w / 2 + Math.cos(angle) * (cannon - recoil),
      baseY - Math.sin(angle) * (cannon - recoil),
      d,
      d,
      0,
      0.25 + kick * 0.74,
      hunt.gold ? 0xffca21 : 0x8fffff,
    )
  }

  function drawCasts(b: Batch) {
    for (const c of casts) {
      const col = c.gold ? 0xffcc29 : 0x93fcff
      const { x, y, origin } = c
      if (c.age < c.travel) {
        const u = c.age / c.travel
        b.sprite(fx.ring, x, y, unit * 0.83, undefined, 0, 0.6, col)
        for (let i = 5; i >= 0; i--) {
          const t = Math.max(0, u - i * 0.055)
          const px = origin.x + (x - origin.x) * t,
            py = origin.y + (y - origin.y) * t
          const size = unit * (0.6 - i * 0.065)
          b.sprite(fx.glow, px, py, size * 1.9, undefined, 0, 0.87 - i * 0.14, col)
          b.sprite(i ? fx.dot : ball, px, py, size, undefined, 0, 1 - i * 0.15)
        }
      } else {
        const t = (c.age - c.travel) / 0.58
        const alpha = Math.min(1, (1 - t) * 2)
        const pulse = 1 - Math.max(0, 1 - t * 6) ** 2 + 0.045 * Math.sin(10 * t)
        const size = 2.16 * c.radius * pulse
        b.sprite(fx.ring, x, y, c.radius * (1.92 + t), undefined, 0, (1 - t) * 0.9, col)
        b.sprite(art.net, x, y, size, size, t * 0.31, alpha * 0.83, c.gold ? 0xffd640 : 0xc2ffff)
        for (let i = 0; i < 10; i++) {
          const a = (i * tau) / 10 + t * 0.31,
            d = size * 0.46
          b.sprite(
            fx.star,
            x + Math.sin(a) * d,
            y - Math.cos(a) * d,
            unit * 0.36,
            undefined,
            a,
            alpha,
            0xfff7b1,
          )
        }
      }
    }
  }

  function drawLoot(b: Batch, dt: number) {
    let n = 0
    for (const p of loot) {
      p.age += dt
      if (p.age >= 1.04) continue
      const t = clamp((p.age - 0.15) / 0.75, 0, 1),
        f = t * t
      const x = p.x + (goalX - p.x) * f,
        y = p.y + (goalY - p.y) * f - unit * 1.26 * Math.sin(Math.PI * t)
      if (t < 1) {
        b.sprite(fx.glow, x, y, unit * 1.65, undefined, 0, 0.85, 0xffef94)
        b.sprite(ball, x, y, unit * (0.6 - 0.24 * t))
      }
      const num = '+' + p.value,
        size = clamp(unit * 0.65, 28, 54)
      for (let i = 0; i < num.length; i++)
        b.sprite(
          art.digits[i === 0 ? 10 : Number(num[i])],
          clamp(p.x, size, w - size) + size * 0.54 * (i - (num.length - 1) / 2),
          p.y - size * (0.8 + p.age),
          size * 0.75,
          size,
          0,
          (1.04 - p.age) * 3,
        )
      loot[n++] = p
    }
    loot.length = n
  }

  function updateHud() {
    const powered = hunt.gold > 0
    if (score !== hunt.score || powered !== gold) {
      score = hunt.score
      gold = powered
      ui.hud.classList.toggle('gold', powered)
      ui.title.textContent = powered ? '金网 ×2' : `第 ${hunt.level} 关`
      ui.total.textContent = `${score} 珍珠`
    }
    ui.prize.hidden = hunt.gold < GOLD_TIME - 1.26
    if (hunt.combo !== combo) {
      combo = hunt.combo
      ui.combo.textContent = combo >= 2 ? `连捕 × ${combo}` : ''
    }
    ui.fill.style.transform = `scaleX(${hunt.progress})`
  }
  return {
    hud: ui.hud,
    scenery: art.scenery,
    resize,
    touch(p, prev) {
      fingers.set(p.id, p)
      const swept =
        time - lastCast > 0.126 && Math.hypot(aimPoint.x - p.x, aimPoint.y - p.y) > unit * 1.7
      if ((!prev || swept) && casts.length < 10) cast(p)
    },
    release(id) {
      fingers.delete(id)
    },
    pause() {
      fingers.clear()
    },
    frame(b, dt) {
      time += dt
      if (time >= ambientAt) {
        sound('current', rand(-1, 1))
        ambientAt = time + rand(3.3, 4.6)
      }
      kick = Math.max(0, kick - dt * 5)
      hunt.advance(dt)
      if (fingers.size && time >= next && casts.length < 10)
        cast(Array.from(fingers.values())[turn++ % fingers.size])
      swim(dt)
      let n = 0
      for (const c of casts) {
        c.age += dt
        if (c.age >= c.travel && !c.opened) open(c)
        if (c.age < c.travel + 0.58) casts[n++] = c
      }
      casts.length = n
      water(b)
      drawModels(b)
      drawCasts(b)
      fx.draw(b, dt)
      drawLoot(b, dt)
      updateHud()
    },
  }
}
