'use client'

import { useEffect, useState } from 'react'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import { motion } from 'framer-motion'
import { Check, ChevronDown, ChevronRight, Coffee, Flame, Play, Sparkles, Timer, Video } from 'lucide-react'
import { apiFetch, queueOrFetchSetLog } from '@/lib/api'
import { useAppContext } from '@/components/shared/Providers'
import { cn, formatDuration, getGreeting, getLocalDateString } from '@/lib/utils'
import { estimateWorkoutStats, getEquipmentTag, getMuscleMeta } from '@/lib/exerciseMeta'
import { DemoExercise, ExerciseDemoModal } from '@/components/shared/ExerciseDemo'
import { PlayerPlanItem, PlayerSetLog, WorkoutPlayer } from '@/components/player/WorkoutPlayer'
import Link from 'next/link'

interface TodayResponse {
  date: string
  weekday: number
  hasPlan: boolean
  planId: string | null
  planName: string | null
  isRestDay: boolean
  planDayId: string | null
  items: PlayerPlanItem[]
  session: {
    id: string
    status: 'IN_PROGRESS' | 'COMPLETED' | 'ABANDONED'
    setLogs: PlayerSetLog[]
    totalActiveSec: number
  } | null
}

export default function TodayPage() {
  const qc = useQueryClient()
  const { showToast } = useAppContext()
  const [playerOpen, setPlayerOpen] = useState(false)
  const [doneCollapsed, setDoneCollapsed] = useState(true)
  const [quickTimerItem, setQuickTimerItem] = useState<PlayerPlanItem | null>(null)
  const [stretchItems, setStretchItems] = useState<PlayerPlanItem[] | null>(null)
  const [demoExercise, setDemoExercise] = useState<DemoExercise | null>(null)

  const [tz, setTz] = useState('UTC')
  const [localDate, setLocalDate] = useState('')
  const [greeting, setGreeting] = useState('Welcome')

  useEffect(() => {
    const resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    setTz(resolvedTz)
    setLocalDate(getLocalDateString(new Date(), resolvedTz))
    setGreeting(getGreeting())
  }, [])

  const { data, isLoading, error } = useQuery<TodayResponse>({
    queryKey: ['today', localDate],
    queryFn: () => apiFetch(`/api/today?date=${localDate}&tz=${encodeURIComponent(tz)}`),
    enabled: !!localDate,
  })

  const { data: stats } = useQuery<{ currentStreak: number }>({
    queryKey: ['stats', 'summary'],
    queryFn: () => apiFetch(`/api/stats/summary?tz=${encodeURIComponent(tz)}`),
  })

  const { data: settingsData } = useQuery<{ settings: { units: 'kg' | 'lb' } }>({
    queryKey: ['settings'],
    queryFn: () => apiFetch('/api/settings'),
  })
  const units = settingsData?.settings?.units ?? 'kg'

  const toggleSet = async (item: PlayerPlanItem, setNumber: number, currentlyDone: boolean) => {
    if (!data) return
    const nextDone = !currentlyDone

    if (typeof navigator !== 'undefined' && navigator.vibrate) {
      navigator.vibrate(20)
    }

    // Optimistic update
    qc.setQueryData<TodayResponse>(['today', localDate], (old) => {
      if (!old) return old
      const logs = [...(old.session?.setLogs ?? [])]
      const idx = logs.findIndex((l) => l.planItemId === item.id && l.setNumber === setNumber)
      if (idx >= 0) {
        logs[idx] = { ...logs[idx], completed: nextDone }
      } else {
        logs.push({ planItemId: item.id, setNumber, completed: nextDone })
      }
      return {
        ...old,
        session: {
          id: old.session?.id ?? 'optimistic',
          status: old.session?.status ?? 'IN_PROGRESS',
          totalActiveSec: old.session?.totalActiveSec ?? 0,
          setLogs: logs,
        },
      }
    })

    await queueOrFetchSetLog({
      sessionId: data.session?.id === 'optimistic' ? null : data.session?.id,
      date: data.date,
      planDayId: data.planDayId,
      planItemId: item.id,
      exerciseId: item.exerciseId,
      setNumber,
      completed: nextDone,
      repsDone: item.reps,
      weightUsed: item.weight,
      durationDoneSec: item.durationSec,
    })

    qc.invalidateQueries({ queryKey: ['today', localDate] })
    qc.invalidateQueries({ queryKey: ['stats', 'summary'] })
    showToast(nextDone ? `${item.exercise.name} · Set ${setNumber} done` : `Set ${setNumber} unchecked`)
  }

  if (!localDate || isLoading) {
    return (
      <div className="space-y-4 animate-pulse">
        <div className="h-16 rounded-2xl bg-[var(--surface)]" />
        <div className="h-24 rounded-2xl bg-[var(--surface)]" />
        <div className="h-24 rounded-2xl bg-[var(--surface)]" />
      </div>
    )
  }

  if (error) {
    return (
      <div className="p-6 rounded-2xl bg-red-500/10 text-red-500 text-sm">
        Failed to load today&apos;s workout. Please refresh.
      </div>
    )
  }

  if (!data?.hasPlan) {
    return (
      <div className="min-h-[70vh] flex flex-col items-center justify-center text-center space-y-5 px-2">
        <div className="w-16 h-16 rounded-2xl bg-purple-500/15 text-purple-500 flex items-center justify-center shadow-lg shadow-purple-500/15">
          <Sparkles className="w-8 h-8" />
        </div>
        <div className="space-y-2 max-w-sm">
          <h1 className="text-2xl font-bold tracking-tight">Build Your FitDay Plan</h1>
          <p className="text-sm text-[var(--muted)]">
            Tell us your height, weight, workout location (home or gym), and fitness goal for a personalized weekly schedule.
          </p>
        </div>
        <div className="w-full max-w-xs space-y-2.5 pt-2">
          <Link
            href="/personalize"
            className="w-full py-3.5 px-5 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white font-semibold text-sm flex items-center justify-center gap-2 min-h-[52px] transition-all shadow-lg shadow-purple-500/25"
          >
            Personalize My Plan
          </Link>
          <button
            onClick={async () => {
              await apiFetch('/api/plans', {
                method: 'POST',
                body: JSON.stringify({ name: 'Starter Plan', isActive: true, template: 'full_body' }),
              })
              qc.invalidateQueries({ queryKey: ['today'] })
              qc.invalidateQueries({ queryKey: ['plan'] })
            }}
            className="w-full py-3 px-5 rounded-2xl glass hover:bg-[var(--surface-hover)] text-sm font-medium min-h-[48px] transition-colors"
          >
            Quick Start (Balanced Template)
          </button>
        </div>
      </div>
    )
  }

  const setLogs = data.session?.setLogs ?? []
  const isSetDone = (itemId: string, setNum: number) =>
    setLogs.some((l) => l.planItemId === itemId && l.setNumber === setNum && l.completed)

  const totalItems = data.items.length
  const completedItems = data.items.filter((item) => {
    for (let s = 1; s <= item.sets; s++) {
      if (!isSetDone(item.id, s)) return false
    }
    return item.sets > 0
  })
  const pendingItems = data.items.filter((item) => !completedItems.includes(item))

  const doneCount = completedItems.length
  const progressPct = totalItems > 0 ? Math.round((doneCount / totalItems) * 100) : 0
  const hasStarted = setLogs.some((l) => l.completed) || data.session?.status === 'IN_PROGRESS'
  const allDone = data.session?.status === 'COMPLETED' || (totalItems > 0 && doneCount === totalItems)

  const formattedDate = new Date(`${data.date}T12:00:00`).toLocaleDateString(undefined, {
    weekday: 'long',
    month: 'short',
    day: 'numeric',
  })

  return (
    <div className="space-y-6">
      {/* Header */}
      <header className="flex items-center justify-between gap-4">
        <div>
          <p className="text-xs font-medium text-[var(--muted)] uppercase tracking-wider">{formattedDate}</p>
          <h1 className="text-2xl font-bold tracking-tight">{greeting}</h1>
          {data.planName && (
            <Link
              href="/personalize"
              className="inline-flex items-center gap-1.5 mt-1.5 px-2.5 py-1 rounded-full glass text-[11px] font-medium text-purple-600 dark:text-purple-300 hover:bg-[var(--surface-hover)] transition-colors"
            >
              <span>{data.planName}</span>
              <span className="text-[var(--muted)]">· Edit</span>
            </Link>
          )}
        </div>

        <div className="flex items-center gap-3">
          {/* Streak Pill */}
          <div className="flex items-center gap-1.5 px-3 py-1.5 rounded-full bg-amber-500/15 text-amber-600 dark:text-amber-400 font-semibold text-sm">
            <Flame className="w-4 h-4 fill-current" />
            <span className="tabular-nums">{stats?.currentStreak ?? 0}</span>
          </div>

          {/* Mini Progress Ring */}
          {!data.isRestDay && totalItems > 0 && (
            <div className="relative w-12 h-12 flex items-center justify-center">
              <svg className="w-12 h-12 -rotate-90" viewBox="0 0 48 48">
                <circle cx="24" cy="24" r="20" fill="none" stroke="var(--border)" strokeWidth="4" />
                <circle
                  cx="24"
                  cy="24"
                  r="20"
                  fill="none"
                  stroke="#8B5CF6"
                  strokeWidth="4"
                  strokeLinecap="round"
                  strokeDasharray={2 * Math.PI * 20}
                  strokeDashoffset={2 * Math.PI * 20 * (1 - progressPct / 100)}
                />
              </svg>
              <span className="absolute text-[11px] font-bold tabular-nums">
                {doneCount}/{totalItems}
              </span>
            </div>
          )}
        </div>
      </header>

      {/* Rest Day State */}
      {data.isRestDay ? (
        <div className="p-8 rounded-2xl glass text-center space-y-4">
          <div className="w-14 h-14 rounded-2xl bg-fuchsia-500/15 text-fuchsia-500 flex items-center justify-center mx-auto">
            <Coffee className="w-7 h-7" />
          </div>
          <div>
            <h2 className="text-xl font-bold">Rest day</h2>
            <p className="text-sm text-[var(--muted)] mt-1">
              Recovery is part of the plan. Your streak stays intact!
            </p>
            <div className="flex flex-wrap justify-center gap-2 mt-3 text-xs">
              <span className="px-2.5 py-1 rounded-full glass">💧 Hydrate</span>
              <span className="px-2.5 py-1 rounded-full glass">😴 7–9h Sleep</span>
              <span className="px-2.5 py-1 rounded-full glass">🧘 Light Mobility</span>
            </div>
          </div>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-2.5 pt-1">
            <button
              onClick={() =>
                setStretchItems([
                  {
                    id: 'stretch-hip',
                    exerciseId: 'stretch-hip',
                    sets: 2,
                    reps: null,
                    weight: null,
                    durationSec: 30,
                    restSec: 15,
                    notes: 'Each side, breathe steadily',
                    exercise: { id: 'stretch-hip', name: 'Hip Flexor Stretch', muscleGroup: 'flexibility', type: 'TIMED', instructions: 'Kneel on one knee and gently push hips forward.' },
                  },
                  {
                    id: 'stretch-ham',
                    exerciseId: 'stretch-ham',
                    sets: 2,
                    reps: null,
                    weight: null,
                    durationSec: 30,
                    restSec: 15,
                    notes: 'Keep back flat',
                    exercise: { id: 'stretch-ham', name: 'Hamstring Stretch', muscleGroup: 'flexibility', type: 'TIMED', instructions: 'Hinge forward toward toes keeping knees soft.' },
                  },
                  {
                    id: 'stretch-child',
                    exerciseId: 'stretch-child',
                    sets: 1,
                    reps: null,
                    weight: null,
                    durationSec: 60,
                    restSec: 0,
                    notes: 'Relax shoulders and breathe',
                    exercise: { id: 'stretch-child', name: "Child's Pose", muscleGroup: 'flexibility', type: 'TIMED', instructions: 'Sit back on heels and reach arms forward.' },
                  },
                ])
              }
              className="inline-flex items-center justify-center gap-2 px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 text-white text-sm font-semibold min-h-[48px] shadow-md shadow-purple-500/20"
            >
              <Play className="w-4 h-4 fill-current" /> Quick 5-Min Stretch
            </button>
            <Link
              href="/plan"
              className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[var(--surface-hover)] text-sm font-medium min-h-[48px]"
            >
              View Weekly Plan
            </Link>
          </div>
        </div>
      ) : totalItems === 0 ? (
        <div className="p-8 rounded-2xl glass text-center space-y-4">
          <h2 className="text-lg font-bold">No exercises scheduled today</h2>
          <p className="text-sm text-[var(--muted)]">Add exercises to today&apos;s plan to get started.</p>
          <Link
            href="/plan"
            className="inline-flex items-center justify-center px-5 py-3 rounded-xl bg-gradient-to-r from-purple-600 to-violet-600 text-white font-semibold min-h-[48px]"
          >
            Edit Plan
          </Link>
        </div>
      ) : (
        <>
          {/* Workout Summary Strip */}
          {(() => {
            const { estimatedMinutes, estimatedCalories } = estimateWorkoutStats(data.items)
            return (
              <div className="grid grid-cols-3 gap-2">
                <div className="p-2.5 rounded-xl glass text-center">
                  <div className="text-xs font-bold tabular-nums">⏱️ ~{estimatedMinutes}m</div>
                  <div className="text-[10px] text-[var(--muted)]">Est. Time</div>
                </div>
                <div className="p-2.5 rounded-xl glass text-center">
                  <div className="text-xs font-bold tabular-nums">🔥 ~{estimatedCalories}</div>
                  <div className="text-[10px] text-[var(--muted)]">Est. kcal</div>
                </div>
                <div className="p-2.5 rounded-xl glass text-center">
                  <div className="text-xs font-bold tabular-nums">💪 {doneCount}/{totalItems}</div>
                  <div className="text-[10px] text-[var(--muted)]">Exercises</div>
                </div>
              </div>
            )
          })()}

          {/* Primary CTA */}
          <div className="sticky top-3 z-20">
            <button
              onClick={() => setPlayerOpen(true)}
              className={cn(
                'w-full py-4 px-5 rounded-2xl font-semibold text-base flex items-center justify-center gap-2.5 shadow-lg transition-all min-h-[56px]',
                allDone
                  ? 'glass border-purple-500/50 text-purple-600 dark:text-purple-300'
                  : 'bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 text-white shadow-purple-500/25'
              )}
            >
              {allDone ? (
                <>
                  <Check className="w-5 h-5" /> Workout Complete · Review
                </>
              ) : hasStarted ? (
                <>
                  <Play className="w-5 h-5 fill-current" /> Resume Workout ({doneCount} of {totalItems} done)
                </>
              ) : (
                <>
                  <Play className="w-5 h-5 fill-current" /> Start Workout ({totalItems} exercises)
                </>
              )}
            </button>
          </div>

          {/* Pending Exercises */}
          <div className="space-y-3">
            {pendingItems.map((item) => {
              const muscle = getMuscleMeta(item.exercise.muscleGroup)
              const equip = getEquipmentTag(item.exercise.name)
              const doneSets = Array.from({ length: item.sets }, (_, i) => i + 1).filter((s) =>
                isSetDone(item.id, s)
              ).length
              return (
              <motion.div
                key={item.id}
                layout
                className="p-4 rounded-2xl glass space-y-3"
              >
                <div className="flex items-start justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex flex-wrap items-center gap-1.5">
                      <span className={cn('inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold border', muscle.badgeClass)}>
                        <span>{muscle.symbol}</span> {muscle.label}
                      </span>
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-medium bg-[var(--bg)]/70 border border-[var(--border)] text-[var(--muted)]">
                        <span>{equip.symbol}</span> {equip.label}
                      </span>
                    </div>
                    <div className="flex items-center gap-2">
                      <h3 className="font-semibold text-base">{item.exercise.name}</h3>
                      {item.exercise.type === 'TIMED' && (
                        <Timer className="w-4 h-4 text-purple-500" aria-label="Timed exercise" />
                      )}
                    </div>
                    <p className="text-xs text-[var(--muted)]">
                      {item.sets} sets ×{' '}
                      {item.exercise.type === 'TIMED'
                        ? formatDuration(item.durationSec ?? 30)
                        : `${item.reps ?? 10} reps${item.weight ? ` @ ${item.weight}${units}` : ''}`}
                      {doneSets > 0 && ` · ${doneSets}/${item.sets} done`}
                    </p>
                    {item.notes && (
                      <p className="text-xs text-[var(--muted)] italic mt-1">{item.notes}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <button
                      type="button"
                      onClick={() => setDemoExercise(item.exercise)}
                      aria-label={`Watch demo for ${item.exercise.name}`}
                      className="px-2.5 py-2 rounded-xl glass hover:bg-[var(--surface-hover)] text-xs font-medium flex items-center gap-1 min-h-[40px]"
                    >
                      <Video className="w-3.5 h-3.5 text-purple-500" /> Demo
                    </button>
                    {item.exercise.type === 'TIMED' && (
                      <button
                        onClick={() => setQuickTimerItem(item)}
                        className="px-3 py-2 rounded-xl bg-purple-500/15 text-purple-600 dark:text-purple-300 text-xs font-semibold flex items-center gap-1.5 min-h-[40px]"
                      >
                        <Play className="w-3.5 h-3.5 fill-current" /> Start
                      </button>
                    )}
                  </div>
                </div>

                {/* Set Checkboxes */}
                <div className="flex flex-wrap gap-2">
                  {Array.from({ length: item.sets }, (_, i) => i + 1).map((setNum) => {
                    const done = isSetDone(item.id, setNum)
                    return (
                      <button
                        key={setNum}
                        onClick={() => toggleSet(item, setNum, done)}
                        aria-label={`Set ${setNum} for ${item.exercise.name}`}
                        aria-pressed={done}
                        className={cn(
                          'min-w-[48px] min-h-[48px] px-3 rounded-xl border font-semibold text-sm flex items-center justify-center gap-1.5 transition-all',
                          done
                            ? 'bg-purple-600 border-purple-500 text-white shadow-sm shadow-purple-500/25'
                            : 'bg-[var(--bg)]/60 border-[var(--border)] text-[var(--muted)] hover:border-purple-500'
                        )}
                      >
                        {done ? <Check className="w-4 h-4" /> : <span>S{setNum}</span>}
                      </button>
                    )
                  })}
                </div>
              </motion.div>
              )
            })}
          </div>

          {/* Completed Section */}
          {completedItems.length > 0 && (
            <div className="space-y-2 pt-2">
              <button
                onClick={() => setDoneCollapsed(!doneCollapsed)}
                className="flex items-center gap-2 text-sm font-medium text-[var(--muted)] hover:text-[var(--fg)] py-2 min-h-[44px]"
              >
                {doneCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
                Done ({completedItems.length})
              </button>

              {!doneCollapsed && (
                <div className="space-y-2.5 opacity-70">
                  {completedItems.map((item) => (
                    <div
                      key={item.id}
                      className="p-4 rounded-2xl glass space-y-2"
                    >
                      <div className="flex items-center justify-between">
                        <span className="font-medium line-through">{item.exercise.name}</span>
                        <Check className="w-4 h-4 text-purple-500" />
                      </div>
                      <div className="flex flex-wrap gap-2">
                        {Array.from({ length: item.sets }, (_, i) => i + 1).map((setNum) => (
                          <button
                            key={setNum}
                            onClick={() => toggleSet(item, setNum, true)}
                            className="min-w-[44px] min-h-[44px] px-2.5 rounded-xl bg-purple-500/20 text-purple-600 dark:text-purple-300 text-xs font-semibold flex items-center justify-center"
                          >
                            <Check className="w-3.5 h-3.5" />
                          </button>
                        ))}
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </>
      )}

      {/* Guided Workout Player */}
      {playerOpen && data && (
        <WorkoutPlayer
          date={data.date}
          sessionId={data.session?.id ?? null}
          planDayId={data.planDayId}
          items={data.items}
          initialSetLogs={setLogs}
          units={units}
          onClose={() => {
            setPlayerOpen(false)
            qc.invalidateQueries({ queryKey: ['today'] })
          }}
          onComplete={() => {
            setPlayerOpen(false)
            qc.invalidateQueries({ queryKey: ['today'] })
            qc.invalidateQueries({ queryKey: ['stats'] })
          }}
        />
      )}

      {/* Quick Timer Modal for single timed exercise */}
      {quickTimerItem && (
        <WorkoutPlayer
          date={data.date}
          sessionId={data.session?.id ?? null}
          planDayId={data.planDayId}
          items={[quickTimerItem]}
          initialSetLogs={setLogs.filter((l) => l.planItemId === quickTimerItem.id)}
          units={units}
          onClose={() => {
            setQuickTimerItem(null)
            qc.invalidateQueries({ queryKey: ['today'] })
          }}
          onComplete={() => {
            setQuickTimerItem(null)
            qc.invalidateQueries({ queryKey: ['today'] })
            qc.invalidateQueries({ queryKey: ['stats'] })
          }}
        />
      )}
      {/* Quick Stretch Player on Rest Day */}
      {stretchItems && (
        <WorkoutPlayer
          date={data.date}
          sessionId={null}
          planDayId={null}
          items={stretchItems}
          initialSetLogs={[]}
          units={units}
          onClose={() => setStretchItems(null)}
          onComplete={() => {
            setStretchItems(null)
            showToast('Quick stretch complete!')
          }}
        />
      )}
      {demoExercise && (
        <ExerciseDemoModal exercise={demoExercise} onClose={() => setDemoExercise(null)} />
      )}
    </div>
  )
}

