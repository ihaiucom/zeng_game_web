// Keep the player's lifecycle separate from speech and activity sounds.
export function animalPlayer(
  screen: HTMLButtonElement,
  movie: HTMLVideoElement,
  message: HTMLElement,
) {
  const canvas = screen.querySelector('canvas')!
  const photo = screen.querySelector<HTMLElement>('.movie-photo')!
  let cancel: (() => void) | undefined
  function status(label: string, overlay = '') {
    screen.setAttribute('aria-label', label)
    message.hidden = !overlay
    message.textContent = overlay
  }
  function stop() {
    cancel?.()
    cancel = undefined
    screen.onclick = null
  }

  function start(name: string, real: boolean) {
    stop()
    const file = 'art/learn/movies/' + (real ? 'real/' : '') + name + '.mp4'
    photo.hidden = !real
    let timer = 0
    let raf = 0
    let disposed = false
    let recovering = false
    let localUrl = ''
    function release() {
      clearTimeout(timer)
      movie.onplaying = movie.onerror = movie.onwaiting = null
      movie.pause()
      movie.removeAttribute('src')
      movie.load()
      if (localUrl) URL.revokeObjectURL(localUrl)
      localUrl = ''
    }
    cancel = () => {
      disposed = true
      cancelAnimationFrame(raf)
      release()
      canvas.hidden = true
      photo.hidden = true
    }

    function retry() {
      if (disposed) return
      release()
      movie.hidden = true
      photo.hidden = !real
      status('重新加载短片', navigator.onLine ? '点这里重试' : '请联网后点这里重试')
      screen.onclick = () => start(name, real)
    }

    // Some native media loaders bypass the service worker. Try the complete
    // cached recording before offering a retry. Only drawings have a renderer.
    async function fallback() {
      if (recovering || disposed) return
      recovering = true
      const offset = movie.currentTime * 1000 || 0
      release()
      movie.hidden = true
      screen.onclick = null
      try {
        if (real) {
          photo.hidden = false
          const cached = await caches.match('./' + file, { ignoreSearch: true })
          if (!cached?.ok) return retry()
          const blob = await cached.blob()
          if (disposed) return
          localUrl = URL.createObjectURL(blob)
          play(localUrl, retry)
          return
        }
        const { names, frame } = await import('./animal-scenes.js')
        if (disposed) return
        const id = names.indexOf(name)
        if (id < 0) throw Error(name)
        const make = (width: number, height: number) =>
          Object.assign(document.createElement('canvas'), { width, height })
        let elapsed = offset
        let last = performance.now()
        let paused = false
        function tick(now: number) {
          if (disposed || paused) return
          if (now - last >= 1000 / 24) {
            elapsed += now - last
            frame(id, (elapsed % 6000) / 6000, canvas, make)
            last = now
          }
          raf = requestAnimationFrame(tick)
        }
        screen.onclick = () => {
          paused = !paused
          if (paused) {
            cancelAnimationFrame(raf)
            status('继续播放画面', '▶ 继续播放')
          } else {
            status('暂停画面')
            last = performance.now()
            tick(last)
          }
        }
        canvas.hidden = false
        frame(id, (elapsed % 6000) / 6000, canvas, make)
        status('暂停画面')
        tick(last)
      } catch {
        retry()
      }
    }
    function play(src: string, failed: () => void) {
      function resume() {
        wait()
        movie.play().catch((error) => {
          // Pausing or changing cards can interrupt a pending play request.
          if (error.name !== 'AbortError') failed()
        })
      }
      function wait() {
        clearTimeout(timer)
        status('正在加载短片', '正在加载短片…')
        timer = window.setTimeout(failed, real && navigator.onLine ? 12000 : 4000)
      }
      movie.hidden = false
      movie.muted = true
      movie.onwaiting = () => {
        if (!movie.paused) wait()
      }
      movie.onerror = failed
      movie.onplaying = () => {
        clearTimeout(timer)
        photo.hidden = true
        status('暂停画面')
        if (!localUrl && import.meta.env.PROD && 'serviceWorker' in navigator) {
          void navigator.serviceWorker.ready.then((reg) =>
            reg.active?.postMessage({ type: 'seen-page', file }),
          )
        }
      }
      movie.src = src
      screen.onclick = () => {
        if (movie.paused) {
          resume()
        } else {
          clearTimeout(timer)
          movie.pause()
          status('继续播放画面', '▶ 继续播放')
        }
      }
      resume()
    }
    // A controlled page can still serve the original URL while offline.
    if (real || navigator.onLine) play('./' + file, fallback)
    else void fallback()
  }
  return { start, stop }
}
