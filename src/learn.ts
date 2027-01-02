import { animalPlayer } from './animal-player'
import {
  categories,
  pageSize,
  pictures,
  realMovieFacts,
  type Category,
  type Picture,
} from './picture-book'
import { narrator } from './learn-audio'
import { allowTapDrift } from './learn-touch'
import { isChildVoice, referenceName, speakerLabel, type Voice } from './learn-clips'
import styles from './learn.css?inline'

const input = (id: string) => document.getElementById(id) as HTMLInputElement
const keys = Object.keys(categories) as Category[]
function positionSprite(tile: HTMLElement, i: number, rows: number) {
  tile.style.backgroundSize = `300% ${rows * 100}%`
  tile.style.backgroundPositionX = (i % 3) * 50 + '%'
  tile.style.setProperty('--whole', (i < 3 ? 0 : 100 / (rows - 1)) + '%')
}

const remember = (key: string, value: string) => {
  try {
    localStorage.setItem('learn.' + key, value)
  } catch {}
}
function saved(key: string) {
  try {
    return localStorage.getItem('learn.' + key)
  } catch {
    return null
  }
}

export function learnOptions(audio: HTMLInputElement) {
  const sheet = document.createElement('style')
  sheet.textContent = styles
  document.head.append(sheet)
  const options = {
    repeat: input('repeat'),
    facts: input('facts'),
    calls: input('calls'),
    movies: input('movies'),
    real: input('real'),
  }
  const cache = document.querySelector<HTMLButtonElement>('#save-style')!
  const info = document.getElementById('save-info')!
  const savedVoice = saved('voice')
  const canSpeak = Boolean(window.speechSynthesis && window.SpeechSynthesisUtterance)
  const speaker = document.querySelector<HTMLSelectElement>('#speaker')!
  const voice = narrator(
    savedVoice === 'soft' || (savedVoice === 'mandarin' && canSpeak) ? savedVoice : 'baby',
    () => speaker.value,
  )
  const choices = document.querySelectorAll<HTMLButtonElement>('[data-voice]')
  function lockChoices(saving: boolean) {
    choices.forEach((button) => {
      button.disabled = saving || (!canSpeak && button.dataset.voice === 'mandarin')
    })
  }
  lockChoices(false)
  const preview = document.querySelector<HTMLButtonElement>('#voice-preview')!
  const testSpeech = document.querySelector<HTMLButtonElement>('#test-system')!
  testSpeech.hidden = !canSpeak
  const previewLabel = preview.querySelector('span')!
  const voiceInfo = document.getElementById('voice-info')!
  let previewing = false
  const speakerKey = () => (voice.selected === 'mandarin' ? 'speaker' : 'speaker.' + voice.selected)
  function listSpeakers() {
    const list = voice.voices()
    const preferred = saved(speakerKey())
    const current =
      preferred === 'system'
        ? undefined
        : (list.find((v) => (v.voiceURI || v.name) === preferred) ?? list[0])
    if (!previewing) {
      if (!audio.checked) voiceInfo.textContent = '开启游戏音效后可以试听。'
      else if (voice.selected === 'baby') {
        const other = !canSpeak ? '旧版配音' : current ? speakerLabel(current) : '设备语音'
        const simulated = current && referenceName(current) !== '月' && !isChildVoice(current)
        voiceInfo.textContent = `「苹果」用离线样音，其余用${other}${simulated ? '模拟宝宝音' : ''}。`
      } else if (!canSpeak) voiceInfo.textContent = '浏览器不支持系统朗读，使用旧版配音。'
      else if (!current) voiceInfo.textContent = '由系统选择普通话语音。'
      else voiceInfo.textContent = `正在使用「${speakerLabel(current)}」。`
    }
    speaker.hidden = !canSpeak
    speaker.replaceChildren()
    if (speaker.hidden) return
    speaker.add(new Option(list[0] ? '自动 · ' + speakerLabel(list[0]) : '自动', ''))
    speaker.add(new Option('系统默认普通话', 'system', false, preferred === 'system'))
    for (const v of list) {
      const id = v.voiceURI || v.name
      const type = isChildVoice(v) ? '童声 · ' : ''
      speaker.add(
        new Option(
          type + speakerLabel(v) + (v.localService ? '' : '（联网）'),
          id,
          false,
          id === preferred,
        ),
      )
    }
  }
  speaker.onchange = () => {
    remember(speakerKey(), speaker.value)
    if (previewing) stopPreview()
    else listSpeakers()
  }
  window.speechSynthesis?.addEventListener?.('voiceschanged', listSpeakers)
  window.addEventListener('online', listSpeakers)
  window.addEventListener('offline', listSpeakers)
  function syncSound(): void {
    if (!audio.checked && previewing) return stopPreview()
    listSpeakers()
    preview.disabled = !audio.checked
    testSpeech.disabled = !audio.checked
    choices.forEach((button) =>
      button.setAttribute('aria-pressed', String(button.dataset.voice === voice.selected)),
    )
  }
  function stopPreview() {
    if (!previewing) return
    previewing = false
    voice.stop()
    previewLabel.textContent = '试听'
    testSpeech.textContent = '测试手机系统朗读'
    syncSound()
  }
  testSpeech.onclick = () => {
    stopPreview()
    previewing = true
    testSpeech.textContent = '正在测试…'
    voiceInfo.textContent = '正在用设备语音读「你好，宝宝」。'
    voice.read({ name: '你好，宝宝', fact: '' }, false, false, false, (state) => {
      if (state !== 'end' && state !== 'silent') return
      stopPreview()
      voiceInfo.textContent =
        state === 'silent'
          ? '系统朗读失败，请检查手机的中文语音，或用 Safari 打开。'
          : '没听到？请关闭手机静音，调高媒体音量，试试「系统默认普通话」。'
    })
  }
  preview.onclick = () => {
    if (previewing) return stopPreview()
    previewing = true
    previewLabel.textContent = '停止'
    voice.read(pictures.fruit[0], options.repeat.checked, false, false, (state) => {
      if (state === 'loading') voiceInfo.textContent = '正在加载配音…'
      if (state === 'name')
        voiceInfo.textContent =
          voice.selected === 'baby' ? '试听中 · 苹果离线样音' : '试听中 · 苹果'
      if (state === 'end' || state === 'silent') stopPreview()
      if (state === 'silent')
        voiceInfo.textContent =
          voice.selected === 'baby' ? '样音未加载，请联网重试。' : '请检查设备的普通话语音。'
    })
  }
  const status = () => {
    info.textContent = cache.hidden
      ? ''
      : voice.pack
        ? '离线保存所选画风、配音和动物音效。'
        : '保存图卡和动物音效，朗读用设备语音。'
    cache.textContent = options.real.checked ? '缓存全部实物图' : '缓存全部插画'
  }
  choices.forEach((button) => {
    button.onclick = () => {
      stopPreview()
      voice.select(button.dataset.voice as Voice)
      remember('voice', voice.selected)
      syncSound()
      status()
    }
  })
  syncSound()
  for (const option of Object.values(options)) {
    const value = saved(option.id)
    if (value !== null) option.checked = value === 'on'
    option.onchange = () => {
      remember(option.id, option.checked ? 'on' : 'off')
      if (option === options.real) status()
    }
  }
  cache.hidden = !('serviceWorker' in navigator) || !import.meta.env.PROD
  status()
  cache.onclick = async () => {
    cache.disabled = options.real.disabled = true
    lockChoices(true)
    info.textContent = '正在准备离线缓存…'
    const channel = new MessageChannel()
    void navigator.storage?.persist?.().catch(() => {})
    let timer: number
    function done(success: boolean) {
      clearTimeout(timer)
      channel.port1.close()
      cache.disabled = options.real.disabled = false
      lockChoices(false)
      info.textContent = success
        ? voice.pack
          ? '全部图卡和所选声音已缓存，可离线打开。'
          : '图卡和动物音效已缓存，可离线打开。'
        : '未能缓存全部图卡，请联网后重试。'
    }
    const reset = () => {
      clearTimeout(timer)
      timer = window.setTimeout(() => done(false), 60000)
    }
    reset()
    channel.port1.onmessage = ({ data }) => {
      if (data.preparing) {
        reset()
        info.textContent = '正在缓存公共资源和声音…'
        return
      }
      if (data.error || data.done === data.total) return done(!data.error)
      info.textContent = `已缓存 ${data.done} / ${data.total} 页`
      reset()
    }
    try {
      const registration = await navigator.serviceWorker.ready
      registration.active?.postMessage(
        {
          type: 'save-pictures',
          real: options.real.checked,
          voice: voice.pack,
          appleSample: voice.selected === 'baby',
        },
        [channel.port2],
      )
    } catch {
      done(false)
    }
  }
  return { ...options, voice, canSpeak, stopPreview, syncSound }
}

