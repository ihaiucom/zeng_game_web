import { oval, sparkle } from './common'
import { tau } from './math'
import type { Models, Vec3 } from './models'
import type { Atlas, Paint, Tile } from './renderer'

const colors = [
  ['#ff5216', '#ff9321', '#fff5c2', '#ff6314', '#602431'],
  ['#1932ce', '#0c89ff', '#98f8ff', '#ffdc25', '#f0770a'],
  ['#ca1c88', '#ff6099', '#ffe2d1', '#ff9591', '#d52e80'],
  ['#05969a', '#26f5b9', '#fffbcc', '#ffe577', '#ee753b'],
  ['#ff8112', '#ffda30', '#fff9bd', '#ff9915', '#ff5023'],
]

function skin(a: Atlas, kind: number) {
  const [top, mid, belly, fin, edge] = colors[kind]
  const body = a.make(256, 192, (c) => {
    const base = c.createLinearGradient(0, 0, 0, 192)
    base.addColorStop(0, top)
    base.addColorStop(0.48, mid)
    base.addColorStop(1, belly)
    c.fillStyle = base
    c.fillRect(0, 0, 256, 192)
    if (kind === 0 || kind === 2) {
      for (const [x, w, curve] of kind === 0
        ? [
            [35, 21, -10],
            [110, 40, 33],
          ]
        : [
            [45, 17, 72],
            [90, 11, 70],
            [129, 8, 50],
          ]) {
        for (const rim of [true, false]) {
          c.strokeStyle = rim ? edge : '#fffdf2'
          c.lineWidth = rim ? w + 10 : w
          c.beginPath()
          c.moveTo(x, -12)
          c.bezierCurveTo(x + curve, 40, x - curve * 0.7, 118, x + 10, 208)
          c.stroke()
        }
      }
    } else if (kind === 1) {
      c.fillStyle = '#131565'
      c.beginPath()
      c.moveTo(0, 69)
      c.bezierCurveTo(42, 75, 105, 10, 228, 26)
      c.bezierCurveTo(109, 34, 192, 126, 0, 98)
      c.fill()
      c.fillStyle = '#2561f3'
      oval(c, 99, 77, 33, 12, -0.23)
      c.fillStyle = '#fff074'
      oval(c, 60, 136, 86, 15, 0.3)
    } else {
      for (let i = 0; i < 21; i++) {
        c.fillStyle = i % 2 ? '#ffffdc' : '#fff7a8'
        oval(c, 15 + (i % 7) * 21, 35 + Math.floor(i / 7) * 30 + (i % 2) * 13, 6, 6)
      }
      if (kind === 4) {
        c.fillStyle = '#fff'
        sparkle(c, 111, 84, 24)
        sparkle(c, 56, 59, 17)
      }
    }
    // Soft overlapping scales and reflected surface light.
    for (let j = 0; j < 10; j++) {
      for (let i = 0; i < 13; i++) {
        c.strokeStyle = 'rgba(255,255,245,.16)'
        c.lineWidth = 2
        c.beginPath()
        c.arc(13 * i + 6 * (j % 2), 14 * j + 19, 7, 2, 4.2)
        c.stroke()
      }
    }
    // Contact shadows under the near fin and eye.
    for (const [x, y, r] of [
      [111, 121, 45],
      [197, 82, 39],
      [101, 5, 51],
    ]) {
      const shadow = c.createRadialGradient(x, y, 1, x, y, r)
      shadow.addColorStop(0, '#52124097')
      shadow.addColorStop(1, '#52124000')
      c.fillStyle = shadow
      oval(c, x, y, r, r)
    }
    const cheek = c.createRadialGradient(191, 112, 1, 191, 112, 23)
    cheek.addColorStop(0, '#ff6c69d9')
    cheek.addColorStop(1, '#ff6c6900')
    c.fillStyle = cheek
    oval(c, 191, 112, 23, 23)
    c.beginPath()
    c.moveTo(210, 111)
    c.quadraticCurveTo(225, 124, 254, 109)
    c.quadraticCurveTo(224, 152, 210, 111)
    c.fillStyle = '#5c1f32'
    c.fill()
    c.fillStyle = '#ff7178'
    oval(c, 229, 123, 9, 3, -0.05)
  })
  const fins = a.make(96, 96, (c) => {
    const g = c.createLinearGradient(0, 0, 96, 0)
    g.addColorStop(0, edge)
    g.addColorStop(0.1, edge)
    g.addColorStop(0.14, '#fff9a3')
    g.addColorStop(0.18, fin)
    g.addColorStop(0.84, mid)
    g.addColorStop(1, top)
    c.fillStyle = g
    c.fillRect(0, 0, 96, 96)
    c.strokeStyle = '#fff4a751'
    c.lineWidth = 2
    for (let i = -5; i <= 5; i++) {
      c.beginPath()
      c.moveTo(88, 48)
      c.lineTo(13, 48 + i * 8)
      c.stroke()
    }
  })
  return { body, fins }
}

