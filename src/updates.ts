// Play from a complete local shell while a tiny network-only release file
// checks for changes. Keep the running game intact once the family starts playing.
export function watchUpdates(button: HTMLButtonElement) {
  const sw = navigator.serviceWorker
  const current = document.documentElement.dataset.release!
  const label = button.querySelector('span')!
  button.hidden = false
  button.querySelector('small')!.textContent = current
  if (location.pathname.endsWith('/latest.html')) {
    history.replaceState(history.state, '', './' + location.search + location.hash)
  }

  let busy = false
  let interacted = false
  let reloading = false
  let updateReady = false
  let lastCheck = 0
  const touch = () => {
    interacted = true
  }
  window.addEventListener('pointerdown', touch, { once: true })
  window.addEventListener('keydown', touch, { once: true })
  const version = (worker: ServiceWorker | null) =>
    worker && new URL(worker.scriptURL).searchParams.get('v')

  function offerUpdate(manual = false) {
    const installed = version(sw.controller)
    if (!installed || installed === current || reloading) return
    if (interacted && !manual) {
      updateReady = true
      label.textContent = '启用新版'
      return
    }
    reloading = true
    location.reload()
  }
  sw.addEventListener('controllerchange', () => offerUpdate())

  async function check(manual = false) {
    if (busy || reloading) return
    if (manual && updateReady && version(sw.controller) !== current) {
      offerUpdate(true)
      return
    }
    busy = true
    button.disabled = true
    label.textContent = '检查中…'
    lastCheck = Date.now()
    const abort = new AbortController()
    const timer = window.setTimeout(() => abort.abort(), 25000)
    try {
      const response = await fetch('./release.json?t=' + lastCheck, {
        cache: 'no-store',
        priority: 'high',
        signal: abort.signal,
      })
      if (!response.ok) throw Error('Version unavailable')
      const { version: latest } = await response.json()
      if (!/^[a-f0-9]{10}$/.test(latest)) throw Error('Invalid version')
      if (version(sw.controller) !== latest) {
        label.textContent = '更新中…'
        const reg = await sw.register('./sw.js?v=' + latest, { updateViaCache: 'none' })
        await waitForController(sw, reg, latest)
      }
      label.textContent = manual ? '已是最新' : '检查更新'
      offerUpdate(manual)
    } catch {
      label.textContent = navigator.onLine ? '重新检查' : '离线中'
      // A prior check can have installed a complete update before we went offline.
      if (updateReady) offerUpdate(manual)
    } finally {
      clearTimeout(timer)
      busy = false
      button.disabled = false
    }
  }

  button.onclick = () => void check(true)
  window.addEventListener('online', () => void check())
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden && Date.now() - lastCheck > 60000) void check()
  })
  void check()
  void sw.ready.then((reg) =>
    reg.active?.postMessage({ type: 'prepare-games', bookOnly: location.hash === '#learn' }),
  )
}

function waitForController(
  sw: ServiceWorkerContainer,
  reg: ServiceWorkerRegistration,
  target: string,
) {
  return new Promise<void>((resolve, reject) => {
    const worker = reg.installing ?? reg.waiting ?? reg.active
    const timeout = window.setTimeout(() => finish(false), 30000)
    function finish(ok: boolean) {
      clearTimeout(timeout)
      sw.removeEventListener('controllerchange', check)
      worker?.removeEventListener('statechange', check)
      if (ok) resolve()
      else reject(Error('Installation incomplete'))
    }
    function check() {
      if (sw.controller && new URL(sw.controller.scriptURL).searchParams.get('v') === target)
        finish(true)
      else if (!worker || worker.state === 'redundant') finish(false)
    }
    sw.addEventListener('controllerchange', check)
    worker?.addEventListener('statechange', check)
    check()
  })
}
