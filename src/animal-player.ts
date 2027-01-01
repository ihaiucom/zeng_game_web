// The MP4 and the local renderer share the same 6-second animation timeline.
// Keep the player's lifecycle separate from speech and activity sounds.
export function animalPlayer(
  screen: HTMLButtonElement,
  movie: HTMLVideoElement,
  message: HTMLElement,
) {
  const canvas = screen.querySelector('canvas')!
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

  function start(name: string) {
    stop()
    const file = 'art/learn/movies/' + name + '.mp4'
    let timer = 0
    let raf = 0
    let disposed = false
    let drawing = false
    function release() {
      clearTimeout(timer)
      movie.onplaying = movie.onerror = movie.onwaiting = null
      movie.pause()
      movie.removeAttribute('src')
      movie.load()
    }
    cancel = () => {
      disposed = true
      cancelAnimationFrame(raf)
      release()
      canvas.hidden = true
    }

    // Native media loaders on some devices bypass the offline cache. If that
    // happens, render just this scene with the same code used to make its MP4.
    async function fallback() {
      if (drawing || disposed) return
      drawing = true
      const offset = movie.currentTime * 1000 || 0
      release()
      movie.hidden = true
      screen.onclick = null
      try {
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
        if (disposed) return
        status('重新加载短片', '点这里重试')
        screen.onclick = () => start(name)
      }
    }
    function wait() {
      clearTimeout(timer)
      status('正在加载短片', '正在加载短片…')
      timer = window.setTimeout(fallback, 4000)
    }
    if (!navigator.onLine) {
      void fallback()
      return
    }
    wait()
    movie.hidden = false
    movie.muted = true
    movie.onwaiting = wait
    movie.onerror = fallback
    movie.onplaying = () => {
      clearTimeout(timer)
      status('暂停画面')
      if (import.meta.env.PROD && 'serviceWorker' in navigator) {
        void navigator.serviceWorker.ready.then((reg) =>
          reg.active?.postMessage({ type: 'seen-page', file }),
        )
      }
    }
    movie.src = './' + file
    screen.onclick = () => {
      if (movie.paused) {
        wait()
        movie.play().catch(fallback)
      } else {
        clearTimeout(timer)
        movie.pause()
        status('继续播放画面', '▶ 继续播放')
      }
    }
    movie.play().catch(fallback)
  }
  return { start, stop }
}
