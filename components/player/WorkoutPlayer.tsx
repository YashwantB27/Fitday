'use client'

import { useEffect, useState } from 'react'
import { motion, AnimatePresence } from 'framer-motion'
import { Check, ChevronDown, ChevronLeft, ChevronRight, Pause, Play, RotateCcw, SkipForward, Trophy, Video, X } from 'lucide-react'
import confetti from 'canvas-confetti'
import { useTimer } from '@/lib/timer/useTimer'
import { cn, formatClock } from '@/lib/utils'
import { getEquipmentTag, getMuscleMeta } from '@/lib/exerciseMeta'
import { ExerciseDemoCard } from '@/components/shared/ExerciseDemo'
import { apiFetch, queueOrFetchSetLog } from '@/lib/api'

export interface PlayerPlanItem {
  id: string
  exerciseId: string
  sets: number
  reps: number | null
  weight: number | null
  durationSec: number | null
  restSec: number
  notes: string | null
  exercise: {
    id: string
    name: string
    type: 'REPS' | 'TIMED'
    muscleGroup: string
    instructions: string | null
  }
}

export interface PlayerSetLog {
  planItemId: string
  setNumber: number
  completed: boolean
}

interface WorkoutPlayerProps {
  date: string
  sessionId: string | null
  planDayId: string | null
  items: PlayerPlanItem[]
  initialSetLogs: PlayerSetLog[]
  units?: 'kg' | 'lb'
  onClose: () => void
  onComplete: () => void
}

type PlayerStep =
  | { kind: 'EXERCISE'; itemIdx: number; setNum: number }
  | { kind: 'REST'; nextItemIdx: number; nextSetNum: number; durationSec: number }
  | { kind: 'FINISH' }

function CircularTimer({
  durationSec,
  remainingSec,
  color = 'purple',
}: {
  durationSec: number
  remainingSec: number
  color?: 'purple' | 'amber'
}) {
  const radius = 110
  const circumference = 2 * Math.PI * radius
  const progress = durationSec > 0 ? Math.max(0, Math.min(1, remainingSec / durationSec)) : 0
  const strokeDashoffset = circumference * (1 - progress)

  const isFinalCountdown = remainingSec > 0 && remainingSec <= 3

  return (
    <div className={cn('relative flex items-center justify-center w-64 h-64 mx-auto transition-transform', isFinalCountdown && 'scale-105 animate-pulse')}>
      <svg className="w-full h-full -rotate-90" viewBox="0 0 256 256">
        <circle
          cx="128"
          cy="128"
          r={radius}
          fill="none"
          stroke="var(--border)"
          strokeWidth="12"
        />
        <circle
          cx="128"
          cy="128"
          r={radius}
          fill="none"
          stroke={color === 'amber' ? '#F59E0B' : '#8B5CF6'}
          strokeWidth="12"
          strokeLinecap="round"
          strokeDasharray={circumference}
          strokeDashoffset={strokeDashoffset}
          className="transition-[stroke-dashoffset] duration-100"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">
        <span
          className="text-6xl font-bold tabular-nums tracking-tight"
          aria-live="polite"
        >
          {formatClock(remainingSec)}
        </span>
      </div>
    </div>
  )
}

function TimedExerciseControls({
  durationSec,
  onDone,
}: {
  durationSec: number
  onDone: (elapsedSec: number) => void
}) {
  const timer = useTimer({
    durationSec,
    autoStart: false,
    onFinish: () => onDone(durationSec),
  })

  // Keep screen awake while running
  useEffect(() => {
    let wakeLock: { release: () => Promise<void> } | null = null
    if (timer.state === 'running' && 'wakeLock' in navigator) {
      (navigator as unknown as { wakeLock: { request: (t: string) => Promise<{ release: () => Promise<void> }> } }).wakeLock
        .request('screen')
        .then((wl) => {
          wakeLock = wl
        })
        .catch(() => {})
    }
    return () => {
      wakeLock?.release().catch(() => {})
    }
  }, [timer.state])

  return (
    <div className="space-y-6 w-full">
      <CircularTimer durationSec={durationSec} remainingSec={timer.remainingSec} color="purple" />
      <div className="flex items-center justify-center gap-3">
        {timer.state === 'idle' && (
          <button
            onClick={timer.start}
            className="px-8 py-4 rounded-2xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-lg flex items-center gap-2 min-h-[56px]"
          >
            <Play className="w-5 h-5 fill-current" /> Start Timer
          </button>
        )}
        {timer.state === 'running' && (
          <button
            onClick={timer.pause}
            className="px-8 py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-lg flex items-center gap-2 min-h-[56px]"
          >
            <Pause className="w-5 h-5" /> Pause
          </button>
        )}
        {timer.state === 'paused' && (
          <>
            <button
              onClick={timer.resume}
              className="px-7 py-4 rounded-2xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-lg flex items-center gap-2 min-h-[56px]"
            >
              <Play className="w-5 h-5 fill-current" /> Resume
            </button>
            <button
              onClick={() => onDone(Math.round(timer.elapsedSec))}
              className="px-5 py-4 rounded-2xl glass font-semibold min-h-[56px]"
            >
              Mark Done
            </button>
          </>
        )}
      </div>
    </div>
  )
}

