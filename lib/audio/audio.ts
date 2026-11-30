/**
 * Web Audio API — synthesized beeps & chime
 * No audio files, iOS-compatible (unlock on first gesture)
 */

let audioCtx: AudioContext | null = null

function getCtx(): AudioContext {
  if (!audioCtx) {
    audioCtx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)()
  }
  return audioCtx
}

export function unlockAudio() {
  if (typeof window === 'undefined') return
  try {
    const ctx = getCtx()
    if (ctx.state === 'suspended') {
      ctx.resume()
    }
  } catch {}
}

function playTone(freq: number, durationSec: number, volume = 0.3) {
  try {
    const ctx = getCtx()
    const osc = ctx.createOscillator()
    const gain = ctx.createGain()
    
    osc.connect(gain)
    gain.connect(ctx.destination)
    
    osc.frequency.setValueAtTime(freq, ctx.currentTime)
    osc.type = 'sine'
    
    gain.gain.setValueAtTime(0, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(volume, ctx.currentTime + 0.01)
    gain.gain.linearRampToValueAtTime(0, ctx.currentTime + durationSec)
    
    osc.start(ctx.currentTime)
    osc.stop(ctx.currentTime + durationSec)
  } catch {}
}

export function playBeep(countdown: number) {
  if (typeof window === 'undefined') return
  // countdown: 3=low, 2=mid, 1=high
  const freqs = { 3: 440, 2: 523, 1: 659 }
  const freq = freqs[countdown as keyof typeof freqs] ?? 440
  playTone(freq, 0.15)
}

export function playChime() {
  if (typeof window === 'undefined') return
  // Three ascending tones for finish
  const ctx = getCtx()
  const times = [0, 0.2, 0.4]
  const freqs = [659, 784, 1047] // E5, G5, C6
  
  times.forEach((t, i) => {
    setTimeout(() => playTone(freqs[i], 0.3, 0.4), t * 1000)
  })
}

