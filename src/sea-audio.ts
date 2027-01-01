export type SeaSound = 'cast' | 'splash' | 'pearl' | 'treasure' | 'current'
const noise = new WeakMap<AudioContext, AudioBuffer>()

// Short transient + filtered wash + resonating drops. No audio downloads.
// Positions are constrained to the middle of the stereo field on headphones.
export function seaSound(
  ctx: AudioContext,
  out: AudioNode,
  type: SeaSound,
  pan: number,
  amount: number,
) {
  const now = ctx.currentTime
  const bus = ctx.createStereoPanner?.()
  if (bus) {
    bus.pan.value = pan * 0.63
    bus.connect(out)
  }
  const dest = bus ?? out
  function envelope(when: number, length: number, volume: number, attack = 0.006) {
    const g = ctx.createGain()
    g.gain.setValueAtTime(0, when)
    g.gain.linearRampToValueAtTime(volume, when + attack)
    g.gain.exponentialRampToValueAtTime(0.00005, when + length)
    g.connect(dest)
    return g
  }
  function tone(from: number, to: number, length: number, volume: number, offset = 0) {
    const t = now + offset,
      o = ctx.createOscillator()
    o.frequency.setValueAtTime(from, t)
    o.frequency.exponentialRampToValueAtTime(to, t + length * 0.53)
    o.connect(envelope(t, length, volume))
    o.start(t)
    o.stop(t + length + 0.008)
  }
  function water(start: number, end: number, length: number, volume: number, attack = 0.023) {
    let wave = noise.get(ctx)
    if (!wave) {
      wave = ctx.createBuffer(1, Math.ceil(ctx.sampleRate * 0.5), ctx.sampleRate)
      const data = wave.getChannelData(0)
      for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1
      noise.set(ctx, wave)
    }
    const src = ctx.createBufferSource(),
      filter = ctx.createBiquadFilter()
    src.buffer = wave
    filter.type = 'bandpass'
    filter.Q.value = 0.85
    filter.frequency.setValueAtTime(start, now)
    filter.frequency.exponentialRampToValueAtTime(end, now + length * 0.56)
    src.loop = true
    src.connect(filter).connect(envelope(now, length, volume, attack))
    src.start(now)
    src.stop(now + length)
  }
  if (type === 'current') {
    water(320, 165, 4.5, 0.072, 1.25)
    for (let i = 0; i < 5; i++) {
      const f = 245 + 120 * Math.random() + i * 53
      tone(f, f * 1.54, 0.17, 0.012, 0.8 + i * 0.119 + Math.random() * 0.085)
    }
  } else if (type === 'cast') {
    tone(205 + Math.random() * 22, 75, 0.22, 0.094)
    tone(145, 330, 0.128, 0.04, 0.016)
    water(670, 2000, 0.236, 0.16)
  } else if (type === 'splash') {
    water(2420, 470, 0.48, 0.19)
    for (let i = 0; i < 3; i++) {
      const f = 290 + 180 * i + Math.random() * 80
      tone(f, f * 1.71, 0.133, 0.033 - i * 0.007, i * 0.046)
    }
  } else {
    const big = type === 'treasure'
    const pitch = [392, 440, 523.25, 659.25, 784, 880][Math.min(5, Math.max(0, amount - 1))]
    const notes = big ? [329.63, 493.88, 659.25, 830.61, 987.77] : [pitch, pitch * 1.5]
    notes.forEach((f, i) => {
      const offset = i * (big ? 0.096 : 0.086) + (big ? 0.087 : 0.048)
      tone(f, f, big ? 1.3 : 0.82, big ? 0.074 : 0.067, offset)
      tone(f * 2.006, f * 2.006, 0.29, 0.017, offset)
      tone(f * 0.5, f * 0.5, 0.68, 0.029, offset + 0.022)
      tone(f * 0.998, f * 0.998, 0.78, 0.012, offset + 0.172)
    })
    if (big) water(320, 2300, 0.48, 0.17)
  }
}
