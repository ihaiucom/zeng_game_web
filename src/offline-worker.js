// revisions is injected by offline.mjs. All paths are relative to this Pages site.
const base = self.registration.scope
const store = 'star-games:' + base
const files = Object.keys(revisions)
const key = (file) => base + file + '?v=' + revisions[file]
const inflight = new Map()

function version(file) {
  if (!inflight.has(file)) {
    const job = (async () => {
      const cache = await caches.open(store)
      const hit = await cache.match(key(file))
      if (hit) return hit
      const response = await fetch(new URL(file, base), { cache: 'no-cache' })
      if (!response.ok || response.redirected) throw Error(file)
      await cache.put(key(file), response.clone())
      return response
    })().finally(() => inflight.delete(file))
    inflight.set(file, job)
  }
  return inflight.get(file).then((res) => res.clone())
}

const artwork = /^art\/learn\/(real-)?(fruit|veg|animal)\d+\.webp$/
const shared = files.filter((file) => file.startsWith('art/') && !artwork.test(file))
async function save(files, progress) {
  let next = 0,
    done = 0
  async function run() {
    while (next < files.length) {
      await version(files[next++])
      progress?.(++done, files.length)
    }
  }
  await Promise.all(Array.from({ length: 4 }, run))
}

// Install a complete shell before a new release takes over. Neither set of
// picture-book pages is requested by the installer.
self.addEventListener('install', (event) => {
  event.waitUntil(save(files.filter((file) => !file.startsWith('art/'))))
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
  if (req.method !== 'GET' || !req.url.startsWith(base) || req.headers.has('range')) return
  const file = req.url.slice(base.length).split(/[?#]/)[0] || 'index.html'
  if (!Object.hasOwn(revisions, file)) return
  event.respondWith(version(file).catch(() => fetch(req)))
})
self.addEventListener('message', (event) => {
  if (event.data?.type === 'prepare-games') {
    // A slow scene or sound download shouldn't prevent offline startup.
    event.waitUntil(save(shared).catch(() => {}))
    return
  }
  if (event.data?.type === 'seen-page') {
    const file = event.data.file
    if (Object.hasOwn(revisions, file) && artwork.test(file)) {
      event.waitUntil(version(file).catch(() => {}))
    }
    return
  }
  if (event.data?.type !== 'save-pictures' || !event.ports[0]) return
  const send = (data) => event.ports[0].postMessage(data)
  const chosen = files.filter(
    (file) => artwork.test(file) && file.includes('/real-') === event.data.real,
  )
  event.waitUntil(
    save(shared, () => send({ preparing: true }))
      .then(() => save(chosen, (done, total) => send({ done, total })))
      .catch(() => send({ error: true })),
  )
})
