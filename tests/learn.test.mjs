import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { createHash, webcrypto } from 'node:crypto'
import { pictures, pageSize, realMovieFacts } from '../src/picture-book.ts'
import { names as scenes } from '../src/animal-scenes.js'
import {
  appleSample,
  clips,
  initialVoice,
  recording,
  recordingPack,
  mandarinVoices,
  delivery,
  referenceName,
  speakerLabel,
} from '../src/learn-clips.ts'

test('each picture has a fact, matching art in both styles and an effect for each animal', () => {
  const names = new Set()
  for (const [type, cards] of Object.entries(pictures)) {
    assert.equal(cards.length % pageSize, 0)
    for (const card of cards) {
      assert.ok(card.name && !names.has(card.name), card.name)
      assert.ok(card.fact.length > 8, card.name)
      names.add(card.name)
      if (type === 'animal') {
        assert.ok(card.motion && card.sound, card.name)
        assert.ok(
          readFileSync('public/art/learn/audio/effects/' + card.sound + '.mp3').length > 1000,
        )
      }
    }
    for (let page = 0; page < cards.length / pageSize; page++) {
      for (const prefix of ['', 'real-']) {
        const file = 'public/art/learn/' + prefix + type + page + '.webp'
        const data = readFileSync(file)
        assert.equal(data.toString('ascii', 12, 16), 'VP8X', file)
        assert.equal(data.readUIntLE(24, 3) + 1, 768, file)
        assert.equal(data.readUIntLE(27, 3) + 1, type === 'animal' && page > 0 ? 512 : 1024, file)
      }
    }
  }
  assert.equal(names.size, 186)
  assert.equal(Object.keys(clips).length, 17)
  for (const [name, clip] of Object.entries(clips)) {
    assert.ok(names.has(name))
    assert.equal(recording('mandarin', name), undefined)
    for (const voice of ['soft', 'baby']) {
      for (const part of [0, 1, 2, 'fact']) {
        const url = recording(voice, name, part)
        if (part === 'fact' && !clip.fact) assert.equal(url, undefined)
        else {
          assert.ok(url.startsWith('art/learn/audio/' + voice + '/'))
          assert.ok(readFileSync('public/' + url).length > 1000, url)
        }
      }
      if (clip.variants)
        assert.equal(new Set([0, 1, 2].map((i) => recording(voice, name, i))).size, 3)
    }
  }
})

test('Mandarin prefers natural mainland voices and works offline without a network voice', () => {
  const cn = (name, localService = true, lang = 'zh-CN') => ({ name, localService, lang })
  const voices = [
    cn('Mei-Jia', true, 'zh-TW'),
    cn('Huihui'),
    cn('Ting-Ting', true, 'zh_Hans_CN'),
    cn('Xiaoxiao Natural', false),
    cn('Natural', true, 'zh-HK'),
  ]
  assert.deepEqual(
    mandarinVoices(voices, true).map((v) => v.name),
    ['Xiaoxiao Natural', 'Ting-Ting', 'Huihui'],
  )
  assert.deepEqual(
    mandarinVoices(voices, false).map((v) => v.name),
    ['Ting-Ting', 'Huihui'],
  )
})

test('footage-specific facts match real animals and never conflict with recorded descriptions', () => {
  for (const [id, fact] of Object.entries(realMovieFacts)) {
    const card = pictures.animal.find((animal) => animal.movie === id)
    assert.ok(card && fact.length > 8, id)
    assert.notEqual(fact, card.fact)
    assert.ok(!clips[card.name]?.fact, card.name)
  }
})

test('each animal has separate silent fast-start videos for both styles and a source credit', () => {
  const ids = new Set()
  const hashes = new Set()
  const credits = readFileSync('public/animal-video-credits.html', 'utf8')
  for (const { movie, name } of pictures.animal) {
    assert.match(movie, /^[a-z]+$/)
    for (const folder of ['', 'real/']) {
      const path = 'art/learn/movies/' + folder + movie + '.mp4'
      const data = readFileSync('public/' + path)
      assert.equal(data.toString('ascii', 4, 8), 'ftyp', path)
      assert.ok(data.indexOf('moov') > 0 && data.indexOf('moov') < data.indexOf('mdat'), path)
      const header = data.subarray(0, data.indexOf('mdat'))
      assert.ok(header.includes('avc1'), path)
      assert.ok(!header.includes('soun'), path)
      if (folder) assert.ok(credits.includes(`href="./${path}">${name}</a>`), name)
      hashes.add(createHash('sha256').update(data).digest('hex'))
    }
    ids.add(movie)
  }
  assert.equal(ids.size, pictures.animal.length)
  assert.deepEqual([...ids], scenes)
  assert.equal(hashes.size, 2 * pictures.animal.length)
  for (const card of [...pictures.fruit, ...pictures.veg]) assert.equal(card.movie, undefined)
})

