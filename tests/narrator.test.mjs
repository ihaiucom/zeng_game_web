import { test } from 'node:test'
import assert from 'node:assert/strict'
import { narrator } from '../src/learn-audio.ts'

test('a tap primes audio before speech, falls back on failure and reports a blocked effect', async () => {
  const media = []
  globalThis.Audio = class {
    play() {
      media.push(this.src.startsWith('data:') ? 'prime' : this.src.split('/').pop())
      if (this.src.includes('effects/')) return Promise.reject(new Error('blocked'))
      queueMicrotask(() => {
        this.onplaying?.()
        this.onended?.()
      })
      return Promise.resolve()
    }
    pause() {}
    removeAttribute() {}
    load() {}
  }
  globalThis.window = {
    setTimeout,
    SpeechSynthesisUtterance: class {},
    speechSynthesis: {
      getVoices: () => [],
      speak(msg) {
        media.push('speech')
        msg.onerror()
      },
    },
  }
  try {
    const player = narrator('baby', () => '')
    const read = (item) =>
      new Promise((resolve) => {
        player.read(item, false, false, true, (state) => {
          if (['end', 'silent', 'no-effect'].includes(state)) resolve(state)
        })
      })
    assert.equal(await read({ name: '小猫', sound: 'cat' }), 'no-effect')
    assert.deepEqual(media, ['prime', 'speech', 'speech', 'cat.mp3', 'cat.mp3'])
    assert.equal(await read({ name: '苹果' }), 'end')
    assert.equal(media.at(-1), 'pingguo-1.mp3')
  } finally {
    delete globalThis.window
    delete globalThis.Audio
  }
})