const icons = {
  fruit:
    '<path fill="#ed5346" d="M16 10C4 3 0 18 8 28c3 4 6 1 8 1s5 3 8-1c8-10 4-25-8-18Z"/><path fill="#479d45" d="M16 8C15 3 19 0 25 1c-1 6-5 8-9 7Z"/><path d="M9 14q-2 2-1 5" fill="none" stroke="#ffede4" stroke-width="2.6"/>',
  veg: '<path fill="#50ac4d" d="M20 12Q15 0 20 1q3 0 3 7Q28-1 31 2q2 3-7 8 8-1 7 3-2 4-11-1Z"/><path fill="#ff8730" d="M13 10C20 4 29 14 23 20c-4 4-20 13-21 11S8 14 13 10Z"/><path d="m12 13 4 4m-8 3 3 2" stroke="#ea5c20" stroke-width="2"/>',
  animal:
    '<g fill="#aa6740"><ellipse cx="5" cy="14" rx="3.6" ry="5" transform="rotate(-22 5 14)"/><ellipse cx="12" cy="7" rx="3.6" ry="5"/><ellipse cx="21" cy="7" rx="3.6" ry="5"/><ellipse cx="28" cy="14" rx="3.6" ry="5" transform="rotate(22 28 14)"/><path d="M16 14C11 14 3 24 7 28c3 4 6 0 9 0s7 4 10 0c4-5-5-14-10-14Z"/></g>',
}
function icon(category: Category) {
  return `<svg aria-hidden="true" viewBox="0 0 32 32" stroke="none">${icons[category]}</svg>`
}
const arrow =
  '<svg viewBox="0 0 30 30" aria-hidden="true"><path stroke-width="5" d="M19 5 9 15l10 10"/></svg>'
