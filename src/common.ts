import { Atlas, Batch, type Paint, type Tile } from './renderer'
import { rand, tau, type Point } from './math'

export type PlaySound = (
  frequency: number,
  shape?: 'drop' | 'note' | 'paint',
  delay?: number,
  beat?: number,
) => void
export type Touch = Point & { id: number }
export type Game = {
  hud?: HTMLElement
  scenery?: { portrait: boolean; replace(image: HTMLImageElement): Atlas }
  pause?(): void
  idle?(): boolean
  resize(w: number, h: number): void
  touch(p: Touch, prev?: Touch): void
  release(id: number): void
  frame(batch: Batch, dt: number): void
}

export function oval(c: Paint, x: number, y: number, rx: number, ry: number, angle = 0) {
  c.beginPath()
  c.ellipse(x, y, rx, ry, angle, 0, tau)
  c.fill()
}
export function sparkle(c: Paint, x: number, y: number, r: number) {
  c.beginPath()
  c.moveTo(x, y - r)
  for (let i = 0; i < 4; i++) {
    const a = (i * Math.PI) / 2
    c.quadraticCurveTo(x, y, x + Math.cos(a) * r, y + Math.sin(a) * r)
  }
  c.fill()
}

export function background(atlas: Atlas, img: HTMLImageElement) {
  return atlas.make(1240, 1240, (c) => c.drawImage(img, 0, 0, 1240, 1240))
}

export function soap(atlas: Atlas, hue = 190) {
  return atlas.make(256, 256, (c) => {
    c.translate(128, 128)
    const g = c.createRadialGradient(0, 0, 12, 0, 0, 124)
    for (const [f, a] of [
      [0, 0.16],
      [0.56, 0.25],
      [0.8, 0.45],
      [0.95, 0.8],
      [1, 0.95],
    ])
      g.addColorStop(f, `hsla(${hue + 80 * f},95%,${62 + 23 * f}%,${a})`)
    c.fillStyle = g
    oval(c, 0, 0, 124, 124)
    const edge = c.createConicGradient(1, 0, 0)
    ;['#fffaa7', '#ffaddd', '#dacbff', '#87ffff', '#ffffff', '#fabbfb', '#8cdbff', '#fffaa7'].forEach(
      (v, i) => edge.addColorStop(i / 7, v),
    )
    c.lineWidth = 5
    c.strokeStyle = edge
    c.stroke()
    c.globalAlpha = 0.44
    c.fillStyle = edge
    oval(c, 0, 0, 122, 122)
    c.globalCompositeOperation = 'destination-out'
    const hole = c.createRadialGradient(0, 0, 0, 0, 0, 124)
    hole.addColorStop(0, '#000b')
    hole.addColorStop(0.7, '#0008')
    hole.addColorStop(1, '#0000')
    c.globalAlpha = 1
    c.fillStyle = hole
    oval(c, 0, 0, 124, 124)
    c.globalCompositeOperation = 'source-over'
    c.fillStyle = 'rgba(255,255,255,.87)'
    oval(c, -47, -83, 35, 12, -0.49)
    oval(c, -87, -47, 8, 10, 0.45)
    c.lineCap = 'round'
    for (const [a, b, r, size, color] of [
      [0.42, 1.36, 108, 9, '#ffffffa8'],
      [1.64, 2.28, 113, 5, '#ffcbe2'],
      [3.5, 4.6, 115, 3, 'white'],
      [5.2, 5.9, 114, 6, '#e4fff9af'],
    ] as const) {
      c.strokeStyle = color
      c.lineWidth = size
      c.beginPath()
      c.arc(0, 0, r, a, b)
      c.stroke()
    }
    c.fillStyle = '#fff'
    sparkle(c, 72, 70, 15)
  })
}

type Particle = Point & {
  vx: number
  vy: number
  size: number
  tile: Tile
  life: number
  max: number
  tint: number
  spin: number
  gravity: number
}
export class Effects {
  particles: Particle[] = []
  star: Tile
  dot: Tile
  ring: Tile
  glow: Tile
  constructor(a: Atlas) {
    this.star = a.make(96, 96, (c) => {
      c.fillStyle = '#fff'
      sparkle(c, 48, 48, 48)
    })
    this.dot = a.make(80, 80, (c) => {
      c.fillStyle = '#fff'
      oval(c, 40, 40, 39, 39)
    })
    this.ring = a.make(256, 256, (c) => {
      c.strokeStyle = '#fff'
      c.lineWidth = 4
      c.beginPath()
      c.arc(128, 128, 124, 0, tau)
      c.stroke()
    })
    this.glow = a.make(80, 80, (c) => {
      const g = c.createRadialGradient(40, 40, 0, 40, 40, 40)
      g.addColorStop(0, '#fff')
      g.addColorStop(0.4, '#ffffff70')
      g.addColorStop(1, '#fff0')
      c.fillStyle = g
      c.fillRect(0, 0, 80, 80)
    })
  }
  burst(x: number, y: number, n: number, tint: number, scale = 1, tile?: Tile) {
    const count = Math.min(n, 220 - this.particles.length)
    for (let i = 0; i < count; i++) {
      const a = ((i + Math.random()) * tau) / n,
        v = rand(44, 165) * scale,
        life = rand(0.42, 0.95)
      this.particles.push({
        x,
        y,
        vx: Math.sin(a) * v,
        vy: Math.cos(a) * v - 43 * scale,
        size: rand(7, 22) * scale,
        tile: tile ?? (i % 3 ? this.star : this.dot),
        life,
        max: life,
        tint: i % 3 ? tint : 0xffffff,
        spin: rand(-3, 3),
        gravity: 125 * scale,
      })
    }
  }
  draw(b: Batch, dt: number) {
    let n = 0
    for (const p of this.particles) {
      p.life -= dt
      if (p.life <= 0) continue
      p.x += p.vx * dt
      p.y += p.vy * dt
      p.vy += p.gravity * dt
      const f = p.life / p.max,
        d = p.size * Math.sqrt(f)
      b.sprite(p.tile, p.x, p.y, d, d, p.spin * f, Math.min(f * 2, 1), p.tint)
      this.particles[n++] = p
    }
    this.particles.length = n
  }
}
