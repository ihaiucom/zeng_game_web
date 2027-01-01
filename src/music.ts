// Five adjacent keys in a major pentatonic scale. The player chooses the
// melody. No backing track, recording, or looping sequencer is needed.
export const pitches = [261.63, 293.66, 329.63, 392, 440]
export const keyAt = (x: number, width: number) =>
  Math.min(pitches.length - 1, Math.max(0, Math.floor((x * pitches.length) / width)))

export function crossedKeys(from: number, to: number) {
  const keys: number[] = []
  for (let i = from; i !== to;) {
    i += Math.sign(to - from)
    keys.push(i)
  }
  return keys
}

export class Phrase {
  private next = 0
  private last = -Infinity
  private count = 0
  private played = pitches.map(() => -Infinity)

  strike(key: number, now: number) {
    // Start immediately, space fast glissandos by a sixteenth note at 120 bpm.
    // Fold simultaneous palm contacts together and never leave a long backlog.
    if (now - this.played[key] < 0.085) return
    const delay = Math.max(0, this.next - now)
    if (delay > 0.5) return
    if (now - this.last > 1.4) this.count = 0
    this.played[key] = this.last = now
    this.next = now + delay + 0.125
    const beat = this.count++ % 4
    return { delay, beat, pitch: pitches[key] }
  }
}

// A soft mallet attack, a longer ringing fundamental and a short, low pulse.
// Each partial has its own envelope. The fourth strike gets a quiet octave.
export function chime(ctx: AudioContext, out: AudioNode, hz: number, when: number, beat: number) {
  function partial(f: number, level: number, length: number, offset = 0, fallTo?: number) {
    const start = when + offset,
      osc = ctx.createOscillator(),
      env = ctx.createGain()
    osc.frequency.setValueAtTime(f, start)
    if (fallTo) osc.frequency.exponentialRampToValueAtTime(fallTo, start + length * 0.6)
    env.gain.setValueAtTime(0, start)
    env.gain.linearRampToValueAtTime(level, start + 0.008)
    env.gain.exponentialRampToValueAtTime(0.0001, start + length)
    osc.connect(env).connect(out)
    osc.start(start)
    osc.stop(start + length + 0.01)
  }
  partial(hz, 0.105, 0.97)
  partial(hz * 2.002, 0.032, 0.55)
  partial(hz * 3.99, 0.012, 0.18)
  partial(hz * 1.6, 0.021, 0.085, 0, hz * 0.72)
  if (beat === 0 || beat === 2) partial(155, beat === 0 ? 0.06 : 0.036, 0.21, 0, 88)
  if (beat === 3) partial(hz * 2, 0.038, 0.65, 0.125)
}