function eye(c: Paint) {
  c.fillStyle = '#391c3d'
  c.fillRect(0, 0, 160, 160)
  const g = c.createRadialGradient(91, 64, 10, 80, 80, 77)
  g.addColorStop(0, '#ffffff')
  g.addColorStop(0.76, '#fffaff')
  g.addColorStop(1, '#c9abc8')
  c.fillStyle = g
  oval(c, 80, 80, 77, 77)
  c.fillStyle = '#311d36'
  oval(c, 94, 80, 59, 67)
  c.fillStyle = '#c96619'
  oval(c, 94, 81, 53, 61)
  c.fillStyle = '#15122c'
  oval(c, 96, 75, 48, 54)
  c.fillStyle = '#fff'
  oval(c, 78, 48, 18, 18)
  oval(c, 117, 95, 8, 8)
}

const bend = (x: number) => Math.min(1, Math.max(0, -x * 0.88) ** 2)
function ball(
  m: Models,
  tile: Tile,
  [x, y, z]: Vec3,
  [rx, ry, rz]: Vec3,
  angle = 0,
  gloss = 0.38,
  detail = 12,
) {
  const cos = Math.cos(angle),
    sin = Math.sin(angle)
  m.surface(tile, detail, detail, (s, t) => {
    const u = Math.cos(s * Math.PI),
      v = Math.sin(s * Math.PI) * Math.cos(t * tau),
      w = Math.sin(s * Math.PI) * Math.sin(t * tau)
    return {
      p: [x + u * rx * cos - v * ry * sin, y + v * ry * cos + u * rx * sin, z + w * rz],
      n: [(u / rx) * cos - (v / ry) * sin, (v / ry) * cos + (u / rx) * sin, w / rz],
      uv: [0.5 + 0.5 * u, 0.5 - 0.5 * v],
      flex: bend(x + u * rx),
      gloss,
    }
  })
}

function crown(m: Models, a: Atlas) {
  const metal = a.make(16, 64, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 64)
    g.addColorStop(0, '#fff99e')
    g.addColorStop(0.55, '#ffb421')
    g.addColorStop(0.8, '#fff380')
    g.addColorStop(1, '#c3560a')
    c.fillStyle = g
    c.fillRect(0, 0, 16, 64)
  })
  const gem = a.make(8, 8, (c) => {
    c.fillStyle = '#f51c64'
    c.fillRect(0, 0, 8, 8)
  })
  m.surface(metal, 6, 48, (s, t) => {
    const angle = t * tau,
      x = Math.cos(angle),
      z = Math.sin(angle)
    const spike = Math.max(0, s - 0.5) * 0.31 * (1 + Math.cos(angle * 6)) * 0.5
    const r = 0.19 + 0.082 * s
    return {
      p: [0.21 + r * x, 0.45 + s * 0.195 + spike, r * z],
      n: [x, -0.32, z],
      uv: [0.5, 1 - s],
      gloss: 0.78,
    }
  })
  for (let i = 0; i < 6; i++) {
    const angle = (i * tau) / 6
    ball(
      m,
      metal,
      [0.21 + 0.272 * Math.cos(angle), 0.8, 0.272 * Math.sin(angle)],
      [0.038, 0.038, 0.038],
      0,
      0.63,
      8,
    )
  }
  for (const side of [-1, 1])
    ball(m, gem, [0.21, 0.573, 0.24 * side], [0.055, 0.062, 0.041], 0, 0.89, 10)
}

