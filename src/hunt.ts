import { clamp, type Point } from './math.ts'

export const pearlValue = [1, 2, 2, 3, 5]
export const GOLD_TIME = 7
export const COMBO_TIME = 2.4

export class Hunt {
  level = 1
  score = 0
  pearls = 0
  combo = 0
  chain = 0
  gold = 0
  get target() {
    return Math.min(36, 12 + 6 * (this.level - 1))
  }
  get progress() {
    return this.gold > 0 ? this.gold / GOLD_TIME : this.pearls / this.target
  }

  advance(dt: number) {
    this.gold = Math.max(0, this.gold - dt)
    this.chain = Math.max(0, this.chain - dt)
    if (!this.chain) this.combo = 0
  }
  // Count consecutive successful casts. Count each fish only once, even when
  // several nets open simultaneously. Bonus catches never restart the timer.
  collect(value: number, powered = this.gold > 0) {
    if (!value) return 0
    this.combo++
    this.chain = COMBO_TIME
    const gained = value * (powered ? 2 : 1) + Math.min(4, Math.floor(this.combo / 3))
    this.score += gained
    if (!this.gold) {
      this.pearls += gained
      if (this.pearls >= this.target) {
        this.pearls = 0
        this.gold = GOLD_TIME
        this.level++
      }
    }
    return gained
  }
}

export type Target = Point & { size: number; caught: number; appear: number }
export function aim(p: Point, fish: Target[], radius: number, width: number, height: number) {
  let near = radius * 0.87
  let x = p.x,
    y = p.y
  for (const f of fish) {
    if (f.caught >= 0 || f.appear < 0.18 || f.x < 0 || f.y < 0 || f.x > width || f.y > height) continue
    const dist = Math.hypot(f.x - p.x, f.y - p.y) - f.size * 0.34
    if (dist < near) {
      near = dist
      x = f.x
      y = f.y
    }
  }
  return { x: clamp(x, 0, width), y: clamp(y, 0, height) }
}

export function catchable(net: Point, f: Target, radius: number) {
  return (
    f.appear >= 0.18 &&
    f.caught < 0 &&
    (net.x - f.x) ** 2 + (net.y - f.y) ** 2 <= (radius + f.size * 0.56) ** 2
  )
}
