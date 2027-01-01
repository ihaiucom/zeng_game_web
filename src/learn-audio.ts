import {
  appleSample,
  delivery,
  mandarinVoices,
  recording,
  recordingPack,
  type Voice,
} from './learn-clips'
import type { Picture } from './picture-book'

type State = 'name' | 'loading' | 'effect' | 'fact' | 'silent' | 'end'

// Keep one media element across taps so mobile browsers can continue a sequence
// after the first play() in the user's click handler.
export function narrator(initial: Voice, selectedSpeaker: () => string) {
  let current: AbortController | undefined
  let selected = initial
  const player = new Audio()
  const synth = window.speechSynthesis
  const canSpeak = Boolean(synth && window.SpeechSynthesisUtterance)
  const voices = () => mandarinVoices(synth?.getVoices() ?? [], navigator.onLine, selected)

  function stop() {
    current?.abort()
    current = undefined
  }

  function select(voice: Voice) {
    stop()
    selected = voice
  }

  function prepare(items: Picture[]) {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const voice = selected
    const pack = recordingPack(voice, canSpeak)
    const files = items.flatMap(({ name }) => {
      const once = appleSample(voice, name, false)
      if (once) return [once, appleSample(voice, name, true)]
      return pack ? [recording(pack, name)] : []
    })
    if (!files.length) return
    void navigator.serviceWorker.ready.then((reg) => {
      if (selected !== voice) return
      for (const file of files) {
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
    const pack = recordingPack(voice, canSpeak)
    // Use the same mainland voice for the name, repeats and explanation, even
    // if the device reports a different voice list midway through playback.
    const available = voices()
    const chosen = selectedSpeaker()
    let speaker = available.find((v) => (v.voiceURI || v.name) === chosen) ?? available[0]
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
      const profile = delivery(voice, speaker)
      message.rate = profile.rate
      message.pitch = profile.pitch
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
      if (await speak(text, speaker)) return true
      const local = available.find((v) => v !== speaker && v.localService)
      if (!local || signal.aborted) return false
      speaker = local
      return speak(text, speaker)
    }

    async function names() {
      const sample = appleSample(voice, item.name, repeat)
      if (sample) return play(sample)
      const count = repeat ? 3 : 1
      if (!pack) {
        // Let the Mandarin engine phrase this as one utterance.
        return device(Array(count).fill(item.name).join('，') + '。')
      }
      for (let i = 0; i < count; i++) {
        if (signal.aborted) return false
        const file = recording(pack, item.name, i)
        if (!file || !(await play(file, [1, 1.035, 0.97][i]))) return false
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
        const file = pack && recording(pack, item.name, 'fact')
        const fact = pack ? file && (await play(file)) : await device(item.fact)
        spoken = spoken && Boolean(fact)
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
    get pack() {
      return recordingPack(selected, canSpeak)
    },
    get selected() {
      return selected
    },
  }
}
