import { type Atlas, type Batch, type Paint } from './renderer'
import { type Effects, type PlaySound, oval } from './common'
import { clamp } from './math'
import { Phrase, pitches } from './music'

export const tints = [0xff93c1, 0xffce59, 0x6df1ad, 0x75eaff, 0xcda1ff]
export const shellSize = (width: number, height: number) => Math.min(width * 0.184, height * 0.18, 110)

function note(c: Paint, kind: number) {
  const joined = kind % 2 === 1
  c.translate(64, 64)
  c.rotate(-0.13)
  const ink = '#' + tints[kind].toString(16)
  const path = new Path2D(joined ? 'M-23 22V-31L33 -41V13' : 'M3 21V-43C9 -26 36 -29 28 -4')
  c.lineCap = c.lineJoin = 'round'
  for (const [width, paint] of [
    [24, '#513c9666'],
    [21, 'white'],
    [13, ink],
  ] as const) {
    c.lineWidth = width
    c.strokeStyle = paint
    c.stroke(path)
    c.fillStyle = paint
    const head = (x: number, y: number) => oval(c, x, y, width * 0.5 + 12, width * 0.5 + 7, -0.3)
    if (joined) {
      head(-34, 29)
      head(22, 19)
    } else head(-10, 28)
  }
  c.fillStyle = '#ffffffb8'
  oval(c, joined ? -39 : -15, 24, 6, 3, -0.3)
}

function shell(c: Paint, kind: number) {
  const ink = '#' + tints[kind].toString(16)
  c.translate(80, 78)
  c.lineCap = 'round'
  for (let i = -3; i <= 3; i++) {
    c.save()
    c.rotate(i * 0.33)
    const r = 49 - Math.abs(i) * 4
    const fill = c.createLinearGradient(0, -r - 15, 0, 13)
    fill.addColorStop(0, '#fff')
    fill.addColorStop(0.32, ink)
    fill.addColorStop(1, '#9576d6')
    c.beginPath()
    c.moveTo(0, 9)
    c.lineTo(0, -r)
    c.strokeStyle = '#fffc'
    c.lineWidth = 29
    c.stroke()
    c.strokeStyle = fill
    c.lineWidth = 25
    c.stroke()
    c.restore()
  }
  c.fillStyle = '#fff2fb'
  oval(c, 0, 13, 18, 16)
  c.fillStyle = ink
  oval(c, 1, 15, 14, 12)
  c.fillStyle = '#fff'
  oval(c, -3, 10, 6, 4)
}

type Hit = { key: number; x: number; y: number; size: number; start: number; strong: boolean }
export function instruments(a: Atlas, fx: Effects, sound: PlaySound) {
  const notes = pitches.map((_, i) => a.make(128, 128, (c) => note(c, i)))
  const shells = pitches.map((_, i) => a.make(160, 128, (c) => shell(c, i)))
  let phrase = new Phrase()
  const hits: Hit[] = []
  const pulses = pitches.map(() => -Infinity)
  const seconds = () => performance.now() / 1000

  function play(key: number, x: number, y: number, size: number) {
    const now = seconds()
    const strike = phrase.strike(key, now)
    if (!strike) return
    const { beat, pitch, delay } = strike
    sound(pitch, 'note', delay, beat)
    hits.push({ key, x, y, size, start: now + delay, strong: beat === 3 })
  }
  function render(b: Batch) {
    const now = seconds()
    const d = shellSize(b.w, b.h)
    const bottom = b.h - d * 0.42 - 10
    for (let i = hits.length - 1; i >= 0; i--) {
      const hit = hits[i],
        age = now - hit.start
      if (age < 0) continue
      if (age > 1.35) {
        hits.splice(i, 1)
        continue
      }
      const { key, x, y, size, strong } = hit
      pulses[key] = Math.max(pulses[key], hit.start)
      const t = age / 1.35,
        fade = Math.min(1, (1 - t) * 2.3)
      const lift = (1 - (1 - t) ** 2) * Math.min(size * 3.7, b.h * 0.36)
      const py = y < d * 1.6 ? y + lift : y - lift
      const px = clamp(x + Math.sin(age * 5 + key) * size * 0.56, size / 2, b.w - size / 2)
      const width =
        size * (strong ? 1.3 : 1) * (0.48 + Math.min(0.6, age * 4)) * (1 + 0.15 * Math.sin(age * 14))
      b.sprite(fx.glow, px, py, width * 2.1, width * 2.1, 0, 0.67 * fade, tints[key])
      b.sprite(notes[key], px, py, width, width, 0.24 * Math.sin(age * 7), fade)
      if (strong) {
        for (const sign of [-1, 1]) {
          b.sprite(
            fx.star,
            px + sign * size * 0.68,
            py + size * 0.28,
            size * 0.45,
            size * 0.45,
            age * 2,
            fade,
            0xfff2a4,
          )
        }
      }
    }
    for (let i = 0; i < pitches.length; i++) {
      const x = ((i + 0.5) * b.w) / pitches.length
      const t = clamp((now - pulses[i]) / 0.52, 0, 1)
      const power = (1 - t) ** 2
      const bounce = Math.sin(t * Math.PI) * power
      const width = d * (1 + 0.19 * bounce)
      const y = bottom - d * 0.38 * bounce
      b.sprite(fx.glow, x, y, width * 1.7, width * 1.65, 0, 0.31 + power * 0.67, tints[i])
      b.sprite(shells[i], x, y, width, width * 0.8, 0, 0.89 + 0.11 * power)
      if (power > 0) b.sprite(fx.ring, x, y, d * (1 + t), d * (1 + t), 0, power * 0.84, tints[i])
    }
  }
  function reset() {
    hits.length = 0
    pulses.fill(-Infinity)
    phrase = new Phrase()
  }
  return { notes, play, render, reset }
}