test('default to standard Mandarin while preserving saved voices and the no-speech fallback', () => {
  assert.equal(initialVoice(null, true), 'mandarin')
  assert.equal(initialVoice('unknown', true), 'mandarin')
  for (const voice of ['mandarin', 'soft', 'baby']) assert.equal(initialVoice(voice, true), voice)
  assert.equal(initialVoice(null, false), 'baby')
  assert.equal(initialVoice('mandarin', false), 'baby')
  assert.equal(initialVoice('soft', false), 'soft')
})

test('only the baby voice on the apple card uses the offline audition', () => {
  for (const voice of ['mandarin', 'soft', 'baby']) {
    for (const { name } of Object.values(pictures).flat()) {
      for (const repeat of [false, true]) {
        const url = appleSample(voice, name, repeat)
        if (voice !== 'baby' || name !== '苹果') assert.equal(url, undefined)
        else {
          assert.equal(url, `art/learn/audio/apple/pingguo-${repeat ? 3 : 1}.mp3`)
          assert.ok(readFileSync('public/' + url).length > 1000)
        }
      }
    }
  }
})

test('all modes use native Mandarin instead of the old recordings when speech is available', () => {
  for (const voice of ['mandarin', 'soft', 'baby'])
    assert.equal(recordingPack(voice, true), undefined)
  assert.equal(recordingPack('soft', false), 'soft')
  assert.equal(recordingPack('baby', false), 'baby')
  const child = { name: 'Microsoft Xiaoyou Online (Natural)', lang: 'zh-CN', localService: false }
  const narrator = { name: 'Tingting (Enhanced)', lang: 'zh-Hans-CN', localService: true }
  const list = [narrator, { ...child, lang: 'en-US' }, { ...child, lang: 'zh-HK' }, child]
  assert.deepEqual(mandarinVoices(list, true, 'baby'), [child, narrator])
  assert.deepEqual(mandarinVoices(list, true, 'soft'), [narrator, child])
  assert.deepEqual(mandarinVoices(list, false, 'baby'), [narrator])
  assert.equal(delivery('baby', child).pitch, 1)
  assert.ok(delivery('baby', narrator).pitch > 1)
  assert.equal(delivery('soft', narrator).pitch, 1)
})

test('recognize the two iPhone Mandarin references by display name or voice URI', () => {
  const cn = (name, voiceURI = '') => ({ name, voiceURI, localService: true, lang: 'zh-CN' })
  const yue = cn('月（高音质）')
  const lili = cn('莉莉（高音质）')
  const lilian = cn('Li-Lian', 'com.apple.voice.premium.zh-CN.Lilian')
  const all = [
    cn('Tingting'),
    cn('月'),
    cn('黎潋（优化音质）'),
    lili,
    cn('Xiaoyou Natural'),
    lilian,
    yue,
  ]
  assert.equal(referenceName(cn('Yuè (Premium)')), '月')
  assert.equal(referenceName(cn('中文', 'com.apple.voice.premium.zh-CN.Yue')), '月')
  assert.equal(referenceName(cn('黎潋（高音质）')), '黎潋')
  assert.equal(referenceName(cn('Li Lian')), '黎潋')
  assert.equal(referenceName(cn('Xiaoyue')), undefined)
  assert.equal(referenceName(lili), undefined)
  assert.equal(speakerLabel(lilian), '黎潋（高音质）')
  assert.equal(mandarinVoices(all, false, 'baby')[0], yue)
  assert.equal(mandarinVoices(all, true, 'soft')[0], lilian)
  assert.deepEqual(delivery('baby', yue), { pitch: 1, rate: 1 })
  assert.deepEqual(delivery('soft', lilian), { pitch: 1, rate: 1 })
  assert.deepEqual(mandarinVoices([{ ...yue, lang: 'yue-HK' }], true, 'baby'), [])
})

