export type Point = { x: number; y: number }
export const tau = Math.PI * 2
export const clamp = (v: number, min: number, max: number) => Math.max(min, Math.min(max, v))
export const rand = (min: number, max: number) => min + Math.random() * (max - min)
export const deltaAngle = (a: number, b: number) => Math.atan2(Math.sin(b - a), Math.cos(b - a))

// Test the full sweep so fast swipes don't jump over bubbles between pointer events.
export function nearSegment(p: Point, a: Point, b: Point, radius: number) {
  const dx = b.x - a.x,
    dy = b.y - a.y
  const f = clamp(((p.x - a.x) * dx + (p.y - a.y) * dy) / (dx * dx + dy * dy || 1), 0, 1)
  return (p.x - a.x - f * dx) ** 2 + (p.y - a.y - f * dy) ** 2 <= radius * radius
}

export function pixelRatio(w: number, h: number, ratio: number, quality: number) {
  return Math.min(ratio, 2, Math.sqrt(2100000 / (w * h)), 4096 / Math.max(w, h)) * quality
}
