import { Atlas, Batch, createRenderer } from './renderer'
import { type Game, type Touch, type PlaySound } from './common'
import { pixelRatio } from './math'
import { draw } from './draw'
import { bubbles } from './bubbles'
import { pond } from './pond'
import { fishing } from './fishing'
import { seaSound, type SeaSound } from './sea-audio'
import { loadArt, meter } from './load'
import { chime } from './music'
import { pictureGame, learnOptions } from './learn'
import { watchUpdates } from './updates'
import style from './style.css?inline'

// One external request for both script and styles. The inline boot screen stays
// available during a slow connection or when the module can't be downloaded.
const sheet = document.createElement('style')
sheet.textContent = style
document.head.append(sheet)
const games = [
  { id: 'draw', name: '手指涂鸦', desc: '划一划，画出彩虹', bg: '', make: draw },
  { id: 'pond', name: '锦鲤池', desc: '拍一拍，小鱼游来', bg: 'water', make: pond },
  { id: 'bubble', name: '戳泡泡', desc: '戳一戳，弹出音符', bg: 'reef', make: bubbles },
  {
    id: 'fishing',
    name: '3D 扑鱼大作战',
    desc: '撒张网，收集珍珠',
    bg: 'lagoon',
    portrait: 'lagoon-tall',
    make: (atlas: Atlas, _play: PlaySound, img: HTMLImageElement) => fishing(atlas, img, playSea),
  },
  { id: 'learn', name: '宝宝识物', desc: '点一点，听听看', bg: '', make: null },
]
const el = (id: string) => document.getElementById(id)!
const panel = el('panel') as HTMLDialogElement
const audio = el('audio') as HTMLInputElement,
  softLight = el('soft-light') as HTMLInputElement,
  full = el('full') as HTMLInputElement
const stage = el('stage'),
  surface = el('surface'),
  gate = el('gate'),
  loading = el('loading'),
  loader = meter(loading)
const backgrounds = new Map<string, HTMLImageElement>()
const testGL =
  import.meta.env.DEV && new URLSearchParams(location.search).get('renderer') === 'webgl2'
let attempt: AbortController | undefined
const batch = new Batch(),
  points = new Map<number, Touch>()
let screen: Awaited<ReturnType<typeof createRenderer>> | undefined
let book: ReturnType<typeof pictureGame> | undefined
let game: Game | undefined, current: (typeof games)[number] | undefined
let ctx: AudioContext | undefined,
  output: GainNode | undefined,
  nextTone = 0,
  last = 0,
  frameId = 0
let hold = 0,
  hintTimer = 0,
  locking = -1
let quality = 1,
  windowStart = 0,
  count = 0,
  nextFrame = 0
