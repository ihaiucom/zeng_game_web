import { type Paint } from './renderer'
import { oval } from './common'
import { tau } from './math'

// 600 × 260 dorsal view. The spine runs from the nose on the left to the tail on the right.
export function koi(c: Paint, kind: number) {
  const lead = ['#ff5822', '#ffbd26', '#fdf5e3'][kind]
  const fin = (shape: string, x: number, y: number, r: number, angle: number, sweep: number) => {
    const path = new Path2D(shape)
    const g = c.createRadialGradient(x, y, 2, x, y, r)
    g.addColorStop(0, lead)
    g.addColorStop(0.45, kind === 1 ? '#ffdc78cf' : '#ffe9cec7')
    g.addColorStop(1, '#fffefa68')
    c.fillStyle = g
    c.fill(path)
    c.strokeStyle = '#fff6daae'
    c.lineWidth = 1.4
    c.stroke(path)
    c.save()
    c.clip(path)
    for (let i = 0; i <= 25; i++) {
      const a = angle + (i * sweep) / 25
      c.beginPath()
      c.moveTo(x, y)
      c.quadraticCurveTo(
        x + r * 0.5 * Math.cos(a + 0.25),
        y + r * 0.5 * Math.sin(a + 0.25),
        x + r * 1.12 * Math.cos(a),
        y + r * 1.12 * Math.sin(a),
      )
      c.stroke()
    }
    c.restore()
  }
  for (let i = 0; i < 2; i++) {
    c.save()
    if (i) {
      c.translate(0, 260)
      c.scale(1, -1)
    }
    fin(
      'M396 129 C450 119 542 22 590 40 Q548 69 547 95 Q536 119 475 130 L409 134Z',
      416,
      130,
      190,
      -0.78,
      0.82,
    )
    fin('M250 105 Q321 12 353 64 Q333 65 327 78 Q315 96 275 108Z', 260, 95, 94, -1.1, 1.25)
    fin('M93 97 C127 28 139 10 199 12 Q179 27 185 46 Q188 74 140 101Z', 109, 94, 113, -1.5, 1.5)
    c.restore()
  }
  c.save()
  const body = new Path2D(
    'M14 130 C19 86 98 61 163 67 C269 68 351 113 444 119 Q462 130 444 141 C345 147 253 195 163 193 C90 197 19 174 14 130Z',
  )
  c.clip(body)
  c.fillStyle = kind === 1 ? '#ffbd2a' : '#fff8e6'
  c.fillRect(0, 0, 500, 260)
  const patches = [
    [
      'M-6 123 Q41 138 55 105 T110 92 Q139 131 97 138 Q66 140 71 181 L7 168Z',
      'M125 65 Q155 89 144 110 Q139 133 174 142 T188 202 L238 186 Q214 162 240 134 Q261 94 211 95 L190 66Z',
      'M258 75 Q237 116 276 122 T312 168 Q356 166 335 129 T350 85Z',
      'M375 99 Q366 127 395 134 L405 166 L445 136 L422 90Z',
    ],
    [
      'M-2 90 Q71 68 57 100 Q51 129 94 143 T109 194 L17 177Z',
      'M242 85 Q201 137 285 166 L340 172 Q296 125 313 75Z',
    ],
    [
      'M54 65 Q72 83 104 101 T124 159 L177 174 Q177 146 201 116 T202 70Z',
      'M232 192 Q256 159 237 130 Q217 120 271 95 T340 117 Q306 124 312 184Z',
      'M363 101 Q352 129 379 158 L428 143 Q392 127 412 103Z',
    ],
  ]
  c.fillStyle = kind === 2 ? '#252e3d' : kind === 1 ? '#ff8e12' : '#ff4814'
  for (const s of patches[kind]) c.fill(new Path2D(s))
  if (kind === 2) {
    c.fillStyle = '#ff421a'
    oval(c, 64, 129, 31, 29)
    oval(c, 184, 154, 21, 34)
    oval(c, 323, 119, 28, 18)
  }
  // Staggered scale rows catch the light at different angles.
  for (let col = 0; col < 26; col++)
    for (let j = -5; j <= 5; j++) {
      const x = 113 + col * 12,
        y = 130 + j * 14 + (col % 2) * 7
      c.beginPath()
      c.arc(x, y, 9, -1.18, 1.18)
      c.strokeStyle = 'rgba(122,55,7,.17)'
      c.lineWidth = 1.5
      c.stroke()
      c.beginPath()
      c.arc(x - 1, y - 1, 9, -1.18, 0.57)
      c.strokeStyle = `rgba(255,255,237,${0.17 + 0.24 * Math.random()})`
      c.stroke()
    }
  const shade = c.createLinearGradient(0, 66, 0, 194)
  for (const [f, color] of [
    [0, '#46200b80'],
    [0.15, '#e6914e22'],
    [0.39, '#fffffa55'],
    [0.51, '#fff1d80a'],
    [0.84, '#84290448'],
    [1, '#471d177f'],
  ] as const)
    shade.addColorStop(f, color)
  c.fillStyle = shade
  c.fillRect(0, 0, 500, 260)
  c.fillStyle = '#fffbe47d'
  oval(c, 52, 116, 19, 7, -0.25)
  c.restore()
  fin('M144 130 Q191 109 241 119 T330 129 Q251 139 144 130Z', 155, 130, 167, -0.22, 0.29)
  for (const sign of [-1, 1]) {
    const y = 130 + sign * 40
    c.fillStyle = '#bc8752'
    oval(c, 59, y, 15, 12)
    c.fillStyle = '#211e2b'
    oval(c, 58, y, 11, 10)
    c.fillStyle = '#fff'
    oval(c, 54, y - 3, 4, 3)
    c.beginPath()
    c.moveTo(25, 130 + sign * 13)
    c.quadraticCurveTo(14, 130 + sign * 35, 44, 130 + sign * 56)
    c.lineWidth = 2.7
    c.strokeStyle = '#fff3d3'
    c.stroke()
  }
}

