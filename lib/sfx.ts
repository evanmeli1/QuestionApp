'use client'

/**
 * Tiny synthesized sound effects via the Web Audio API — no audio files, no deps.
 * Short, tactile blips that match the chunky/inked visual style. Respects a
 * persisted mute toggle and lazily unlocks the audio context on first use.
 */

const MUTE_KEY = 'wyr:muted'

let ctx: AudioContext | null = null
let muted = false

if (typeof window !== 'undefined') {
  try {
    muted = localStorage.getItem(MUTE_KEY) === '1'
  } catch {}
}

function getCtx(): AudioContext | null {
  if (typeof window === 'undefined') return null
  const AC = window.AudioContext || (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext
  if (!AC) return null
  if (!ctx) ctx = new AC()
  if (ctx.state === 'suspended') ctx.resume().catch(() => {})
  return ctx
}

type ToneOpts = {
  freq: number
  type?: OscillatorType
  dur?: number
  gain?: number
  slideTo?: number
  delay?: number
}

function tone({ freq, type = 'triangle', dur = 0.08, gain = 0.18, slideTo, delay = 0 }: ToneOpts) {
  const c = getCtx()
  if (!c || muted) return
  const t0 = c.currentTime + delay
  const osc = c.createOscillator()
  const g = c.createGain()
  osc.type = type
  osc.frequency.setValueAtTime(freq, t0)
  if (slideTo) osc.frequency.exponentialRampToValueAtTime(slideTo, t0 + dur)
  g.gain.setValueAtTime(0.0001, t0)
  g.gain.exponentialRampToValueAtTime(gain, t0 + 0.006)
  g.gain.exponentialRampToValueAtTime(0.0001, t0 + dur)
  osc.connect(g).connect(c.destination)
  osc.start(t0)
  osc.stop(t0 + dur + 0.02)
}

/** Punchy blip when tapping a vote half. */
export function playTap() {
  tone({ freq: 360, type: 'triangle', dur: 0.07, gain: 0.18, slideTo: 560 })
}

/** Softer click for nav / next / category buttons. */
export function playClick() {
  tone({ freq: 300, type: 'square', dur: 0.045, gain: 0.1, slideTo: 380 })
}

/** Soft, neutral confirmation when the result reveals. */
export function playReveal() {
  tone({ freq: 440, type: 'sine', dur: 0.11, gain: 0.1 })
}

/** A restrained low-high two-tone for a hot take — distinct, not a jingle. */
export function playHotTake() {
  tone({ freq: 392, type: 'sine', dur: 0.1, gain: 0.1 })
  tone({ freq: 588, type: 'sine', dur: 0.12, gain: 0.1, delay: 0.1 })
}

export function isMuted() {
  return muted
}

export function setMuted(v: boolean) {
  muted = v
  try {
    localStorage.setItem(MUTE_KEY, v ? '1' : '0')
  } catch {}
  if (!v) playClick() // little confirmation blip when unmuting
}
