import { Effects, oval, soap, sparkle } from './common'
import { tau } from './math'
import type { Atlas, Batch, Paint } from './renderer'

function mesh(c: Paint) {
  c.translate(240, 240)
  const shade = c.createRadialGradient(0, 0, 0, 0, 0, 236)
  shade.addColorStop(0, '#fff0')
  shade.addColorStop(0.8, '#fff6')
  shade.addColorStop(0.96, '#fffa')
  shade.addColorStop(1, '#fff0')
  c.fillStyle = shade
  oval(c, 0, 0, 236, 236)
  c.strokeStyle = '#fff'
  c.lineWidth = 4
  c.beginPath()
  for (let i = 0; i < 20; i++) {
    c.rotate(tau / 20)
    for (const dir of [-1, 1]) {
      c.moveTo(16, 0)
      c.quadraticCurveTo(124, dir * 31, 222 * Math.cos(tau / 10), dir * 222 * Math.sin(tau / 10))
    }
  }
  c.stroke()
  c.lineWidth = 6
  c.beginPath()
  c.arc(0, 0, 220, 0, tau)
  c.stroke()
  c.fillStyle = '#fff'
  for (let i = 0; i < 20; i++) {
    c.rotate(tau / 20)
    oval(c, 220, 0, 9, 9)
    oval(c, 97, 0, 4, 4)
  }
}

function pearl(c: Paint) {
  const g = c.createRadialGradient(43, 30, 5, 55, 53, 61)
  for (const [t, color] of ['#fff', '#fffde6', '#9efaff', '#7599ff', '#feadf1', '#fff8cc'].entries())
    g.addColorStop(t / 5, color)
  c.fillStyle = g
  oval(c, 56, 56, 54, 54)
  c.strokeStyle = '#fffdde'
  c.lineWidth = 3
  c.stroke()
  c.fillStyle = '#fff'
  oval(c, 37, 25, 14, 7, -0.47)
  sparkle(c, 82, 69, 11)
}

function badge(c: Paint) {
  c.translate(64, 64)
  const g = c.createLinearGradient(0, -57, 0, 52)
  g.addColorStop(0, '#fffedb')
  g.addColorStop(0.35, '#ffe359')
  g.addColorStop(1, '#ff910d')
  c.fillStyle = g
  c.lineJoin = 'round'
  c.lineWidth = 8
  c.strokeStyle = '#fff4a6'
  c.beginPath()
  for (let i = 0; i < 10; i++) {
    const a = (tau * i) / 10,
      r = i % 2 ? 31 : 58
    c.lineTo(Math.sin(a) * r, -Math.cos(a) * r)
  }
  c.closePath()
  c.stroke()
  c.fill()
  c.fillStyle = '#fff'
  sparkle(c, -13, -10, 15)
}

export function seaArt(a: Atlas, img: HTMLImageElement) {
  // Store a portrait plate sideways to leave room below for the mesh textures.
  const w = 1672,
    h = 1051
  const reef = a.make(w, h, () => {})
  const scenery = {
    portrait: false,
    replace(image: HTMLImageElement) {
      const c = a.canvas.getContext('2d')!
      c.save()
      c.translate(reef.x - 0.5, reef.y - 0.5)
      this.portrait = image.naturalHeight > image.naturalWidth
      if (this.portrait) {
        c.translate(w, 0)
        c.rotate(Math.PI / 2)
        c.drawImage(image, 0, 0, h, w)
      } else {
        c.drawImage(image, 0, 0, w, h)
      }
      c.restore()
      return a
    },
  }
  scenery.replace(img)
  const bubble = soap(a, 178)
  const net = a.make(480, 480, mesh)
  const fx = new Effects(a)
  const ball = a.make(112, 112, pearl)
  const star = a.make(128, 128, badge)
  const ray = a.make(128, 384, (c) => {
    const g = c.createLinearGradient(0, 0, 0, 384)
    g.addColorStop(0, '#ffffdf9c')
    g.addColorStop(1, '#b9f9ff00')
    c.fillStyle = g
    c.fillRect(0, 0, 128, 384)
    c.globalCompositeOperation = 'destination-in'
    const soft = c.createLinearGradient(0, 0, 128, 0)
    soft.addColorStop(0, '#fff0')
    soft.addColorStop(0.48, 'white')
    soft.addColorStop(1, '#fff0')
    c.fillStyle = soft
    c.fillRect(0, 0, 128, 384)
  })
  const digits = Array.from('0123456789+', (digit) =>
    a.make(48, 64, (c) => {
      c.font = '900 52px Arial, sans-serif'
      c.textAlign = 'center'
      c.textBaseline = 'middle'
      c.lineWidth = 8
      c.lineJoin = 'round'
      c.strokeStyle = '#913815'
      c.strokeText(digit, 24, 35)
      c.fillStyle = '#fff396'
      c.fillText(digit, 24, 33)
    }),
  )
  function background(b: Batch) {
    const { w, h } = b
    b.tint()
    if (scenery.portrait) b.quad(reef, 0, h, 0, 0, w, 0, w, h)
    else b.sprite(reef, w / 2, h / 2, w, h)
  }
  return { bubble, net, fx, ball, star, ray, digits, background, scenery }
}

export function seaHud() {
  const hud = document.createElement('div')
  hud.className = 'ocean'
  hud.innerHTML = `
    <div class="catch-board">
      <svg class="shell" viewBox="0 0 72 72" aria-hidden="true">
        <defs>
          <linearGradient id="enamel" x2="0" y2="1"><stop stop-color="#fff8b1"/><stop offset=".5" stop-color="#ffac32"/><stop offset="1" stop-color="#ff8050"/></linearGradient>
          <radialGradient id="luster" cx=".35" cy=".24" r=".76"><stop stop-color="white"/><stop offset=".46" stop-color="#c3fdff"/><stop offset=".78" stop-color="#85a5f8"/><stop offset="1" stop-color="#ffc1e7"/></radialGradient>
        </defs>
        <path d="M8 35Q0 29 9 22Q8 11 19 12Q23 3 30 8Q36 1 42 8Q51 4 54 13Q65 11 64 23Q74 31 64 36L46 57L26 57Z" fill="url(#enamel)" stroke="#fff0a2" stroke-width="3"/>
        <path d="M20 15L35 47L30 9M42 10L38 47L54 15" stroke="#e8732c" stroke-width="3"/>
        <circle cx="36" cy="36" r="17" fill="url(#luster)" stroke="white"/>
        <ellipse cx="30" cy="28" rx="5" ry="3" fill="white" stroke="none"/>
        <path d="M8 40Q35 58 64 40Q57 66 36 63Q16 66 8 40" fill="url(#enamel)" stroke="#fff7b5" stroke-width="3"/>
      </svg>
      <div class="catch-stats">
        <div><b></b><strong></strong></div><div class="tide"><i></i></div>
      </div>
    </div>
    <div class="chain"></div>
    <div class="casting-tip">轻拍撒网 · 按住连发</div>
    <div class="prize" hidden>黄金渔网<small>范围加大 · 珍珠翻倍</small></div>`
  const find = (sel: string) => hud.querySelector<HTMLElement>(sel)!
  return {
    hud,
    title: find('b'),
    total: find('strong'),
    fill: find('i'),
    combo: find('.chain'),
    tip: find('.casting-tip'),
    prize: find('.prize'),
  }
}