function RestScreen({
  durationSec,
  nextLabel,
  onSkip,
}: {
  durationSec: number
  nextLabel: string
  onSkip: () => void
}) {
  const timer = useTimer({
    durationSec,
    autoStart: true,
    color: 'amber',
    onFinish: onSkip,
  })

  return (
    <div className="flex flex-col items-center justify-between flex-1 py-6 w-full">
      <div className="text-center space-y-1">
        <span className="text-xs font-semibold uppercase tracking-widest text-amber-500">Rest</span>
        <h2 className="text-xl font-bold">Next up: {nextLabel}</h2>
      </div>

      <CircularTimer durationSec={durationSec} remainingSec={timer.remainingSec} color="amber" />

      <div className="w-full max-w-sm space-y-3">
        <div className="flex justify-center gap-3">
          <button
            onClick={() => timer.adjust(-15)}
            className="px-5 py-3 rounded-xl glass font-medium min-h-[48px]"
          >
            -15s
          </button>
          <button
            onClick={timer.state === 'paused' ? timer.resume : timer.pause}
            className="px-5 py-3 rounded-xl glass font-medium min-h-[48px]"
          >
            {timer.state === 'paused' ? 'Resume' : 'Pause'}
          </button>
          <button
            onClick={() => timer.adjust(15)}
            className="px-5 py-3 rounded-xl glass font-medium min-h-[48px]"
          >
            +15s
          </button>
        </div>
        <button
          onClick={onSkip}
          className="w-full py-4 rounded-2xl bg-amber-500 hover:bg-amber-600 text-white font-semibold text-lg min-h-[56px]"
        >
          Skip Rest
        </button>
      </div>
    </div>
  )
}

