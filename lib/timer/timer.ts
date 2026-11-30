/**
 * Timer Engine — framework-agnostic, timestamp-based
 * State machine: idle -> running -> paused -> finished
 */

export type TimerState = 'idle' | 'running' | 'paused' | 'finished'

export interface TimerConfig {
  durationSec: number
  onTick?: (remaining: number) => void
  onFinish?: () => void
  onStateChange?: (state: TimerState) => void
}

export interface TimerSnapshot {
  state: TimerState
  durationSec: number
  remainingSec: number
  elapsedSec: number
}

export class Timer {
  private state: TimerState = 'idle'
  private durationMs: number
  private startTimestamp: number | null = null
  private accumulatedPausedMs = 0
  private pauseStartTimestamp: number | null = null
  private rafId: number | null = null
  private config: TimerConfig

  constructor(config: TimerConfig) {
    this.config = config
    this.durationMs = config.durationSec * 1000
  }

  get snapshot(): TimerSnapshot {
    const remaining = this.getRemainingSec()
    return {
      state: this.state,
      durationSec: this.config.durationSec,
      remainingSec: remaining,
      elapsedSec: this.config.durationSec - remaining,
    }
  }

  private getRemainingSec(): number {
    if (this.state === 'idle') return this.config.durationSec
    if (this.state === 'finished') return 0

    const now = Date.now()
    const pausedMs = this.state === 'paused'
      ? this.accumulatedPausedMs + (now - (this.pauseStartTimestamp ?? now))
      : this.accumulatedPausedMs

    const elapsed = now - (this.startTimestamp ?? now) - pausedMs
    const remaining = Math.max(0, this.durationMs - elapsed)
    return remaining / 1000
  }

  start(): void {
    if (this.state === 'running') return
    if (this.state === 'finished') return

    this.startTimestamp = Date.now()
    this.accumulatedPausedMs = 0
    this.pauseStartTimestamp = null
    this.setState('running')
    this.tick()
  }

  pause(): void {
    if (this.state !== 'running') return
    this.pauseStartTimestamp = Date.now()
    this.setState('paused')
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
  }

  resume(): void {
    if (this.state !== 'paused') return
    if (this.pauseStartTimestamp !== null) {
      this.accumulatedPausedMs += Date.now() - this.pauseStartTimestamp
      this.pauseStartTimestamp = null
    }
    this.setState('running')
    this.tick()
  }

  adjust(deltaSec: number): void {
    if (this.state === 'idle' || this.state === 'finished') return
    // Adjust accumulated paused time to shift remaining time
    this.accumulatedPausedMs += deltaSec * 1000
    // Clamp: can't have negative remaining or more than max
    const remaining = this.getRemainingSec()
    if (remaining <= 0 && deltaSec < 0) {
      this.finish()
    }
  }

  reset(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.state = 'idle'
    this.startTimestamp = null
    this.accumulatedPausedMs = 0
    this.pauseStartTimestamp = null
  }

  private setState(state: TimerState): void {
    this.state = state
    this.config.onStateChange?.(state)
  }

  private finish(): void {
    if (this.rafId !== null) {
      cancelAnimationFrame(this.rafId)
      this.rafId = null
    }
    this.setState('finished')
    this.config.onFinish?.()
  }

  private tick = (): void => {
    if (this.state !== 'running') return

    const remaining = this.getRemainingSec()
    this.config.onTick?.(remaining)

    if (remaining <= 0) {
      this.finish()
      return
    }

    this.rafId = requestAnimationFrame(this.tick)
  }
}

// Pure functions for use outside browser (Node/tests)
export function deriveRemaining(
  durationSec: number,
  startTimestamp: number,
  accumulatedPausedMs: number,
  now = Date.now()
): number {
  const elapsed = now - startTimestamp - accumulatedPausedMs
  return Math.max(0, durationSec - elapsed / 1000)
}

