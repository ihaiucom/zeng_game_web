import { mandarinVoices, recording, type Voice } from './learn-clips'
import type { Picture } from './picture-book'

type State = 'name' | 'loading' | 'effect' | 'fact' | 'silent' | 'end'

// Keep one media element across taps so mobile browsers can continue a sequence
// after the first play() in the user's click handler.
export function narrator(initial: Voice, selectedSpeaker: () => string) {
  let current: AbortController | undefined
  let selected = initial
  const player = new Audio()
  const synth = window.speechSynthesis
  const voices = () => mandarinVoices(synth?.getVoices() ?? [], navigator.onLine)

  function stop() {
    current?.abort()
    current = undefined
  }

  function select(voice: Voice) {
    stop()
    selected = voice
  }

  function prepare(items: Picture[]) {
    // Warm up only the first words on the visible page, never both voice packs.
    voices()
    if (!import.meta.env.PROD || !('serviceWorker' in navigator) || selected === 'mandarin') return
    const voice = selected
    void navigator.serviceWorker.ready.then((reg) => {
      if (selected !== voice) return
      for (const item of items) {
        const file = recording(voice, item.name)
        if (file) reg.active?.postMessage({ type: 'seen-page', file })
      }
    })
  }

  function read(
    item: Picture,
    repeat: boolean,
    details: boolean,
    effects: boolean,
    update: (state: State) => void,
  ) {
    stop()
    const signal = (current = new AbortController()).signal
    const voice = selected
    function play(file: string, speed = 1) {
      return new Promise<boolean>((resolve) => {
        if (signal.aborted) return resolve(false)
        const waiting = window.setTimeout(() => update('loading'), 900)
        const timeout = window.setTimeout(cancel, 15000)
        let done = false
        function finish(ok: boolean) {
          if (done) return
          done = true
          clearTimeout(waiting)
          clearTimeout(timeout)
          signal.removeEventListener('abort', cancel)
          player.onplaying = player.onerror = player.onended = null
          if (!ok) {
            player.pause()
            player.removeAttribute('src')
            player.load()
          }
          resolve(ok)
        }
        function cancel() {
          finish(false)
        }
        signal.addEventListener('abort', cancel, { once: true })
        player.onplaying = () => {
          clearTimeout(waiting)
          update('name')
        }
        player.onerror = cancel
        player.onended = () => finish(true)
        player.src = './' + file
        player.playbackRate = speed
        player.play().catch(cancel)
      })
    }

    function speak(text: string, speaker?: SpeechSynthesisVoice) {
      if (!synth || !window.SpeechSynthesisUtterance || signal.aborted)
        return Promise.resolve(false)
      const message = new SpeechSynthesisUtterance(text)
      message.lang = 'zh-CN'
      if (speaker) message.voice = speaker
      message.rate = voice === 'soft' ? 0.9 : 0.95
      message.pitch = voice === 'baby' ? 1.38 : voice === 'soft' ? 1.06 : 1
      return new Promise<boolean>((resolve) => {
        const timeout = window.setTimeout(cancel, 16000)
        function finish(ok: boolean) {
          clearTimeout(timeout)
          signal.removeEventListener('abort', cancel)
          message.onend = message.onerror = null
          resolve(ok)
        }
        function cancel() {
          finish(false)
          synth.cancel()
        }
        signal.addEventListener('abort', cancel, { once: true })
        message.onend = () => finish(true)
        message.onerror = () => finish(false)
        try {
          if (synth.paused) synth.resume()
          synth.speak(message)
        } catch {
          finish(false)
        }
      })
    }

    async function device(text: string) {
      const available = voices()
      const chosen = voice === 'mandarin' && selectedSpeaker()
      const first =
        (chosen && available.find((v) => (v.voiceURI || v.name) === chosen)) || available[0]
      if (await speak(text, first)) return true
      const local = available.find((v) => v !== first && v.localService)
      return local ? speak(text, local) : false
    }

    async function names() {
      const count = repeat ? 3 : 1
      for (let i = 0; i < count; i++) {
        if (signal.aborted) return false
        const file = recording(voice, item.name, i)
        if (!file || !(await play(file, [1, 1.035, 0.97][i]))) {
          // A single utterance preserves Mandarin tones and natural phrasing.
          return device(
            Array(count - i)
              .fill(item.name)
              .join('，') + '。',
          )
        }
        if (i + 1 < count) await new Promise((resolve) => window.setTimeout(resolve, i ? 220 : 150))
      }
      return true
    }

    async function run() {
      update('name')
      let spoken = await names()
      if (signal.aborted) return
      if (effects && item.sound) {
        update('effect')
        await play('art/learn/audio/effects/' + item.sound + '.mp3')
      }
      if (signal.aborted) return
      if (details) {
        update('fact')
        const file = recording(voice, item.name, 'fact')
        const fact = (file && (await play(file))) || (await device(item.fact))
        spoken = spoken && fact
      }
      if (!signal.aborted) update(spoken ? 'end' : 'silent')
    }
    void run()
  }
  return {
    read,
    voices,
    stop,
    prepare,
    select,
    get selected() {
      return selected
    },
  }
}