export function WorkoutPlayer({
  date,
  sessionId: initialSessionId,
  planDayId,
  items,
  initialSetLogs,
  units = 'kg',
  onClose,
  onComplete,
}: WorkoutPlayerProps) {
  const [sessionId, setSessionId] = useState<string | null>(initialSessionId)
  const [startedAt] = useState(() => Date.now())
  const [setsCompleted, setSetsCompleted] = useState(() => initialSetLogs.filter((s) => s.completed).length)
  const [rating, setRating] = useState<number | null>(null)
  const [showExitConfirm, setShowExitConfirm] = useState(false)
  const [showDemo, setShowDemo] = useState(false)

  // Find first uncompleted set
  const [step, setStep] = useState<PlayerStep>(() => {
    for (let i = 0; i < items.length; i++) {
      for (let s = 1; s <= items[i].sets; s++) {
        const done = initialSetLogs.some((l) => l.planItemId === items[i].id && l.setNumber === s && l.completed)
        if (!done) return { kind: 'EXERCISE', itemIdx: i, setNum: s }
      }
    }
    return { kind: 'EXERCISE', itemIdx: 0, setNum: 1 }
  })

  useEffect(() => {
    if (!sessionId && navigator.onLine) {
      apiFetch<{ session: { id: string } }>('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({ date, planDayId }),
      })
        .then((res) => setSessionId(res.session.id))
        .catch(() => {})
    }
  }, [sessionId, date, planDayId])

  const advanceFrom = (itemIdx: number, setNum: number, skipRest = false) => {
    const currentItem = items[itemIdx]
    const hasMoreSets = setNum < currentItem.sets
    const hasMoreItems = itemIdx + 1 < items.length

    if (!hasMoreSets && !hasMoreItems) {
      finishWorkout()
      return
    }

    const nextItemIdx = hasMoreSets ? itemIdx : itemIdx + 1
    const nextSetNum = hasMoreSets ? setNum + 1 : 1

    if (!skipRest && currentItem.restSec > 0) {
      setStep({
        kind: 'REST',
        nextItemIdx,
        nextSetNum,
        durationSec: currentItem.restSec,
      })
    } else {
      setStep({ kind: 'EXERCISE', itemIdx: nextItemIdx, setNum: nextSetNum })
    }
  }

  const completeCurrentSet = async (durationDoneSec?: number) => {
    if (step.kind !== 'EXERCISE') return
    const item = items[step.itemIdx]
    setSetsCompleted((c) => c + 1)

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(30)
    }

    if (!item.id.startsWith('stretch-')) {
      queueOrFetchSetLog({
        sessionId,
        date,
        planDayId,
        planItemId: item.id,
        exerciseId: item.exerciseId,
        setNumber: step.setNum,
        completed: true,
        repsDone: item.reps,
        weightUsed: item.weight,
        durationDoneSec: durationDoneSec ?? item.durationSec,
      }).catch(() => {})
    }

    advanceFrom(step.itemIdx, step.setNum)
  }

  const finishWorkout = async () => {
    setStep({ kind: 'FINISH' })
    confetti({ particleCount: 80, spread: 70, origin: { y: 0.6 } })
    const totalActiveSec = Math.max(1, Math.round((Date.now() - startedAt) / 1000))
    if (sessionId && navigator.onLine) {
      await apiFetch(`/api/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ status: 'COMPLETED', totalActiveSec }),
      }).catch(() => {})
    }
  }

  const saveRatingAndClose = async (selectedRating: number) => {
    setRating(selectedRating)
    if (sessionId && navigator.onLine) {
      await apiFetch(`/api/sessions/${sessionId}`, {
        method: 'PATCH',
        body: JSON.stringify({ rating: selectedRating }),
      }).catch(() => {})
    }
    onComplete()
  }

  const goPrevious = () => {
    if (step.kind === 'REST') {
      setStep({ kind: 'EXERCISE', itemIdx: step.nextItemIdx, setNum: Math.max(1, step.nextSetNum - 1) })
      return
    }
    if (step.kind === 'EXERCISE') {
      if (step.setNum > 1) {
        setStep({ kind: 'EXERCISE', itemIdx: step.itemIdx, setNum: step.setNum - 1 })
      } else if (step.itemIdx > 0) {
        const prevItem = items[step.itemIdx - 1]
        setStep({ kind: 'EXERCISE', itemIdx: step.itemIdx - 1, setNum: prevItem.sets })
      }
    }
  }

  return (
    <div className="fixed inset-0 z-50 bg-[var(--bg)] text-[var(--fg)] flex flex-col">
      {/* Top Bar */}
      <header className="flex items-center justify-between px-4 py-3 border-b border-[var(--border)]">
        <button
          onClick={() => (step.kind === 'FINISH' ? onComplete() : setShowExitConfirm(true))}
          aria-label="Exit workout player"
          className="p-2.5 rounded-xl hover:bg-[var(--surface-hover)] min-w-[44px] min-h-[44px] flex items-center justify-center"
        >
          <X className="w-5 h-5" />
        </button>

        {step.kind === 'EXERCISE' && (
          <div className="text-center">
            <div className="text-xs font-medium text-[var(--muted)]">
              Exercise {step.itemIdx + 1}/{items.length} · Set {step.setNum}/{items[step.itemIdx].sets}
            </div>
          </div>
        )}

        {step.kind === 'REST' && (
          <div className="text-xs font-medium text-amber-500">Rest Period</div>
        )}

        {step.kind === 'FINISH' && (
          <div className="text-xs font-medium text-purple-500">Completed</div>
        )}

        <div className="w-11" />
      </header>

      {/* Body */}
      <div className="flex-1 flex flex-col max-w-lg w-full mx-auto px-5 py-6 overflow-y-auto">
        {step.kind === 'EXERCISE' && (
          <div className="flex-1 flex flex-col justify-between items-center text-center">
            <div className="space-y-2 mt-2">
              {(() => {
                const muscle = getMuscleMeta(items[step.itemIdx].exercise.muscleGroup)
                const equip = getEquipmentTag(items[step.itemIdx].exercise.name)
                return (
                  <div className="flex items-center justify-center gap-2">
                    <span className={cn('inline-flex items-center gap-1 px-3 py-1 rounded-full text-xs font-semibold border', muscle.badgeClass)}>
                      <span>{muscle.symbol}</span> {muscle.label}
                    </span>
                    <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-xs font-medium glass text-[var(--muted)]">
                      <span>{equip.symbol}</span> {equip.label}
                    </span>
                  </div>
                )
              })()}
              <h1 className="text-3xl font-bold tracking-tight">
                {items[step.itemIdx].exercise.name}
              </h1>
              {items[step.itemIdx].notes && (
                <p className="text-sm text-[var(--muted)]">{items[step.itemIdx].notes}</p>
              )}
              <button
                type="button"
                onClick={() => setShowDemo(!showDemo)}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full glass text-xs font-medium text-purple-600 dark:text-purple-300"
              >
                <Video className="w-3.5 h-3.5" /> {showDemo ? 'Hide Form Demo' : 'Watch Form Demo'}
              </button>
            </div>

            {showDemo && (
              <div className="w-full my-3 text-left">
                <ExerciseDemoCard exercise={items[step.itemIdx].exercise} compact />
              </div>
            )}

            <div className="my-6 w-full">
              {items[step.itemIdx].exercise.type === 'TIMED' ? (
                <TimedExerciseControls
                  key={`${step.itemIdx}-${step.setNum}`}
                  durationSec={items[step.itemIdx].durationSec || 30}
                  onDone={(elapsed) => completeCurrentSet(elapsed)}
                />
              ) : (
                <div className="space-y-3 py-8">
                  <div className="text-7xl font-bold tabular-nums tracking-tight text-purple-500">
                    {items[step.itemIdx].reps ?? 10}
                  </div>
                  <div className="text-lg font-medium text-[var(--muted)]">
                    reps {items[step.itemIdx].weight ? `· ${items[step.itemIdx].weight} ${units}` : ''}
                  </div>
                  {items[step.itemIdx].exercise.instructions && (
                    <p className="text-sm text-[var(--muted)] max-w-xs mx-auto pt-4">
                      {items[step.itemIdx].exercise.instructions}
                    </p>
                  )}
                </div>
              )}
            </div>

            <div className="w-full space-y-3">
              {items[step.itemIdx].exercise.type === 'REPS' && (
                <button
                  onClick={() => completeCurrentSet()}
                  className="w-full py-4 rounded-2xl bg-purple-500 hover:bg-purple-600 text-white font-semibold text-lg flex items-center justify-center gap-2 min-h-[56px] shadow-sm"
                >
                  <Check className="w-5 h-5" /> Complete Set {step.setNum}
                </button>
              )}

              <div className="flex justify-between gap-3">
                <button
                  onClick={goPrevious}
                  disabled={step.itemIdx === 0 && step.setNum === 1}
                  className="flex-1 py-3 rounded-xl glass text-sm font-medium disabled:opacity-40 flex items-center justify-center gap-1 min-h-[48px]"
                >
                  <ChevronLeft className="w-4 h-4" /> Previous
                </button>
                <button
                  onClick={() => advanceFrom(step.itemIdx, step.setNum, true)}
                  className="flex-1 py-3 rounded-xl glass text-sm font-medium flex items-center justify-center gap-1 min-h-[48px]"
                >
                  Skip <SkipForward className="w-4 h-4" />
                </button>
              </div>

              {/* Up Next Preview */}
              {(step.setNum < items[step.itemIdx].sets || step.itemIdx + 1 < items.length) && (
                <p className="text-xs text-[var(--muted)] pt-1">
                  Up next:{' '}
                  <span className="font-medium text-[var(--fg)]">
                    {step.setNum < items[step.itemIdx].sets
                      ? `${items[step.itemIdx].exercise.name} · Set ${step.setNum + 1}`
                      : `${items[step.itemIdx + 1].exercise.name} (${items[step.itemIdx + 1].sets} sets)`}
                  </span>
                </p>
              )}
            </div>
          </div>
        )}

        {step.kind === 'REST' && (
          <RestScreen
            key={`${step.nextItemIdx}-${step.nextSetNum}`}
            durationSec={step.durationSec}
            nextLabel={`${items[step.nextItemIdx].exercise.name}, Set ${step.nextSetNum}`}
            onSkip={() => setStep({ kind: 'EXERCISE', itemIdx: step.nextItemIdx, setNum: step.nextSetNum })}
          />
        )}

        {step.kind === 'FINISH' && (
          <motion.div
            initial={{ opacity: 0, scale: 0.96 }}
            animate={{ opacity: 1, scale: 1 }}
            className="flex-1 flex flex-col items-center justify-center text-center space-y-6"
          >
            <div className="w-20 h-20 rounded-full bg-purple-500/15 text-purple-500 flex items-center justify-center">
              <Trophy className="w-10 h-10" />
            </div>
            <div>
              <h1 className="text-3xl font-bold">Workout Complete!</h1>
              <p className="text-[var(--muted)] mt-1">Great job showing up today.</p>
            </div>

            <div className="grid grid-cols-3 gap-2.5 w-full max-w-sm">
              <div className="p-3.5 rounded-2xl glass">
                <div className="text-xl font-bold tabular-nums">✅ {setsCompleted}</div>
                <div className="text-[11px] text-[var(--muted)]">Sets Done</div>
              </div>
              <div className="p-3.5 rounded-2xl glass">
                <div className="text-xl font-bold tabular-nums">
                  ⏱️ {formatClock(Math.max(1, Math.round((Date.now() - startedAt) / 1000)))}
                </div>
                <div className="text-[11px] text-[var(--muted)]">Total Time</div>
              </div>
              <div className="p-3.5 rounded-2xl glass">
                <div className="text-xl font-bold tabular-nums">🔥 ~{Math.max(10, setsCompleted * 9)}</div>
                <div className="text-[11px] text-[var(--muted)]">Est. kcal</div>
              </div>
            </div>

            <div className="space-y-2">
              <p className="text-sm font-medium">How did it feel?</p>
              <div className="flex gap-2 justify-center">
                {[
                  { val: 1, emoji: '😫' },
                  { val: 2, emoji: '😕' },
                  { val: 3, emoji: '🙂' },
                  { val: 4, emoji: '😄' },
                  { val: 5, emoji: '🤩' },
                ].map((r) => (
                  <button
                    key={r.val}
                    onClick={() => saveRatingAndClose(r.val)}
                    aria-label={`Rate ${r.val} out of 5`}
                    className={`w-12 h-12 rounded-xl border text-xl flex items-center justify-center transition-all ${
                      rating === r.val
                        ? 'bg-purple-500 text-white border-purple-500 scale-110 shadow-md shadow-purple-500/30'
                        : 'glass hover:border-purple-500'
                    }`}
                  >
                    {r.emoji}
                  </button>
                ))}
              </div>
            </div>

            <button
              onClick={onComplete}
              className="w-full max-w-xs py-4 rounded-2xl bg-purple-500 hover:bg-purple-600 text-white font-semibold min-h-[52px]"
            >
              Done
            </button>
          </motion.div>
        )}
      </div>

      {/* Exit Confirm Modal */}
      <AnimatePresence>
        {showExitConfirm && (
          <div className="fixed inset-0 z-50 bg-black/50 flex items-center justify-center p-4">
            <div className="glass rounded-2xl p-5 max-w-sm w-full space-y-4">
              <h2 className="text-lg font-bold">Exit workout?</h2>
              <p className="text-sm text-[var(--muted)]">
                Your completed sets are saved. You can resume anytime from the Today screen.
              </p>
              <div className="flex gap-3">
                <button
                  onClick={() => setShowExitConfirm(false)}
                  className="flex-1 py-3 rounded-xl border border-[var(--border)] font-medium min-h-[48px]"
                >
                  Keep Going
                </button>
                <button
                  onClick={onClose}
                  className="flex-1 py-3 rounded-xl bg-purple-500 text-white font-semibold min-h-[48px]"
                >
                  Save & Exit
                </button>
              </div>
            </div>
          </div>
        )}
      </AnimatePresence>
    </div>
  )
}

