'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { ArrowRight, Check, Dumbbell, Flame, Ruler, Scale, Sparkles } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'

type Goal = 'gain' | 'lose' | 'balanced'

interface ProfileResponse {
  profile: {
    name: string | null
    heightCm: number | null
    weightKg: number | null
    age: number | null
    gender: 'male' | 'female' | 'other' | null
    fitnessGoal: Goal | null
    activityDays: number | null
  } | null
}

const GOALS = [
  {
    id: 'gain' as const,
    label: 'Gain Weight & Muscle',
    desc: 'Hypertrophy Push/Pull/Legs split, compound lifts, 90s rest',
    icon: Dumbbell,
  },
  {
    id: 'lose' as const,
    label: 'Lose Weight & Fat Burn',
    desc: 'High-energy metabolic circuits & cardio, short 30–45s rest',
    icon: Flame,
  },
  {
    id: 'balanced' as const,
    label: 'Balanced & Stay Fit',
    desc: 'Strength, core, mobility & cardio in a sustainable routine',
    icon: Sparkles,
  },
]

export default function PersonalizePage() {
  const router = useRouter()
  const qc = useQueryClient()

  const { data } = useQuery<ProfileResponse>({
    queryKey: ['personalize'],
    queryFn: () => apiFetch('/api/personalize'),
  })

  const [heightCm, setHeightCm] = useState('170')
  const [weightKg, setWeightKg] = useState('70')
  const [age, setAge] = useState('25')
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male')
  const [fitnessGoal, setFitnessGoal] = useState<Goal>('balanced')
  const [activityDays, setActivityDays] = useState(4)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (data?.profile) {
      if (data.profile.heightCm) setHeightCm(String(data.profile.heightCm))
      if (data.profile.weightKg) setWeightKg(String(data.profile.weightKg))
      if (data.profile.age) setAge(String(data.profile.age))
      if (data.profile.gender) setGender(data.profile.gender)
      if (data.profile.fitnessGoal) setFitnessGoal(data.profile.fitnessGoal)
      if (data.profile.activityDays) setActivityDays(data.profile.activityDays)
    }
  }, [data])

  const h = Number(heightCm) || 0
  const w = Number(weightKg) || 0
  const bmi = h > 50 && w > 20 ? w / Math.pow(h / 100, 2) : null
  const bmiCategory =
    bmi === null
      ? ''
      : bmi < 18.5
      ? 'Underweight'
      : bmi < 25
      ? 'Healthy weight'
      : bmi < 30
      ? 'Overweight'
      : 'Obese'

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      await apiFetch('/api/personalize', {
        method: 'POST',
        body: JSON.stringify({
          heightCm: Number(heightCm),
          weightKg: Number(weightKg),
          age: age ? Number(age) : null,
          gender,
          fitnessGoal,
          activityDays,
        }),
      })
      qc.invalidateQueries({ queryKey: ['today'] })
      qc.invalidateQueries({ queryKey: ['plan'] })
      qc.invalidateQueries({ queryKey: ['personalize'] })
      router.push('/today')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate plan')
    } finally {
      setLoading(false)
    }
  }

  return (
    <form onSubmit={handleSubmit} className="space-y-6 pb-8">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold tracking-tight">Personalize Your Plan</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Enter your body details and goal so we can tailor your weekly exercises, sets, and rest times.
          </p>
        </div>
        <Link
          href="/today"
          className="text-xs font-medium text-[var(--muted)] hover:text-[var(--fg)] px-2.5 py-1.5 rounded-lg border border-[var(--border)] shrink-0"
        >
          Today
        </Link>
      </div>

      {/* Body Details */}
      <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-4">
        <h2 className="text-sm font-semibold">Body Details</h2>

        <div className="grid grid-cols-2 gap-3">
          <label className="space-y-1.5 text-sm">
            <span className="text-xs text-[var(--muted)] flex items-center gap-1.5">
              <Ruler className="w-3.5 h-3.5" /> Height (cm)
            </span>
            <input
              type="number"
              required
              min={80}
              max={260}
              step="0.5"
              value={heightCm}
              onChange={(e) => setHeightCm(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] tabular-nums"
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-xs text-[var(--muted)] flex items-center gap-1.5">
              <Scale className="w-3.5 h-3.5" /> Weight (kg)
            </span>
            <input
              type="number"
              required
              min={25}
              max={350}
              step="0.5"
              value={weightKg}
              onChange={(e) => setWeightKg(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] tabular-nums"
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-xs text-[var(--muted)]">Age</span>
            <input
              type="number"
              min={12}
              max={110}
              value={age}
              onChange={(e) => setAge(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] tabular-nums"
            />
          </label>

          <label className="space-y-1.5 text-sm">
            <span className="text-xs text-[var(--muted)]">Gender</span>
            <select
              value={gender}
              onChange={(e) => setGender(e.target.value as 'male' | 'female' | 'other')}
              className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)]"
            >
              <option value="male">Male</option>
              <option value="female">Female</option>
              <option value="other">Other</option>
            </select>
          </label>
        </div>

        {bmi !== null && (
          <div className="p-3 rounded-xl bg-[var(--bg)] flex items-center justify-between text-xs">
            <span className="text-[var(--muted)]">Estimated BMI</span>
            <span className="font-semibold tabular-nums">
              {bmi.toFixed(1)} · <span className="text-emerald-500">{bmiCategory}</span>
            </span>
          </div>
        )}
      </div>

      {/* Goal Selection */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Your Goal</h2>
        <div className="space-y-2.5">
          {GOALS.map((g) => {
            const Icon = g.icon
            const selected = fitnessGoal === g.id
            return (
              <button
                type="button"
                key={g.id}
                onClick={() => setFitnessGoal(g.id)}
                className={cn(
                  'w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-3.5 min-h-[72px]',
                  selected
                    ? 'border-emerald-500 bg-emerald-500/10'
                    : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]'
                )}
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                    selected ? 'bg-emerald-500 text-white' : 'bg-[var(--surface-hover)] text-[var(--muted)]'
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{g.label}</div>
                  <div className="text-xs text-[var(--muted)]">{g.desc}</div>
                </div>
                {selected && <Check className="w-5 h-5 text-emerald-500 shrink-0" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Workout Days per Week */}
      <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Workout Days / Week</h2>
          <span className="text-xs font-semibold text-emerald-500">{activityDays} days</span>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {[2, 3, 4, 5, 6, 7].map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setActivityDays(d)}
              className={cn(
                'py-2.5 rounded-xl border font-bold text-sm min-h-[44px]',
                activityDays === d
                  ? 'border-emerald-500 bg-emerald-500/10 text-emerald-500'
                  : 'border-[var(--border)] bg-[var(--bg)]'
              )}
            >
              {d}d
            </button>
          ))}
        </div>
      </div>

      {error && (
        <p className="text-xs text-red-500 bg-red-500/10 px-3 py-2 rounded-xl">{error}</p>
      )}

      <button
        type="submit"
        disabled={loading}
        className="w-full py-4 rounded-2xl bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 min-h-[54px] shadow-sm"
      >
        {loading ? 'Generating Your Plan...' : 'Generate Personalized Plan'}
        <ArrowRight className="w-5 h-5" />
      </button>
    </form>
  )
}