test('offline shell serves deep links in a subdirectory and saves only the selected style', async () => {
  const scope = 'https://example.test/games/'
  const handlers = {}
  const data = new Map()
  const cache = {
    match: (key) => data.get(key),
    put: (key, response) => data.set(key, response),
  }
  const calls = []
  const fruit = 'art/learn/fruit0.webp'
  const real = 'art/learn/real-fruit0.webp'
  const movie = 'art/learn/movies/cat.mp4'
  const live = 'art/learn/movies/real/cat.mp4'
  const soft = 'art/learn/audio/soft/apple.mp3',
    baby = 'art/learn/audio/baby/apple.mp3',
    effect = 'art/learn/audio/effects/cat.mp3'
  const manifest = [
    'index.html',
    'art/learn/garden.webp',
    'art/reef.webp',
    movie,
    live,
    soft,
    baby,
    effect,
    appleSample('baby', '苹果', true),
    appleSample('baby', '苹果', false),
    fruit,
    real,
  ]
  let activated = false
  let stale = true
  const digest = (file) =>
    createHash('sha256')
      .update(scope + file)
      .digest('hex')
      .slice(0, 20)
  runInNewContext(readFileSync('src/offline-worker.js', 'utf8'), {
    Response,
    crypto: webcrypto,
    release: 'v2',
    self: {
      location: { href: scope + 'sw.js?v=v2' },
      skipWaiting() {
        activated = true
      },
      registration: { scope },
      addEventListener(event, handler) {
        handlers[event] = handler
      },
    },
    revisions: Object.fromEntries(manifest.map((file) => [file, digest(file)])),
    caches: { open: async () => cache },
    URL,
    fetch: async (url) => {
      if (url.pathname.endsWith('index.html')) {
        assert.equal(url.searchParams.get('v'), digest('index.html'))
        if (stale) return new Response('obsolete page')
        url.search = ''
      }
      calls.push(url.href)
      return new Response(url.href)
    },
  })
  let task
  const waitUntil = (promise) => {
    task = promise
  }
  handlers.install({ waitUntil })
  await assert.rejects(task, /Inconsistent release/)
  assert.equal(activated, false)
  stale = false
  handlers.install({ waitUntil })
  await task
  assert.equal(activated, true)
  assert.deepEqual(
    calls,
    manifest.slice(0, 1).map((s) => scope + s),
  )
  handlers.message({ data: { type: 'prepare-games', bookOnly: true }, waitUntil })
  await task
  assert.deepEqual(
    calls,
    manifest.slice(0, 2).map((s) => scope + s),
  )
  handlers.message({ data: { type: 'prepare-games' }, waitUntil })
  await task
  assert.deepEqual(
    calls,
    manifest.slice(0, 3).map((s) => scope + s),
  )
  const messages = []
  handlers.message({
    data: { type: 'save-pictures', real: true, voice: 'baby' },
    ports: [{ postMessage: (m) => messages.push(m) }],
    waitUntil,
  })
  await task
  assert.equal(messages.at(-1).done, 1)
  assert.equal(calls.at(-1), scope + real)
  const load = async (path) => {
    handlers.fetch({ request: new Request(scope + path), respondWith: waitUntil })
    return (await task).text()
  }
  for (const path of ['', '#learn', '?v=1#learn', 'index.html'])
    assert.equal(await load(path), scope + 'index.html')
  assert.equal(await load(real), scope + real)
  assert.equal(calls.length, 6)
  assert.ok(!calls.includes(scope + soft))
  assert.ok(calls.includes(scope + effect))
  for (const [range, status, content] of [
    ['bytes=0-1', 206, 'ht'],
    ['bytes=8-', 206, (scope + baby).slice(8)],
    ['bytes=1024-', 416, ''],
  ]) {
    handlers.fetch({
      request: new Request(scope + baby, { headers: { range } }),
      respondWith: waitUntil,
    })
    const response = await task
    assert.equal(response.status, status)
    assert.equal(await response.text(), content)
  }
  assert.equal(calls.length, 6)
  await load(fruit)
  await load(fruit)
  assert.equal(calls.length, 7)
  for (const voice of ['mandarin', 'soft']) {
    handlers.message({
      data: { type: 'save-pictures', real: false, voice },
      ports: [{ postMessage: () => {} }],
      waitUntil,
    })
    await task
    assert.equal(calls.includes(scope + soft), voice === 'soft')
  }
  assert.equal(calls.length, 8)
  handlers.message({
    data: { type: 'save-pictures', real: false, appleSample: true },
    ports: [{ postMessage: () => {} }],
    waitUntil,
  })
  await task
  assert.deepEqual(
    calls.slice(8).sort(),
    [1, 3].map((count) => scope + 'art/learn/audio/apple/pingguo-' + count + '.mp3'),
  )
  for (const path of [movie, live]) {
    assert.ok(!calls.includes(scope + path))
    for (const [range, chunk] of [
      ['bytes=0-1', 'ht'],
      ['bytes=2-', (scope + path).slice(2)],
    ]) {
      handlers.fetch({
        request: new Request(scope + path, { headers: { range } }),
        respondWith: waitUntil,
      })
      const response = await task
      assert.equal(response.status, 206)
      assert.equal(response.headers.get('content-type'), 'video/mp4')
      assert.equal(await response.text(), chunk)
    }
    assert.equal(calls.filter((url) => url === scope + path).length, 1)
  }
})
