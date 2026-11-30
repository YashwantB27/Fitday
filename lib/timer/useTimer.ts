/**
 * React hook wrapping the Timer engine
 */
'use client'

import { useCallback, useEffect, useRef, useState } from 'react'
import { Timer, TimerState, TimerSnapshot } from './timer'
import { playBeep, playChime, unlockAudio } from '../audio/audio'

export interface UseTimerOptions {
  durationSec: number
  onFinish?: () => void
  autoStart?: boolean
  color?: 'emerald' | 'amber'
}

export interface UseTimerReturn {
  state: TimerState
  remainingSec: number
  elapsedSec: number
  progress: number // 0–1
  start: () => void
  pause: () => void
  resume: () => void
  adjust: (deltaSec: number) => void
  reset: () => void
}

export function useTimer({ durationSec, onFinish, autoStart, color = 'emerald' }: UseTimerOptions): UseTimerReturn {
  const [snapshot, setSnapshot] = useState<TimerSnapshot>({
    state: 'idle',
    durationSec,
    remainingSec: durationSec,
    elapsedSec: 0,
  })
  
  const timerRef = useRef<Timer | null>(null)
  const prevRemaining = useRef(durationSec)

  const getOrCreate = useCallback(() => {
    if (!timerRef.current) {
      timerRef.current = new Timer({
        durationSec,
        onTick: (remaining) => {
          // Beep at 3, 2, 1
          const floor = Math.floor(remaining)
          if (floor <= 3 && floor !== Math.floor(prevRemaining.current)) {
            playBeep(floor)
          }
          prevRemaining.current = remaining
          setSnapshot(timerRef.current!.snapshot)
        },
        onFinish: () => {
          playChime()
          if (typeof navigator !== 'undefined' && navigator.vibrate) {
            navigator.vibrate([200, 100, 200])
          }
          setSnapshot(timerRef.current!.snapshot)
          onFinish?.()
        },
        onStateChange: () => {
          setSnapshot(timerRef.current!.snapshot)
        },
      })
    }
    return timerRef.current
  }, [durationSec, onFinish])

  useEffect(() => {
    if (autoStart) {
      unlockAudio()
      getOrCreate().start()
    }
    return () => {
      timerRef.current?.reset()
    }
  // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const start = useCallback(() => {
    unlockAudio()
    getOrCreate().start()
  }, [getOrCreate])

  const pause = useCallback(() => timerRef.current?.pause(), [])
  const resume = useCallback(() => timerRef.current?.resume(), [])
  const adjust = useCallback((d: number) => timerRef.current?.adjust(d), [])
  const reset = useCallback(() => {
    timerRef.current?.reset()
    timerRef.current = null
    setSnapshot({ state: 'idle', durationSec, remainingSec: durationSec, elapsedSec: 0 })
    prevRemaining.current = durationSec
  }, [durationSec])

  return {
    state: snapshot.state,
    remainingSec: snapshot.remainingSec,
    elapsedSec: snapshot.elapsedSec,
    progress: 1 - snapshot.remainingSec / durationSec,
    start,
    pause,
    resume,
    adjust,
    reset,
  }
}

