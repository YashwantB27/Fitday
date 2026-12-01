'use client'

import { useEffect, useState } from 'react'
import { useQuery } from '@tanstack/react-query'
import { Award, Clock, Flame, TrendingUp } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { cn, formatDuration, getLocalDateString } from '@/lib/utils'

interface SummaryStats {
  currentStreak: number
  longestStreak: number
  weeklyCompletionPct: number
  totalWorkoutSec: number
  totalSessionsCompleted: number
  totalSetsCompleted: number
}

interface CalendarDay {
  date: string
  status: string
  setsCompleted: number
}

export default function HistoryPage() {
  const [tz, setTz] = useState('UTC')
  const [todayStr, setTodayStr] = useState('')
  const [selectedExId, setSelectedExId] = useState('')

  useEffect(() => {
    const resolvedTz = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC'
    setTz(resolvedTz)
    setTodayStr(getLocalDateString(new Date(), resolvedTz))
  }, [])

  const { data: summary, isLoading } = useQuery<SummaryStats>({
    queryKey: ['stats', 'summary', tz],
    queryFn: () => apiFetch(`/api/stats/summary?tz=${encodeURIComponent(tz)}`),
    enabled: !!todayStr,
  })

  // Last 84 days (12 weeks)
  const fromDate = todayStr
    ? (() => {
        const [y, m, d] = todayStr.split('-').map(Number)
        return new Date(Date.UTC(y, m - 1, d - 83)).toISOString().slice(0, 10)
      })()
    : ''

  const { data: calendar } = useQuery<{ days: CalendarDay[] }>({
    queryKey: ['stats', 'calendar', fromDate, todayStr],
    queryFn: () => apiFetch(`/api/stats/calendar?from=${fromDate}&to=${todayStr}`),
    enabled: !!todayStr && !!fromDate,
  })

  const { data: exercisesData } = useQuery<{ exercises: { id: string; name: string }[] }>({
    queryKey: ['exercises'],
    queryFn: () => apiFetch('/api/exercises'),
  })

  const { data: exProgress } = useQuery<{
    progress: { date: string; maxWeight: number; totalReps: number; maxDuration: number }[]
  }>({
    queryKey: ['stats', 'exercise', selectedExId],
    queryFn: () => apiFetch(`/api/stats/exercise/${selectedExId}`),
    enabled: !!selectedExId,
  })

  const dayMap = new Map((calendar?.days ?? []).map((d) => [d.date, d]))
  const heatmapCells = todayStr
    ? Array.from({ length: 84 }, (_, idx) => {
        const [y, m, d] = todayStr.split('-').map(Number)
        const dt = new Date(Date.UTC(y, m - 1, d - (83 - idx))).toISOString().slice(0, 10)
        return { date: dt, entry: dayMap.get(dt) }
      })
    : []

  if (!todayStr || isLoading) {
    return <div className="h-64 rounded-2xl bg-[var(--surface)] animate-pulse" />
  }

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">History & Stats</h1>
        <p className="text-xs text-[var(--muted)]">Your consistency and training progress</p>
      </div>

      {/* Stat Cards */}
      <div className="grid grid-cols-2 gap-3">
        <div className="p-4 rounded-2xl glass">
          <div className="flex items-center gap-2 text-fuchsia-500 dark:text-fuchsia-400 text-xs font-semibold">
            <Flame className="w-4 h-4 fill-current" /> 🔥 Current Streak
          </div>
          <div className="text-3xl font-bold tabular-nums mt-1">{summary?.currentStreak ?? 0}d</div>
          <div className="text-xs text-[var(--muted)]">🏆 Best: {summary?.longestStreak ?? 0}d</div>
        </div>

        <div className="p-4 rounded-2xl glass">
          <div className="flex items-center gap-2 text-purple-500 dark:text-purple-400 text-xs font-semibold">
            <TrendingUp className="w-4 h-4" /> ⚡ Weekly Rate
          </div>
          <div className="text-3xl font-bold tabular-nums mt-1">{summary?.weeklyCompletionPct ?? 0}%</div>
          <div className="text-xs text-[var(--muted)]">✅ {summary?.totalSetsCompleted ?? 0} sets total</div>
        </div>

        <div className="p-4 rounded-2xl glass">
          <div className="flex items-center gap-2 text-purple-500 dark:text-purple-400 text-xs font-semibold">
            <Clock className="w-4 h-4" /> ⏱️ Active Time
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">
            {formatDuration(summary?.totalWorkoutSec ?? 0)}
          </div>
        </div>

        <div className="p-4 rounded-2xl glass">
          <div className="flex items-center gap-2 text-purple-500 dark:text-purple-400 text-xs font-semibold">
            <Award className="w-4 h-4" /> 💪 Workouts
          </div>
          <div className="text-2xl font-bold tabular-nums mt-1">{summary?.totalSessionsCompleted ?? 0}</div>
        </div>
      </div>

      {/* 12-Week Calendar Heatmap */}
      <div className="p-4 rounded-2xl glass space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Last 12 Weeks</h2>
          <div className="flex items-center gap-1 text-[10px] text-[var(--muted)]">
            <span>Less</span>
            <span className="w-2.5 h-2.5 rounded-sm bg-[var(--bg)]/60 border border-[var(--border)]" />
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-500/40" />
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-500/75" />
            <span className="w-2.5 h-2.5 rounded-sm bg-purple-500" />
            <span>More</span>
          </div>
        </div>
        <div className="grid grid-cols-12 gap-1.5">
          {heatmapCells.map((cell) => {
            const count = cell.entry?.setsCompleted ?? 0
            return (
              <div
                key={cell.date}
                title={`${cell.date}: ${count} sets`}
                className={cn(
                  'aspect-square rounded-md transition-colors',
                  count === 0
                    ? 'bg-[var(--bg)]/60 border border-[var(--border)]'
                    : count < 5
                    ? 'bg-purple-500/40'
                    : count < 10
                    ? 'bg-purple-500/75'
                    : 'bg-purple-500'
                )}
              />
            )
          })}
        </div>
      </div>

      {/* Per-Exercise Progress */}
      <div className="p-4 rounded-2xl glass space-y-3">
        <h2 className="text-sm font-semibold">Exercise Progress</h2>
        <select
          value={selectedExId}
          onChange={(e) => setSelectedExId(e.target.value)}
          className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)]/60 border border-[var(--border)] text-sm"
        >
          <option value="">Select an exercise...</option>
          {(exercisesData?.exercises ?? []).map((ex) => (
            <option key={ex.id} value={ex.id}>{ex.name}</option>
          ))}
        </select>

        {selectedExId && (exProgress?.progress?.length ?? 0) === 0 && (
          <p className="text-xs text-[var(--muted)] py-2">No logged sets for this exercise yet.</p>
        )}

        {exProgress?.progress && exProgress.progress.length > 0 && (
          <div className="space-y-3 pt-1">
            {/* Mini Bar Chart */}
            {(() => {
              const items = exProgress.progress.slice(-12)
              const vals = items.map((p) => (p.maxWeight > 0 ? p.maxWeight : p.totalReps > 0 ? p.totalReps : p.maxDuration))
              const maxVal = Math.max(1, ...vals)
              return (
                <div className="flex items-end gap-1.5 h-20 px-2 pt-2 pb-1 rounded-xl bg-[var(--bg)]/60 border border-[var(--border)]">
                  {items.map((p, idx) => {
                    const pct = Math.max(12, Math.round((vals[idx] / maxVal) * 100))
                    return (
                      <div key={p.date} className="flex-1 flex flex-col items-center justify-end h-full" title={`${p.date}: ${vals[idx]}`}>
                        <div
                          className="w-full max-w-[20px] rounded-t-md bg-gradient-to-t from-purple-600 to-fuchsia-400 transition-all"
                          style={{ height: `${pct}%` }}
                        />
                      </div>
                    )
                  })}
                </div>
              )
            })()}

            <div className="space-y-2">
              {exProgress.progress.map((p) => (
                <div key={p.date} className="flex items-center justify-between text-xs p-2.5 rounded-xl bg-[var(--bg)]/60 border border-[var(--border)]">
                  <span className="font-medium">{p.date}</span>
                  <span className="tabular-nums text-purple-500 dark:text-purple-400 font-semibold">
                    {p.maxWeight > 0 ? `${p.maxWeight} max · ` : ''}
                    {p.totalReps > 0 ? `${p.totalReps} reps` : `${p.maxDuration}s`}
                  </span>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  )
}

