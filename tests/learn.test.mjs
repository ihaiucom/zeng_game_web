import { test } from 'node:test'
import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { runInNewContext } from 'node:vm'
import { pictures, pageSize } from '../src/picture-book.ts'
import { clips } from '../src/learn-clips.ts'

test('each picture has a fact, matching art in both styles and an effect for each animal', () => {
  const names = new Set()
  for (const [type, cards] of Object.entries(pictures)) {
    assert.equal(cards.length % pageSize, 0)
    for (const card of cards) {
      assert.ok(card.name && !names.has(card.name), card.name)
      assert.ok(card.fact.length > 8, card.name)
      names.add(card.name)
      if (type === 'animal') {
        assert.ok(card.motion && clips[card.sound], card.name)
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
  assert.ok(clips['苹果'])
  let last = 0
  for (const [start, duration] of Object.values(clips)) {
    assert.ok(start >= last && duration > 0)
    last = start + duration
  }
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
  const manifest = ['index.html', 'art/learn/sounds.mp3', fruit, real]
  runInNewContext(readFileSync('src/offline-worker.js', 'utf8'), {
    self: {
      registration: { scope },
      addEventListener(event, handler) {
        handlers[event] = handler
      },
    },
    revisions: Object.fromEntries(manifest.map((file) => [file, 'rev'])),
    caches: { open: async () => cache },
    URL,
    fetch: async (url) => {
      calls.push(url.href)
      return new Response(url.href)
    },
  })
  let task
  const waitUntil = (promise) => {
    task = promise
  }
  handlers.install({ waitUntil })
  await task
  assert.deepEqual(
    calls,
    manifest.slice(0, 1).map((s) => scope + s),
  )
  const messages = []
  handlers.message({
    data: { type: 'save-pictures', real: true },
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
  assert.equal(calls.length, 3)
  await load(fruit)
  await load(fruit)
  assert.equal(calls.length, 4)
})