const activity: Record<string, string> = {
  bubbles: '水泡声',
  splash: '水花声',
  hooves: '蹄声',
  steps: '脚步声',
  wings: '振翅声',
  leaves: '沙沙声',
  hop: '跳跃声',
  nibble: '咀嚼声',
  peck: '啄木声',
}
type Options = ReturnType<typeof learnOptions>

export function pictureGame(options: Options, sound: () => boolean) {
  const root = document.createElement('div')
  root.style.setProperty('--garden', 'url(./art/learn/garden.webp)')
  root.className = 'picture-game'
  root.innerHTML = `
    <div class="book-bar">
      <div class="book-title"><span>宝宝</span><span>识物</span></div>
      <div class="book-tabs" role="group" aria-label="切换分类">
        ${keys.map((k) => `<button type="button">${icon(k)}${categories[k]}</button>`).join('')}
      </div>
      <button class="book-all" type="button" aria-label="打开图鉴">
        <svg viewBox="0 0 24 24"><path d="M12 6C9 3 5 3 2 4v15c4-1 7-1 10 1 3-2 6-2 10-1V4c-3-1-7-1-10 2v14"/></svg>图鉴
      </button>
    </div>
    <div class="book-play">
      <div class="book-grid"></div>
      <div class="book-nav">
        <button class="book-back" aria-label="上一页">${arrow}</button>
        <div class="book-center">
          <div class="book-dots" aria-hidden="true"></div>
          <div class="book-caption" role="status" hidden></div>
        </div>
        <button class="book-next" aria-label="下一页">${arrow}</button>
      </div>
    </div>
    <section class="movie-stage" aria-label="动物小短片" hidden>
      <div class="movie-paper">
        <button type="button" class="movie-screen" aria-label="暂停画面">
          <video muted playsinline loop preload="none" disablepictureinpicture></video>
          <canvas width="800" height="500" aria-hidden="true" hidden></canvas>
          <span class="movie-photo" aria-hidden="true" hidden></span>
          <span class="movie-message" hidden></span>
        </button>
        <div class="movie-text">
          <div class="movie-heading">
            <strong></strong>
            <button type="button" class="movie-return">${icon('animal')}回图卡</button>
          </div>
          <p class="movie-fact"></p>
          <div class="movie-note" role="status"></div>
          <div class="movie-buttons">
            <button type="button" aria-label="上一只动物" class="movie-prev">${arrow}</button>
            <button type="button" class="movie-repeat"><svg aria-hidden="true" viewBox="0 0 24 24"><path d="M4 10a8.5 8.5 0 1 1 2 8M4 4v6h6" /></svg>再看一遍</button>
            <button type="button" aria-label="下一只动物" class="movie-next">${arrow}</button>
          </div>
        </div>
      </div>
    </section>
    <dialog class="book-index" aria-label="图鉴">
      <div><strong></strong><button aria-label="关闭图鉴">×</button></div>
      <section></section>
    </dialog>`
  function el<T extends HTMLElement = HTMLElement>(selector: string) {
    return root.querySelector<T>(selector)!
  }
  const tabs = root.querySelectorAll<HTMLButtonElement>('.book-tabs button')
  const dots = el('.book-dots'),
    caption = el('.book-caption'),
    grid = el('.book-grid')
  const index = el<HTMLDialogElement>('.book-index')
  const play = el('.book-play')
  const stage = el('.movie-stage')
  const screen = el<HTMLButtonElement>('.movie-screen')
  const message = el('.movie-message')
  const movie = el<HTMLVideoElement>('video')
  const movieNote = el('.movie-note')
  const back = el<HTMLButtonElement>('.movie-return')
  let movieIndex = 0
  const player = animalPlayer(screen, movie, message)
  const cancelTap = allowTapDrift(root)
  const voice = options.voice
  let category: Category = 'fruit'
  const pages = { fruit: 0, veg: 0, animal: 0 }
  for (const k of keys) {
    const p = Number(saved(k))
    if (Number.isInteger(p) && p >= 0 && p < pictures[k].length / pageSize) pages[k] = p
  }
  const seen = new Set((saved('seen') ?? '').split(',').filter(Boolean))
  let real = options.real.checked
  let request = 0
  let selected: HTMLElement | undefined
  let resetPose = 0
  function pause() {
    cancelTap()
    voice.stop()
    if (!stage.hidden) {
      player.stop()
      stage.hidden = true
      play.hidden = false
    }
    clearTimeout(resetPose)
    selected?.classList.remove('talking', 'pose')
    if (index.open) index.close()
  }
  function note(message: string) {
    dots.hidden = !!message
    caption.hidden = !message
    caption.textContent = message
  }
  function openMovie(position: number) {
    pause()
    const animals = pictures.animal
    movieIndex = (position + animals.length) % animals.length
    const card = animals[movieIndex]
    const fact = real && realMovieFacts[card.movie!]
    const item = fact ? { ...card, fact } : card
    markSeen(item)
    play.hidden = true
    stage.hidden = false
    el('.movie-heading strong').textContent = item.name
    el('.movie-fact').textContent = options.facts.checked ? item.fact : ''
    movie.setAttribute('aria-label', item.fact)
    movieNote.textContent = sound() ? '' : '已静音 · 长按右上角小锁可开启声音'
    if (sound()) {
      voice.read(
        item,
        options.repeat.checked,
        options.facts.checked,
        options.calls.checked,
        (state) => {
          if (state === 'effect')
            movieNote.textContent = activity[item.sound!] ?? item.name + '的叫声'
          else if (state === 'silent') movieNote.textContent = '请在设置中测试手机系统朗读'
          else if (state === 'no-effect') movieNote.textContent = '音效没能播放，点「再看一遍」重试'
          else movieNote.textContent = state === 'loading' ? '正在加载声音…' : ''
        },
      )
    }
    if (real) {
      const page = Math.floor(movieIndex / pageSize)
      const photo = el('.movie-photo')
      photo.style.backgroundImage = `url("./art/learn/real-animal${page}.webp")`
      positionSprite(photo, movieIndex % pageSize, page === 0 ? 4 : 2)
    }
    player.start(item.movie!, real)
    back.focus({ preventScroll: true })
  }
  back.onclick = () => {
    const page = Math.floor(movieIndex / pageSize)
    if (page !== pages.animal) {
      pages.animal = page
      remember('animal', String(page))
      show(movieIndex % pageSize)
    } else {
      pause()
      selected?.classList.remove('chosen')
      selected = grid.children[movieIndex % pageSize] as HTMLButtonElement
      selected?.classList.add('chosen')
      note('')
    }
    selected?.focus({ preventScroll: true })
  }
  el('.movie-prev').onclick = () => openMovie(movieIndex - 1)
  el('.movie-next').onclick = () => openMovie(movieIndex + 1)
  el('.movie-repeat').onclick = () => openMovie(movieIndex)
  root.onkeydown = (event) => {
    if (!stage.hidden && event.key === 'Escape') back.click()
  }
  function markSeen(item: Picture) {
    if (seen.has(item.name)) return
    seen.add(item.name)
    remember('seen', [...seen].join(','))
  }
  function respond(button: HTMLButtonElement, item: Picture) {
    if (item.movie && options.movies.checked) return openMovie(pictures.animal.indexOf(item))
    pause()
    selected?.classList.remove('chosen')
    markSeen(item)
    selected = button
    button.classList.add('chosen')
    const tile = button.querySelector<HTMLElement>('.book-sprite')!
    function move() {
      button.classList.remove('twinkle')
      tile.classList.remove('moving')
      void tile.offsetWidth
      button.classList.add('twinkle')
      tile.classList.add('moving')
    }
    function pose() {
      if (pages.animal === 0) {
        button.classList.add('pose')
        resetPose = window.setTimeout(() => button.classList.remove('pose'), 1250)
      }
    }
    if (category === 'animal') pose()
    else {
      const cut = button.classList.toggle('cut')
      button.setAttribute('aria-pressed', String(cut))
    }
    move()
    note(options.facts.checked ? item.fact : item.name)
    if (!sound()) {
      note(item.name + ' · 已静音，长按右上角小锁开启游戏音效')
      return
    }
    button.classList.add('talking')
    voice.read(
      item,
      options.repeat.checked,
      options.facts.checked,
      options.calls.checked,
      (state) => {
        if (state === 'loading') note('正在加载声音…')
        if (state === 'name' || state === 'fact')
          note(options.facts.checked ? item.fact : item.name)
        if (state === 'effect') {
          pose()
          move()
        }
        if (state === 'end' || state === 'silent' || state === 'no-effect')
          button.classList.remove('talking')
        if (state === 'no-effect') note(item.name + ' · 音效没能播放，请再点一次')
        if (state === 'silent') {
          const hint = options.canSpeak ? '请检查设备普通话语音。' : '此浏览器仅能播放预制配音。'
          note((options.facts.checked ? item.fact : item.name) + ' ' + hint)
        }
      },
    )
  }

  function prepareVoice() {
    if (!sound() || !root.isConnected) return
    const start = pages[category] * pageSize
    voice.prepare(pictures[category].slice(start, start + pageSize), options.calls.checked)
  }

  function show(focus?: number) {
    pause()
    selected = undefined
    note('')
    const id = ++request
    const p = pages[category],
      list = pictures[category],
      total = list.length / pageSize
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(keys[i] === category)))
    dots.innerHTML =
      Array.from({ length: total }, (_, i) => `<i class="${p === i ? 'here' : ''}"></i>`).join('') +
      `<span>${p + 1} / ${total}</span>`
    grid.setAttribute('aria-label', `${categories[category]} 第${p + 1}页`)
    grid.classList.toggle('movie-cards', category === 'animal' && options.movies.checked)
    const rows = category === 'animal' && p !== 0 ? 2 : 4
    grid.style.removeProperty('--page')
    grid.replaceChildren()
    grid.classList.add('pending')
    const src = `./art/learn/${real ? 'real-' : ''}${category}${p}.webp`
    const img = new Image()
    img.fetchPriority = 'high'
    // Initial visits can load the picture before the service worker takes control.
    if (
      import.meta.env.PROD &&
      'serviceWorker' in navigator &&
      !navigator.serviceWorker.controller
    ) {
      void navigator.serviceWorker.ready.then((reg) =>
        reg.active?.postMessage({ type: 'seen-page', file: src.slice(2) }),
      )
    }
    img.onload = () => {
      if (request !== id) return
      grid.style.setProperty('--page', `url("${src}")`)
      grid.classList.remove('pending')
      prepareVoice()
    }
    img.onerror = () => {
      if (request !== id) return
      grid.classList.remove('pending')
      const retry = document.createElement('button')
      retry.className = 'book-retry'
      retry.textContent = '图卡未加载，点此重试'
      retry.onclick = () => show(focus)
      grid.replaceChildren(retry)
    }
    img.src = src
    list.slice(p * pageSize, (p + 1) * pageSize).forEach((item, i) => {
      const button = document.createElement('button')
      button.className = 'book-card'
      button.setAttribute('aria-label', item.name)
      if (category !== 'animal') button.setAttribute('aria-pressed', 'false')
      button.innerHTML = `<div class="book-art"><div class="book-sprite ${item.motion ?? 'pop'}"></div></div>
        <div class="book-label">${item.name}<svg aria-hidden="true"><use href="#${sound() ? 'vol' : 'mute'}"/></svg></div>`
      const tile = button.querySelector<HTMLElement>('.book-sprite')!
      positionSprite(tile, i, rows)
      tile.style.setProperty('--inside', (i < 3 ? 200 / 3 : 100) + '%')
      tile.style.animationDelay = -i * 0.73 + 's'
      tile.onanimationend = () => tile.classList.remove('moving')
      button.onclick = () => respond(button, item)
      grid.append(button)
      if (i === focus) {
        button.classList.add('chosen')
        selected = button
      }
    })
  }
  function turn(dir: number) {
    const n = pictures[category].length / pageSize
    pages[category] = (pages[category] + dir + n) % n
    remember(category, String(pages[category]))
    show()
  }
  tabs.forEach(
    (tab, i) =>
      (tab.onclick = () => {
        category = keys[i]
        show()
      }),
  )
  el('.book-back').onclick = () => turn(-1)
  el('.book-next').onclick = () => turn(1)
  el('.book-all').onclick = () => {
    pause()
    const list = pictures[category]
    const count = list.filter((item) => seen.has(item.name)).length
    el('.book-index strong').textContent =
      categories[category] + '图鉴 · 已看 ' + count + ' / ' + list.length
    const section = el('.book-index section')
    section.replaceChildren()
    list.forEach((item, i) => {
      const b = document.createElement('button')
      b.textContent = item.name
      if (seen.has(item.name)) b.classList.add('seen')
      b.classList.toggle('current', Math.floor(i / pageSize) === pages[category])
      b.onclick = () => {
        pages[category] = Math.floor(i / pageSize)
        remember(category, String(pages[category]))
        show(i % pageSize)
        const card = grid.children[i % pageSize] as HTMLButtonElement
        card.focus({ preventScroll: true })
      }
      section.append(b)
    })
    index.showModal()
    section.querySelector('.current')?.scrollIntoView({ block: 'center' })
  }
  el('.book-index button').onclick = () => index.close()
  show()
  return {
    root,
    pause,
    refresh() {
      grid.classList.toggle('movie-cards', category === 'animal' && options.movies.checked)
      if (real !== options.real.checked) {
        real = options.real.checked
        show()
      } else prepareVoice()
      grid
        .querySelectorAll('use')
        .forEach((u) => u.setAttribute('href', sound() ? '#vol' : '#mute'))
    },
  }
}
