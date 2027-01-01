import { clips } from './learn-clips'
import type { Picture } from './picture-book'
import { download } from './load'

let recording: Promise<AudioBuffer> | undefined

function preload(context: AudioContext) {
  return (recording ??= download('./art/learn/sounds.mp3', () => {})
    .then((blob) => blob.arrayBuffer())
    .then((data) => context.decodeAudioData(data))
    .catch((error) => {
      recording = undefined
      throw error
    }))
}

// A tap owns one sequence. A new tap, page, pause or exit interrupts even a
// pending download or system speech callback.
export function narrator(unlock: () => AudioContext | undefined) {
  let current: AbortController | undefined
  const synth = window.speechSynthesis
  synth?.getVoices()
  function prepare() {
    const ctx = unlock()
    if (ctx) void preload(ctx).catch(() => {})
  }

  function stop() {
    current?.abort()
    current = undefined
  }

  function read(
    item: Picture,
    repeat: boolean,
    details: boolean,
    effects: boolean,
    update: (state: 'name' | 'effect' | 'fact' | 'silent' | 'end') => void,
  ) {
    stop()
    const context = unlock()
    const signal = (current = new AbortController()).signal

    let useReader = false
    function device(text: string) {
      if (!synth || !window.SpeechSynthesisUtterance || signal.aborted)
        return Promise.resolve(false)
      const message = new SpeechSynthesisUtterance(text)
      message.lang = 'zh-CN'
      const voices = synth.getVoices().filter((v) => /^(zh[-_](CN|Hans)|cmn)/i.test(v.lang))
      message.voice =
        voices.find(
          (v) =>
            v.localService && /Tingting|Ting-Ting|婷婷|Yaoyao|Xiaoxiao|晓晓|Meijia/i.test(v.name),
        ) ??
        voices.find((v) => v.localService) ??
        voices[0] ??
        null
      message.rate = 0.84
      message.pitch = 1.12
      message.volume = 0.85
      return new Promise<boolean>((resolve) => {
        const timeout = window.setTimeout(cancel, text.length < 6 ? 4500 : 16000)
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
          synth.speak(message)
        } catch {
          finish(false)
        }
      })
    }

    async function say(key: string, text?: string) {
      if (signal.aborted) return false
      const cue = clips[key]
      if (cue && context && (!text || !useReader)) {
        try {
          // Don't leave the child waiting for a slow first download.
          const buffer = await Promise.race([
            preload(context),
            new Promise<null>((resolve) => window.setTimeout(() => resolve(null), 1500)),
          ])
          if (!buffer || context.state !== 'running') {
            if (text) useReader = true
            return text ? device(text) : false
          }
          if (signal.aborted) return false
          const source = context.createBufferSource()
          source.buffer = buffer
          source.connect(context.destination)
          return await new Promise<boolean>((resolve) => {
            const cancel = () => source.stop()
            source.onended = () => {
              signal.removeEventListener('abort', cancel)
              source.disconnect()
              resolve(!signal.aborted)
            }
            source.start(0, ...cue)
            signal.addEventListener('abort', cancel, { once: true })
          })
        } catch {
          if (text) useReader = true
        }
      }
      return text ? device(text) : false
    }

    async function run() {
      let spoken = false
      for (let i = 0; i < (repeat ? 3 : 1); i++) {
        if (signal.aborted) return
        update('name')
        spoken = await say(item.name, item.name)
        if (!spoken) break
        await new Promise((resolve) => window.setTimeout(resolve, 230))
      }
      if (signal.aborted) return
      if (effects && item.sound) {
        update('effect')
        await say(item.sound)
      }
      if (signal.aborted) return
      if (details) {
        update('fact')
        const fact = await say(item.name + '介绍', item.fact)
        spoken = spoken && fact
      }
      if (!signal.aborted) update(spoken ? 'end' : 'silent')
    }
    void run()
  }
  return { read, stop, prepare }
}