softLight.checked = document.documentElement.classList.contains('soft-light')
audio.checked = full.checked = true
try {
  audio.checked = localStorage.sound !== 'off'
  full.checked = localStorage.full !== 'off'
} catch {}
const options = learnOptions(audio)
function sync() {
  document.documentElement.classList.toggle('soft-light', softLight.checked)
  el('sound')
    .querySelector('use')!
    .setAttribute('href', audio.checked ? '#vol' : '#mute')
  el('sound').setAttribute('aria-label', audio.checked ? '关闭声音' : '开启声音')
  try {
    localStorage.softLight = softLight.checked ? 'on' : 'off'
    localStorage.sound = audio.checked ? 'on' : 'off'
    localStorage.full = full.checked ? 'on' : 'off'
  } catch {}
}
sync()
function enable() {
  if (!audio.checked || !window.AudioContext) return
  try {
    ctx ??= new AudioContext({ latencyHint: 'interactive' })
    if (ctx.state !== 'running') void ctx.resume().catch(() => {})
  } catch {
    // Browsers that restrict audio can still run all visual interactions.
  }
}
function silence() {
  if (!ctx || !output) return
  const fading = output
  output = undefined
  fading.gain.setTargetAtTime(0, ctx.currentTime, 0.006)
  window.setTimeout(() => fading.disconnect(), 45)
  nextTone = 0
}
function audioBus() {
  if (!ctx || !audio.checked) return
  if (!output) {
    output = ctx.createGain()
    output.connect(ctx.destination)
  }
  return output
}
function playSea(effect: SeaSound, pan: number, amount = 0) {
  const bus = audioBus()
  if (ctx && bus) seaSound(ctx, bus, effect, pan, amount)
}
const play: PlaySound = (freq, type = 'drop', delay = 0, beat = 0) => {
  const output = audioBus()
  if (!ctx || !output) return
  if (type === 'note') {
    chime(ctx, output, freq, ctx.currentTime + delay, beat)
    return
  }
  if (ctx.currentTime < nextTone) return
  const now = ctx.currentTime,
    o = ctx.createOscillator(),
    g = ctx.createGain()
  nextTone = now + (type === 'paint' ? 0.115 : 0.055)
  const end = 0.28
  o.frequency.value = freq
  o.frequency.exponentialRampToValueAtTime(
    freq * (type === 'paint' ? 1.06 : 1.65),
    now + end * 0.52,
  )
  g.gain.setValueAtTime(0, now)
  g.gain.linearRampToValueAtTime(0.065, now + 0.008)
  g.gain.exponentialRampToValueAtTime(0.0001, now + end)
  o.connect(g).connect(output)
  o.start()
  o.stop(now + end)
}
for (let i = 0; i < 133; i++) {
  const s = document.createElement('i'),
    d = i % 7 ? Math.random() * 3 + 1 : Math.random() * 15 + 8
  if (i % 7 === 0) s.className = 'spark'
  s.style.cssText = `top:${Math.random() * 100}%;left:${Math.random() * 100}%;width:${d}px;height:${d}px;opacity:${0.22 + 0.68 * Math.random()}`
  el('stars').append(s)
}
// Deep links need the picture first. Covers can wait until the lobby is visible.
const deferredCovers: (() => Promise<void>)[] = []
for (const entry of games) {
  const card = document.createElement('article')
  card.className = 'card'
  card.innerHTML = `
    <div class="cover">
      <div class="cover-load">
        <div class="readout"><span class="status" role="status"></span><span class="percent"></span></div>
        <progress max="100" aria-label="${entry.name}封面加载进度"></progress>
        <button class="retry" aria-label="重试加载${entry.name}封面" hidden>重试</button>
      </div>
    </div>
    <section><div><b>${entry.name}</b><small>${entry.desc}</small></div>
      <button class="launch" aria-label="${entry.name}"><svg><use href="#play"/></svg></button>
    </section>`
  const cover = card.querySelector<HTMLElement>('.cover')!
  const bar = meter(cover)
  async function loadCover(retry = false) {
    try {
      const img = await loadArt(entry.id, (v) => bar.show('加载中', v), undefined, retry)
      img.alt = ''
      cover.replaceChildren(img)
    } catch {
      bar.fail('封面加载失败')
    }
  }
  bar.retry.onclick = () => void loadCover(true)
  card.querySelector<HTMLButtonElement>('.launch')!.onclick = () => {
    enable()
    toggleFull(full.checked)
    void start(entry)
  }
  el('games').append(card)
  if (location.hash === '#learn') deferredCovers.push(loadCover)
  else void loadCover()
}
el('fullRow').hidden = !document.fullscreenEnabled
function toggleFull(on: boolean) {
  if (!document.fullscreenEnabled) return
  if (on && !document.fullscreenElement)
    void document.documentElement.requestFullscreen().catch(() => {})
  if (!on && document.fullscreenElement) void document.exitFullscreen().catch(() => {})
}
function resolution() {
  if (!screen) return
  const { w, h } = batch
  const ratio = pixelRatio(w, h, devicePixelRatio, quality)
  screen.canvas.width = Math.round(w * ratio)
  screen.canvas.height = Math.round(h * ratio)
}
let rotating: AbortController | undefined
async function rotateScene(portrait: boolean) {
  rotating?.abort()
  const scenery = game?.scenery
  if (!scenery || !current?.portrait || scenery.portrait === portrait) return
  const request = (rotating = new AbortController())
  const name = portrait ? current.portrait : current.bg
  try {
    const img = backgrounds.get(name) ?? (await loadArt(name, () => {}, request.signal))
    if (request.signal.aborted || scenery !== game?.scenery) return
    backgrounds.set(name, img)
    screen?.renderer.upload(scenery.replace(img))
  } catch {
    // The first plate still fills the viewport when offline.
  }
}
function resize() {
  if (!screen || !game) return
  const w = stage.clientWidth,
    h = stage.clientHeight
  if (!w || !h) return
  batch.w = w
  batch.h = h
  game.resize(w, h)
  void rotateScene(h > w)
  resolution()
  resume()
}
function tick(now: number) {
  frameId = 0
  if (!screen || !game || panel.open || document.hidden) return
  if (now < nextFrame - 1) {
    frameId = requestAnimationFrame(tick)
    return
  }
  nextFrame = Math.max(now - 10, nextFrame) + 1000 / 60
  if (!windowStart) windowStart = now
  count++
  // Reduce resolution if the frame rate stays low. Keep logical hit areas unchanged.
  if (now - windowStart > 2500) {
    if ((count * 1000) / (now - windowStart) < 49 && quality > 0.7) {
      quality = Math.max(0.7, quality - 0.15)
      resolution()
    }
    count = 0
    windowStart = now
  }
  batch.used = 0
  game.frame(batch, last ? Math.min(0.05, (now - last) / 1000) : 0)
  last = now
  screen.renderer.render(batch)
  if (!game.idle?.()) frameId = requestAnimationFrame(tick)
}
function resume() {
  cancelAnimationFrame(frameId)
  last = windowStart = count = nextFrame = 0
  frameId = requestAnimationFrame(tick)
}
async function start(entry: (typeof games)[number], compat = testGL, retry = false) {
  rotating?.abort()
  attempt?.abort()
  const controller = new AbortController()
  attempt = controller
  const { signal } = controller
  cancelAnimationFrame(frameId)
  releaseAll()
  book?.root.remove()
  book = undefined
  game?.hud?.remove()
  game = undefined
  current = entry
  document.body.className = 'playing'
  el('lobby').hidden = true
  stage.hidden = false
  el('loading-title').textContent = entry.name
  el('load-home').hidden = true
  loading.hidden = false
  let preparing = false
  let timer: number | undefined

  function fail() {
    if (signal.aborted) return
    controller.abort()
    game?.hud?.remove()
    game = undefined
    if (preparing) {
      screen?.renderer.dispose()
      screen = undefined
    }
    loader.fail(preparing ? '画面启动失败，请重试' : '场景加载失败，请检查网络')
    el('load-home').hidden = false
    loader.retry.onclick = () => void start(entry, compat || preparing, true)
  }
  try {
    // Picture buttons use the DOM so the book also works without a GPU.
    if (!entry.make) {
      book = pictureGame(options, () => audio.checked)
      surface.append(book.root)
      loading.hidden = true
      return
    }
    const bg = entry.portrait && stage.clientHeight > stage.clientWidth ? entry.portrait : entry.bg
    let img = backgrounds.get(bg)
    if (bg && !img) {
      img = await loadArt(
        bg,
        (fraction) => {
          if (signal.aborted) return
          // The last 20% covers decoding, GPU setup and the first frame.
          loader.show('正在加载场景', fraction === null ? null : fraction * 0.8)
        },
        signal,
        retry,
      )
      if (signal.aborted) return
      backgrounds.set(bg, img)
    }
    preparing = true
    loader.show('正在准备画面', entry.bg ? 0.85 : null)
    timer = window.setTimeout(fail, 20000)
    if (!screen) {
      const display = await createRenderer(() => {
        if (screen !== display) return
        screen = undefined
        if (current?.make) void start(current, true)
      }, compat)
      if (signal.aborted) {
        display.renderer.dispose()
        return
      }
      screen = display
      surface.replaceChildren(display.canvas)
    }
    loader.show('正在绘制画面', 0.95)
    const atlas = new Atlas()
    game = entry.make(atlas, play, img ?? new Image())
    if (game.hud) surface.append(game.hud)
    quality = 1
    screen.renderer.upload(atlas)
    resize()
    batch.used = 0
    game.frame(batch, 0)
    screen.renderer.render(batch)
    clearTimeout(timer)
    loader.show('准备好了', 1)
    await new Promise(requestAnimationFrame)
    if (!signal.aborted) loading.hidden = true
  } catch (err) {
    if (!signal.aborted) {
      console.error(err)
      fail()
    }
  } finally {
    clearTimeout(timer)
    if (attempt === controller) attempt = undefined
  }
}
function cancelHold() {
  clearTimeout(hold)
  locking = -1
  gate.classList.remove('holding')
}
function releaseAll() {
  for (const id of points.keys()) game?.release(id)
  points.clear()
  options.stopPreview()
  book?.pause()
  game?.pause?.()
  silence()
  cancelHold()
}
function settings() {
  releaseAll()
  el('hint').hidden = true
  el('learn-options').hidden = !book
  if (book) options.syncSound()
  el('panelTitle').textContent = book ? '宝宝识物设置' : '家长设置'
  el('engine').textContent =
    current?.make && screen ? `${current.name} · ${screen.renderer.name}` : ''
  el('homeBtn').hidden = !current
  el('continue').textContent = current ? '继续游戏' : '完成'
  panel.showModal()
}
el('settings').onclick = settings
panel.onclose = () => {
  options.stopPreview()
  book?.refresh()
  if (current) resume()
}
function goHome() {
  rotating?.abort()
  attempt?.abort()
  attempt = undefined
  releaseAll()
  if (panel.open) panel.close()
  if (book && location.hash === '#learn')
    history.replaceState(null, '', location.pathname + location.search)
  current = undefined
  book?.root.remove()
  book = undefined
  game?.hud?.remove()
  game = undefined
  cancelAnimationFrame(frameId)
  loading.hidden = true
  stage.hidden = true
  el('lobby').hidden = false
  document.body.className = ''
  if (deferredCovers.length && import.meta.env.PROD)
    navigator.serviceWorker?.controller?.postMessage({ type: 'prepare-games' })
  for (const cover of deferredCovers.splice(0)) void cover()
  toggleFull(false)
}
el('homeBtn').onclick = el('load-home').onclick = goHome
function toggleSound() {
  sync()
  options.syncSound()
  if (!audio.checked) silence()
  enable()
  play(440)
}
el('sound').onclick = () => {
  audio.checked = !audio.checked
  toggleSound()
}
audio.onchange = toggleSound
softLight.onchange = sync
full.onchange = () => {
  sync()
  if (current) toggleFull(full.checked)
}
gate.onpointerdown = (e) => {
  if (locking !== -1 || points.size) return
  gate.setPointerCapture(e.pointerId)
  locking = e.pointerId
  gate.classList.add('holding')
  el('hint').hidden = false
  clearTimeout(hintTimer)
  hintTimer = window.setTimeout(() => (el('hint').hidden = true), 2250)
  hold = window.setTimeout(settings, 2000)
}
gate.onpointermove = (e) => {
  const r = gate.getBoundingClientRect()
  if (
    e.pointerId === locking &&
    Math.hypot(e.clientX - r.left - r.width / 2, e.clientY - r.top - r.height / 2) > 36
  )
    cancelHold()
}
gate.onpointerup =
  gate.onpointercancel =
  gate.onlostpointercapture =
    (e) => {
      if (e.pointerId === locking) cancelHold()
    }
