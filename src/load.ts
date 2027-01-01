// A missing Content-Length means the bar should stay indeterminate.
type Progress = (fraction: number | null) => void

export async function download(
  url: string,
  progress: Progress,
  signal?: AbortSignal,
  retry = false,
  stallMs = 20000,
) {
  const request = new AbortController()
  const abort = () => request.abort()
  if (signal?.aborted) throw new DOMException('Cancelled', 'AbortError')
  signal?.addEventListener('abort', abort, { once: true })
  // A slow but steadily progressing transfer should not time out.
  let timer = setTimeout(abort, stallMs)
  const reset = () => {
    clearTimeout(timer)
    timer = setTimeout(abort, stallMs)
  }
  try {
    progress(null)
    const response = await fetch(url, {
      signal: request.signal,
      cache: retry ? 'reload' : 'default',
    })
    if (!response.ok) throw Error(`HTTP ${response.status} for ${url}`)
    reset()
    const reader = response.body?.getReader()
    if (!reader) return await response.blob()

    // Fetch exposes decoded bytes. Compressed Content-Length isn't comparable.
    const total = response.headers.has('content-encoding')
      ? 0
      : Number(response.headers.get('content-length'))
    const known = Number.isSafeInteger(total) && total > 0
    if (known) progress(0)
    let received = 0
    const chunks: BlobPart[] = []
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      reset()
      received += value.byteLength
      chunks.push(value)
      if (known) progress(Math.min(1, received / total))
    }
    if (!received || (known && received !== total)) throw Error('Incomplete image')
    return new Blob(chunks, { type: response.headers.get('content-type') || 'image/webp' })
  } finally {
    clearTimeout(timer)
    signal?.removeEventListener('abort', abort)
  }
}

export async function loadArt(name: string, progress: Progress, signal?: AbortSignal, retry = false) {
  const blob = await download(`./art/${name}.webp`, progress, signal, retry)
  const img = new Image()
  const url = URL.createObjectURL(blob)
  try {
    img.src = url
    await img.decode()
    return img
  } finally {
    URL.revokeObjectURL(url)
  }
}

export function meter(root: HTMLElement) {
  const bar = root.querySelector('progress')!
  const status = root.querySelector<HTMLElement>('.status')!
  const percent = root.querySelector<HTMLElement>('.percent')!
  const retry = root.querySelector<HTMLButtonElement>('.retry')!
  function show(label: string, value: number | null) {
    status.textContent = label
    retry.hidden = true
    bar.hidden = false
    if (value === null) {
      bar.removeAttribute('value')
      percent.textContent = ''
    } else {
      bar.value = Math.floor(value * 100)
      percent.textContent = `${bar.value}%`
    }
  }
  function fail(label: string) {
    status.textContent = label
    percent.textContent = ''
    bar.hidden = true
    retry.hidden = false
  }
  return { show, fail, retry }
}