export function lily(c: Paint) {
  c.translate(128, 128)
  const g = c.createRadialGradient(-14, -20, 8, 0, 0, 119)
  g.addColorStop(0, '#cfde6f')
  g.addColorStop(0.4, '#86b844')
  g.addColorStop(1, '#317431')
  c.beginPath()
  c.arc(0, 0, 118, 0.2, tau - 0.2)
  c.lineTo(-8, 0)
  c.closePath()
  c.fillStyle = g
  c.fill()
  c.lineWidth = 2.5
  c.strokeStyle = '#b3d860'
  c.stroke()
  c.strokeStyle = '#dee97573'
  c.lineWidth = 1.5
  for (let i = 1; i < 23; i++) {
    const a = (tau * i) / 23
    c.beginPath()
    c.moveTo(-8, 0)
    c.lineTo(113 * Math.cos(a), 113 * Math.sin(a))
    c.stroke()
  }
  c.fillStyle = '#deffea7e'
  oval(c, -54, -36, 12, 11)
  oval(c, -38, -53, 5, 5)
  c.fillStyle = '#fff'
  oval(c, -56, -40, 5, 3)
}
export function flower(c: Paint) {
  c.translate(128, 128)
  for (let i = 0; i < 24; i++) {
    c.rotate(tau / 12 + (i === 12 ? 0.26 : 0))
    if (i === 12) c.scale(0.71, 0.71)
    const g = c.createLinearGradient(0, 0, 0, -117)
    g.addColorStop(0, '#ac3c5e')
    g.addColorStop(0.28, '#ffe1ec')
    g.addColorStop(0.75, '#ffa9cb')
    g.addColorStop(1, '#e54e88')
    c.fillStyle = g
    c.strokeStyle = '#ffd8e4'
    c.lineWidth = 1.6
    c.beginPath()
    c.moveTo(0, 0)
    c.bezierCurveTo(-48, -45, -18, -95, 0, -117)
    c.bezierCurveTo(18, -95, 49, -45, 0, 0)
    c.fill()
    c.stroke()
  }
  c.fillStyle = '#ffb62c'
  oval(c, 0, 0, 34, 34)
  c.fillStyle = '#fff98d'
  for (let i = 0; i < 18; i++) {
    c.rotate(tau / 18)
    oval(c, 0, -32, 3, 7)
  }
  oval(c, 0, 0, 19, 19)
}