export function makeFish(m: Models, a: Atlas) {
  const eyes = a.make(160, 160, eye)
  return colors.map((_, kind) => {
    const { body, fins } = skin(a, kind)
    const h = [0.47, 0.52, 0.51, 0.63, 0.5][kind],
      thick = kind === 3 ? 0.49 : 0.37
    return m.mesh(() => {
      m.surface(body, 26, 24, (s, t) => {
        const u = Math.cos(s * Math.PI),
          r = Math.sin(s * Math.PI)
        const x = 0.06 + 0.78 * u,
          v = Math.cos(t * tau),
          w = Math.sin(t * tau)
        const taper = kind === 3 ? 0.1 : 0.27
        const radius = r * (1 + taper * u)
        return {
          p: [x, h * radius * v, thick * radius * w],
          n: [(u + taper * (2 * u * u - 1)) / 0.78, (r * v) / h, (r * w) / thick],
          uv: [0.5 + u * 0.5, 0.5 - radius * v * 0.47],
          flex: bend(x),
        }
      })
      // A fluted caudal fan with a forked trailing edge.
      m.surface(fins, 14, 16, (s, t) => {
        const u = Math.cos(s * Math.PI),
          r = Math.sin(s * Math.PI)
        const v = r * Math.cos(t * tau),
          w = r * Math.sin(t * tau)
        const x = -0.84 + 0.3 * u - (kind === 1 || kind === 2 ? 0.32 : 0.17) * v * v
        return {
          p: [x, v * (0.3 - 0.18 * u), 0.064 * w],
          n: [u / 0.3, v / 0.32, w / 0.064],
          uv: [0.5 + 0.5 * u, 0.5 - 0.5 * v],
          flex: bend(x),
        }
      })
      if (kind === 4) crown(m, a)
      else ball(m, fins, [-0.13, h * 0.89, 0], [0.39, kind === 2 ? 0.29 : 0.195, 0.074], -0.18)
      ball(m, fins, [-0.22, -h * 0.82, 0], [0.26, 0.105, 0.05], 0.25)
      for (const side of [-1, 1]) {
        ball(m, eyes, [0.495, h * 0.19, side * thick * 0.81], [0.17, 0.189, 0.13], 0, 0.11, 16)
        ball(m, fins, [-0.09, -0.09, side * thick * 0.95], [0.26, 0.141, 0.09], 0.24)
      }
    })
  })
}

export function makeLauncher(m: Models, a: Atlas) {
  const solid = (color: string) =>
    a.make(8, 8, (c) => {
      c.fillStyle = color
      c.fillRect(0, 0, 8, 8)
    })
  const brass = solid('#ffb134'),
    gold = solid('#ffe785'),
    ocean = solid('#009fae'),
    blue = solid('#123878'),
    light = solid('#88fffa')
  const tube = (tile: Tile, x: number, end: number, r: number, r2 = r) => {
    m.surface(tile, 1, 32, (s, t) => {
      const radius = r + (r2 - r) * s,
        y = Math.cos(t * tau),
        z = Math.sin(t * tau)
      return {
        p: [x + (end - x) * s, radius * y, radius * z],
        n: [(r - r2) / (end - x), y, z],
        uv: [0.5, 0.5],
        gloss: 0.76,
      }
    })
  }
  const barrel = m.mesh(() => {
    tube(ocean, 0, 1.06, 0.43, 0.25)
    tube(brass, 0.38, 0.42, 0.41, 0.43)
    tube(gold, 0.42, 0.49, 0.43)
    tube(brass, 0.49, 0.54, 0.43, 0.335)
    tube(light, 0.62, 0.69, 0.35, 0.34)
    tube(brass, 0.85, 0.95, 0.3, 0.39)
    tube(gold, 0.95, 1.06, 0.39)
    tube(brass, 1.06, 1.13, 0.39, 0.355)
    tube(blue, 1.13, 1.14, 0.356, 0)
    for (const side of [-1, 1]) {
      ball(m, gold, [0.18, side * 0.45, 0], [0.33, 0.13, 0.125], side * 0.91)
      ball(m, ocean, [0.19, side * 0.46, 0.06], [0.25, 0.08, 0.11], side * 0.91)
    }
  })
  const base = m.mesh(() => {
    ball(m, blue, [0, 0, 0], [0.54, 0.45, 0.38], 0, 0.42, 22)
    ball(m, brass, [0, 0, 0.16], [0.49, 0.42, 0.36], 0, 0.7, 22)
    ball(m, gold, [0, 0, 0.28], [0.42, 0.36, 0.29], 0, 0.55, 22)
    ball(m, ocean, [0, 0, 0.38], [0.36, 0.31, 0.32], 0, 0.76, 22)
    for (let i = 0; i < 10; i++)
      ball(
        m,
        gold,
        [0.407 * Math.cos((tau * i) / 10), 0.34 * Math.sin((tau * i) / 10), 0.37],
        [0.04, 0.04, 0.05],
        0,
        0.55,
        6,
      )
  })
  return { barrel, base }
}
