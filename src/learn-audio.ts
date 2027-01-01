import {
  appleSample,
  delivery,
  mandarinVoices,
  recording,
  recordingPack,
  type Voice,
} from './learn-clips.ts'
import type { Picture } from './picture-book'

type State = 'name' | 'loading' | 'effect' | 'fact' | 'silent' | 'end' | 'no-effect'

// Keep one media element across taps so mobile browsers can continue a sequence
// after the first play() in the user's click handler.
export function narrator(initial: Voice, selectedSpeaker: () => string) {
  let current: AbortController | undefined
  let selected = initial
  const player = new Audio()
  // A short silent PCM frame lets the element start during a real tap. Its
  // first audible source may be an effect several seconds after native speech.
  const silence =
    'data:audio/wav;base64,UklGRsQAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0Ya' + 'A'.repeat(218)
  let primed = false
  function prime() {
    if (primed) return
    player.src = silence
    void player.play().then(
      () => {
        primed = true
      },
      () => {},
    )
  }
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

  function prepare(items: Picture[], effects: boolean) {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return
    const voice = selected
    const pack = recordingPack(voice, canSpeak)
    const files = items.flatMap(({ name, sound }) => {
      const once = appleSample(voice, name, false)
      if (once) return [once, appleSample(voice, name, true)]
      const list = pack ? [recording(pack, name)] : []
      if (effects && sound) list.push('art/learn/audio/effects/' + sound + '.mp3')
      return list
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
    // Request a media playback session only during a user-initiated reading.
    // Browsers without the Audio Session API keep their default routing.
    try {
      const session = (navigator as Navigator & { audioSession?: { type: string } }).audioSession
      if (session?.type === 'auto') session.type = 'playback'
    } catch {}
    const signal = (current = new AbortController()).signal
    const voice = selected
    const pack = recordingPack(voice, canSpeak)
    // Use the same mainland voice for the name, repeats and explanation, even
    // if the device reports a different voice list midway through playback.
    const available = voices()
    const chosen = selectedSpeaker()
    let speaker: SpeechSynthesisVoice | undefined =
      chosen === 'system'
        ? undefined
        : (available.find((v) => (v.voiceURI || v.name) === chosen) ?? available[0])
    let plain = chosen === 'system'
    function play(file: string, speed = 1, state: State = 'name') {
      return new Promise<boolean>((resolve) => {
        if (signal.aborted) return resolve(false)
        const waiting = window.setTimeout(() => update('loading'), 900)
        let timeout = window.setTimeout(cancel, 5000)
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
          primed = true
          clearTimeout(timeout)
          timeout = window.setTimeout(cancel, 15000)
          clearTimeout(waiting)
          update(state)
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
      const message = new window.SpeechSynthesisUtterance(text)
      message.lang = 'zh-CN'
      if (speaker) message.voice = speaker
      const profile = delivery(plain ? 'mandarin' : voice, speaker)
      message.volume = 1
      message.rate = profile.rate
      message.pitch = profile.pitch
      return new Promise<boolean>((resolve) => {
        let started = performance.now()
        const waiting = window.setTimeout(() => update('loading'), 900)
        let timeout = window.setTimeout(cancel, 2600)
        message.onstart = () => {
          started = performance.now()
          clearTimeout(waiting)
          clearTimeout(timeout)
          timeout = window.setTimeout(cancel, 16000)
          update(text === item.fact ? 'fact' : 'name')
        }
        function finish(ok: boolean) {
          clearTimeout(timeout)
          clearTimeout(waiting)
          signal.removeEventListener('abort', cancel)
          message.onstart = message.onend = message.onerror = null
          resolve(ok)
        }
        function cancel() {
          finish(false)
          synth.cancel()
        }
        signal.addEventListener('abort', cancel, { once: true })
        // Some unavailable voices send start/end together without speaking.
        message.onend = () => finish(performance.now() - started >= 90)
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
      if (signal.aborted) return false
      if (!plain) {
        // Let the OS choose its own zh-CN voice without pitch adjustments.
        plain = true
        speaker = undefined
        if (await speak(text)) return true
      }
      if (signal.aborted) return false
      speaker = voices().find((v) => v.localService)
      if (!speaker) return false
      return speak(text, speaker)
    }

    async function names() {
      const sample = appleSample(voice, item.name, repeat)
      if (sample && (await play(sample))) return true
      if (signal.aborted) return false
      const count = repeat ? 3 : 1
      if (!pack) {
        if (!sample && effects && item.sound) prime()
        // Let the Mandarin engine phrase this as one utterance.
        if (await device(Array(count).fill(item.name).join('，') + '。')) return true
      }
      for (let i = 0; i < count; i++) {
        if (signal.aborted) return false
        const file = recording(voice, item.name, i)
        if (!file || !(await play(file, [1, 1.035, 0.97][i]))) return false
        if (i + 1 < count) await new Promise((resolve) => window.setTimeout(resolve, i ? 220 : 150))
      }
      return true
    }

    async function run() {
      update('name')
      let spoken = await names()
      if (signal.aborted) return
      let heardEffect = true
      if (effects && item.sound) {
        heardEffect = await play('art/learn/audio/effects/' + item.sound + '.mp3', 1, 'effect')
      }
      if (signal.aborted) return
      if (details) {
        update('fact')
        const file = recording(voice, item.name, 'fact')
        const fact = (!pack && (await device(item.fact))) || (file && (await play(file, 1, 'fact')))
        spoken = spoken && Boolean(fact)
      }
      if (!signal.aborted) update(!spoken ? 'silent' : heardEffect ? 'end' : 'no-effect')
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
