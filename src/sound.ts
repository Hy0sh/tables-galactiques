let ctx: AudioContext | undefined
let muted = false

export const setMuted = (value: boolean) => { muted = value }

function tone(freq: number, delay: number, length: number, type: OscillatorType, volume = 0.12) {
  if (muted) return
  ctx ??= new AudioContext()
  if (ctx.state === 'suspended') void ctx.resume()
  const osc = ctx.createOscillator()
  const gain = ctx.createGain()
  const start = ctx.currentTime + delay
  osc.type = type
  osc.frequency.value = freq
  gain.gain.setValueAtTime(volume, start)
  gain.gain.exponentialRampToValueAtTime(0.001, start + length)
  osc.connect(gain).connect(ctx.destination)
  osc.start(start)
  osc.stop(start + length)
}

export const sound = {
  // Pitch climbs with the streak so the turbo can be heard building up.
  good: (streak: number) => {
    const base = 440 * 2 ** (Math.min(streak, 12) / 12)
    tone(base, 0, 0.12, 'triangle')
    tone(base * 1.5, 0.07, 0.18, 'triangle')
  },
  boom: (golden: boolean) => {
    tone(golden ? 160 : 90, 0.05, 0.25, 'sawtooth', 0.09)
    if (golden) [1319, 1568, 2093].forEach((f, i) => tone(f, 0.08 + i * 0.07, 0.2, 'triangle', 0.08))
  },
  shield: () => { tone(240, 0, 0.18, 'sine'); tone(320, 0.08, 0.2, 'sine') },
  super: () => [110, 165, 220, 330, 440, 660].forEach((f, i) => tone(f, i * 0.05, 0.35, 'sawtooth', 0.07)),
  wrong: () => tone(180, 0, 0.3, 'sine'),
  tick: () => tone(520, 0, 0.1, 'square'),
  finish: () => [523, 659, 784, 1047].forEach((f, i) => tone(f, i * 0.12, 0.3, 'triangle')),
}

const BASS = [110, 0, 110, 165, 131, 0, 131, 196, 147, 0, 147, 220, 98, 0, 147, 123]

export function startMusic() {
  let step = 0
  let fast = false
  let id = 0
  const tick = () => {
    const note = BASS[step++ % BASS.length]
    if (note) tone(note, 0, 0.14, 'triangle', 0.07)
    if (note && fast) tone(note * 4, 0, 0.06, 'square', 0.015)
    id = window.setTimeout(tick, fast ? 115 : 175)
  }
  tick()
  return { speedUp: () => { fast = true }, stop: () => clearTimeout(id) }
}