gate.onclick = (e) => {
  if (!e.detail) settings()
}
surface.onpointerdown = (e) => {
  if (book) cancelHold()
  if (!game || e.button !== 0 || points.size >= 10) return
  if (ctx?.state !== 'running') enable()
  cancelHold()
  surface.setPointerCapture(e.pointerId)
  const p = { id: e.pointerId, x: e.clientX, y: e.clientY }
  points.set(p.id, p)
  game.touch(p)
  if (!frameId) resume()
}
surface.onpointermove = (e) => {
  const prev = points.get(e.pointerId)
  if (!prev || !game) return
  const p = { id: e.pointerId, x: e.clientX, y: e.clientY }
  game.touch(p, prev)
  points.set(p.id, p)
  if (!frameId) resume()
}
surface.onpointerup =
  surface.onpointercancel =
  surface.onlostpointercapture =
    (e) => {
      if (points.delete(e.pointerId)) game?.release(e.pointerId)
    }
stage.oncontextmenu = (e) => e.preventDefault()
stage.addEventListener(
  'wheel',
  (e) => {
    if (!book) e.preventDefault()
  },
  { passive: false },
)
window.addEventListener('resize', resize)
window.addEventListener('blur', releaseAll)
document.addEventListener('visibilitychange', () => {
  releaseAll()
  if (!document.hidden) resume()
})

clearTimeout((window as Window & { bootTimer?: number }).bootTimer)
el('boot').remove()
el('lobby').hidden = false

function openFromLink() {
  if (!current && location.hash === '#learn') void start(games.find((g) => g.id === 'learn')!)
}
openFromLink()
window.addEventListener('hashchange', openFromLink)
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  watchUpdates(document.querySelector<HTMLButtonElement>('#update-game')!)
}
