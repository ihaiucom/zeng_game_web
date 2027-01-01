// revisions is injected by offline.mjs. All paths are relative to this Pages site.
const base = self.registration.scope
const store = 'star-games:' + base
const files = Object.keys(revisions)
const key = (file) => base + file + '?v=' + revisions[file]
const inflight = new Map()

async function verifyShell(file, response) {
  const bytes = await response.clone().arrayBuffer()
  const hash = new Uint8Array(await crypto.subtle.digest('SHA-256', bytes))
  const digest = Array.from(hash.slice(0, 10), (b) => b.toString(16).padStart(2, '0')).join('')
  if (digest !== revisions[file]) throw Error('Inconsistent release: ' + file)
}

function version(file) {
  if (!inflight.has(file)) {
    const job = (async () => {
      const cache = await caches.open(store)
      const hit = await cache.match(key(file))
      if (hit) return hit
      const shell = !file.startsWith('art/')
      const response = await fetch(new URL(shell ? key(file) : file, base), { cache: 'no-cache' })
      if (!response.ok || response.redirected) throw Error(file)
      if (shell) await verifyShell(file, response)
      await cache.put(key(file), response.clone())
      return response
    })().finally(() => inflight.delete(file))
    inflight.set(file, job)
  }
  return inflight.get(file).then((res) => res.clone())
}

const artwork = /^art\/learn\/(real-)?(fruit|veg|animal)\d+\.webp$/
const bookAudio = 'art/learn/audio/'
const movies = 'art/learn/movies/'
const media = (file) => file.startsWith(bookAudio) || file.startsWith(movies)
const shared = files.filter(
  (file) => file.startsWith('art/') && !artwork.test(file) && !media(file),
)

// Safari probes media with bytes=0-1. Serve the requested span from a single
// complete cached file, including when the device is offline.
async function mediaRange(file, start, end) {
  const data = await (await version(file)).arrayBuffer()
  const size = data.byteLength
  const first = Number(start)
  const last = end ? Math.min(Number(end), size - 1) : size - 1
  if (first > last)
    return new Response(null, { status: 416, headers: { 'Content-Range': 'bytes */' + size } })
  return new Response(data.slice(first, last + 1), {
    status: 206,
    headers: {
      'Content-Type': file.startsWith(movies) ? 'video/mp4' : 'audio/mpeg',
      'Accept-Ranges': 'bytes',
      'Content-Length': String(last - first + 1),
      'Content-Range': `bytes ${first}-${last}/${size}`,
    },
  })
}
async function save(files, progress, concurrency = 4) {
  let next = 0,
    done = 0
  async function run() {
    while (next < files.length) {
      await version(files[next++])
      progress?.(++done, files.length)
    }
  }
  await Promise.all(Array.from({ length: concurrency }, run))
}

// Install a complete shell before a new release takes over. Neither set of
// picture-book pages is requested by the installer.
self.addEventListener('install', (event) => {
  event.waitUntil(
    (async () => {
      const requested = new URL(self.location.href).searchParams.get('v')
      if (requested && requested !== release) throw Error('Stale worker')
      await save(files.filter((file) => !file.startsWith('art/')))
      await self.skipWaiting()
    })(),
  )
})
self.addEventListener('activate', (event) => {
  event.waitUntil(
    (async () => {
      const cache = await caches.open(store)
      const keep = new Set(files.map(key))
      await Promise.all(
        (await cache.keys()).filter((req) => !keep.has(req.url)).map((req) => cache.delete(req)),
      )
      await self.clients.claim()
    })(),
  )
})
self.addEventListener('fetch', (event) => {
  const req = event.request
  if (req.method !== 'GET' || !req.url.startsWith(base)) return
  const file = req.url.slice(base.length).split(/[?#]/)[0] || 'index.html'
  if (!Object.hasOwn(revisions, file)) return
  const range = req.headers.get('range')
  if (range) {
    const match = /^bytes=(\d+)-(\d*)$/i.exec(range)
    if (media(file) && match)
      event.respondWith(mediaRange(file, match[1], match[2]).catch(() => fetch(req)))
    return
  }
  event.respondWith(version(file).catch(() => fetch(req)))
})
self.addEventListener('message', (event) => {
  if (event.data?.type === 'prepare-games') {
    // Don't queue unrelated scenes ahead of the active game or update checks.
    const assets = event.data.bookOnly
      ? shared.filter((file) => file.startsWith('art/learn/'))
      : shared
    event.waitUntil(save(assets, undefined, 1).catch(() => {}))
    return
  }
  if (event.data?.type === 'seen-page') {
    const file = event.data.file
    if (Object.hasOwn(revisions, file) && (artwork.test(file) || media(file))) {
      event.waitUntil(version(file).catch(() => {}))
    }
    return
  }
  if (event.data?.type !== 'save-pictures' || !event.ports[0]) return
  const send = (data) => event.ports[0].postMessage(data)
  const chosen = files.filter(
    (file) => artwork.test(file) && file.includes('/real-') === event.data.real,
  )
  const voice = event.data.voice
  const sounds = files.filter(
    (file) =>
      file.startsWith(bookAudio + 'effects/') ||
      (event.data.appleSample && file.startsWith(bookAudio + 'apple/')) ||
      ((voice === 'baby' || voice === 'soft') && file.startsWith(bookAudio + voice + '/')),
  )
  event.waitUntil(
    save([...sounds, ...shared], () => send({ preparing: true }))
      .then(() => save(chosen, (done, total) => send({ done, total })))
      .catch(() => send({ error: true })),
  )
})
