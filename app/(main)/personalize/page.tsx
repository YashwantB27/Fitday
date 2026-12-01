'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { useQuery, useQueryClient } from '@tanstack/react-query'
import Link from 'next/link'
import { ArrowRight, Building2, Check, Dumbbell, Flame, Home, Ruler, Scale, Sparkles } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { cn, WEEKDAY_NAMES } from '@/lib/utils'

type Goal = 'gain' | 'lose' | 'balanced'
type WorkoutLocation = 'home' | 'gym'

interface ProfileResponse {
  profile: {
    name: string | null
    heightCm: number | null
    weightKg: number | null
    age: number | null
    gender: 'male' | 'female' | 'other' | null
    fitnessGoal: Goal | null
    workoutLocation: WorkoutLocation | null
    activityDays: number | null
  } | null
}

const LOCATIONS = [
  {
    id: 'home' as const,
    label: 'At Home',
    desc: 'Bodyweight-focused plans with minimal or no weights',
    icon: Home,
  },
  {
    id: 'gym' as const,
    label: 'At the Gym',
    desc: 'Weights, barbells, dumbbells & cable machine exercises',
    icon: Building2,
  },
]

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

  const [unitSystem, setUnitSystem] = useState<'metric' | 'imperial'>('metric')
  const [heightCm, setHeightCm] = useState('170')
  const [weightKg, setWeightKg] = useState('70')
  const [heightFt, setHeightFt] = useState('5')
  const [heightIn, setHeightIn] = useState('7')
  const [weightLb, setWeightLb] = useState('154')
  const [age, setAge] = useState('25')
  const [gender, setGender] = useState<'male' | 'female' | 'other'>('male')
  const [fitnessGoal, setFitnessGoal] = useState<Goal>('balanced')
  const [workoutLocation, setWorkoutLocation] = useState<WorkoutLocation>('home')
  const [activityDays, setActivityDays] = useState(4)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')
  const [generatedPlan, setGeneratedPlan] = useState<{
    name: string
    bmi: number
    days: { weekday: number; isRestDay: boolean; items: { exercise: { name: string } }[] }[]
  } | null>(null)

  useEffect(() => {
    if (data?.profile) {
      if (data.profile.heightCm) {
        setHeightCm(String(data.profile.heightCm))
        const totalIn = Math.round(data.profile.heightCm / 2.54)
        setHeightFt(String(Math.floor(totalIn / 12)))
        setHeightIn(String(totalIn % 12))
      }
      if (data.profile.weightKg) {
        setWeightKg(String(data.profile.weightKg))
        setWeightLb(String(Math.round(data.profile.weightKg * 2.20462)))
      }
      if (data.profile.age) setAge(String(data.profile.age))
      if (data.profile.gender) setGender(data.profile.gender)
      if (data.profile.fitnessGoal) setFitnessGoal(data.profile.fitnessGoal)
      if (data.profile.workoutLocation) setWorkoutLocation(data.profile.workoutLocation)
      if (data.profile.activityDays) setActivityDays(data.profile.activityDays)
    }
  }, [data])

  const h =
    unitSystem === 'metric'
      ? Number(heightCm) || 0
      : ((Number(heightFt) || 0) * 12 + (Number(heightIn) || 0)) * 2.54
  const w =
    unitSystem === 'metric'
      ? Number(weightKg) || 0
      : (Number(weightLb) || 0) * 0.453592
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
      const res = await apiFetch<{
        plan: {
          name: string
          days: { weekday: number; isRestDay: boolean; items: { exercise: { name: string } }[] }[]
        }
        bmi: number
      }>('/api/personalize', {
        method: 'POST',
        body: JSON.stringify({
          heightCm: Number(h.toFixed(1)),
          weightKg: Number(w.toFixed(1)),
          age: age ? Number(age) : null,
          gender,
          fitnessGoal,
          workoutLocation,
          activityDays,
        }),
      })
      qc.invalidateQueries({ queryKey: ['today'] })
      qc.invalidateQueries({ queryKey: ['plan'] })
      qc.invalidateQueries({ queryKey: ['personalize'] })
      setGeneratedPlan({ name: res.plan.name, bmi: res.bmi, days: res.plan.days })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to generate plan')
    } finally {
      setLoading(false)
    }
  }

  if (generatedPlan) {
    return (
      <div className="space-y-5 pb-8">
        <div className="p-5 rounded-2xl glass space-y-2">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full bg-purple-500/15 text-purple-600 dark:text-purple-300 text-xs font-semibold">
            <Check className="w-3.5 h-3.5" /> Plan Ready
          </div>
          <h1 className="text-2xl font-bold tracking-tight">{generatedPlan.name}</h1>
          <p className="text-xs text-[var(--muted)]">
            {workoutLocation === 'gym' ? 'Gym (Weights & Machines)' : 'Home (Bodyweight)'} · {activityDays} days/week · BMI {generatedPlan.bmi}
          </p>
        </div>

        <div className="p-4 rounded-2xl glass space-y-2.5">
          <h2 className="text-sm font-semibold">Your 7-Day Split</h2>
          {generatedPlan.days.map((d) => (
            <div
              key={d.weekday}
              className="flex items-center justify-between gap-3 p-3 rounded-xl bg-[var(--bg)]/60 border border-[var(--border)] text-xs"
            >
              <span className="font-semibold w-10">{WEEKDAY_NAMES[d.weekday]}</span>
              {d.isRestDay ? (
                <span className="text-[var(--muted)] italic">Rest & Recovery</span>
              ) : (
                <span className="flex-1 text-right text-[var(--muted)] truncate">
                  {d.items.length} exercises · {d.items.slice(0, 3).map((i) => i.exercise.name).join(', ')}
                </span>
              )}
            </div>
          ))}
        </div>

        <div className="flex gap-3">
          <button
            type="button"
            onClick={() => router.push('/plan')}
            className="flex-1 py-3.5 rounded-2xl glass font-semibold text-sm min-h-[50px]"
          >
            Edit Weekly Plan
          </button>
          <button
            type="button"
            onClick={() => router.push('/today')}
            className="flex-[2] py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 text-white font-semibold text-sm flex items-center justify-center gap-2 min-h-[50px] shadow-lg shadow-purple-500/25"
          >
            Go to Today <ArrowRight className="w-4 h-4" />
          </button>
        </div>
      </div>
    )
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
      <div className="p-4 rounded-2xl glass space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Body Details</h2>
          <div className="flex p-0.5 rounded-lg bg-[var(--bg)]/60 border border-[var(--border)] text-xs">
            <button
              type="button"
              onClick={() => setUnitSystem('metric')}
              className={cn(
                'px-2.5 py-1 rounded-md font-medium transition-colors',
                unitSystem === 'metric' ? 'bg-purple-600 text-white' : 'text-[var(--muted)]'
              )}
            >
              cm / kg
            </button>
            <button
              type="button"
              onClick={() => setUnitSystem('imperial')}
              className={cn(
                'px-2.5 py-1 rounded-md font-medium transition-colors',
                unitSystem === 'imperial' ? 'bg-purple-600 text-white' : 'text-[var(--muted)]'
              )}
            >
              ft / lb
            </button>
          </div>
        </div>

        <div className="grid grid-cols-2 gap-3">
          {unitSystem === 'metric' ? (
            <>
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
            </>
          ) : (
            <>
              <div className="space-y-1.5 text-sm">
                <span className="text-xs text-[var(--muted)] flex items-center gap-1.5">
                  <Ruler className="w-3.5 h-3.5" /> Height (ft / in)
                </span>
                <div className="grid grid-cols-2 gap-2">
                  <input
                    type="number"
                    required
                    min={3}
                    max={8}
                    value={heightFt}
                    onChange={(e) => setHeightFt(e.target.value)}
                    placeholder="ft"
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] tabular-nums"
                  />
                  <input
                    type="number"
                    required
                    min={0}
                    max={11}
                    value={heightIn}
                    onChange={(e) => setHeightIn(e.target.value)}
                    placeholder="in"
                    className="w-full px-3 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] tabular-nums"
                  />
                </div>
              </div>

              <label className="space-y-1.5 text-sm">
                <span className="text-xs text-[var(--muted)] flex items-center gap-1.5">
                  <Scale className="w-3.5 h-3.5" /> Weight (lb)
                </span>
                <input
                  type="number"
                  required
                  min={55}
                  max={770}
                  step="1"
                  value={weightLb}
                  onChange={(e) => setWeightLb(e.target.value)}
                  className="w-full px-3.5 py-2.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] tabular-nums"
                />
              </label>
            </>
          )}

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
          <div className="p-3 rounded-xl bg-[var(--bg)]/70 border border-[var(--border)] flex items-center justify-between text-xs">
            <span className="text-[var(--muted)]">Estimated BMI</span>
            <span className="font-semibold tabular-nums">
              {bmi.toFixed(1)} · <span className="text-purple-500 dark:text-purple-400">{bmiCategory}</span>
            </span>
          </div>
        )}
      </div>

      {/* Workout Location (Home vs Gym) */}
      <div className="space-y-3">
        <h2 className="text-sm font-semibold">Where Do You Exercise?</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
          {LOCATIONS.map((loc) => {
            const Icon = loc.icon
            const selected = workoutLocation === loc.id
            return (
              <button
                type="button"
                key={loc.id}
                onClick={() => setWorkoutLocation(loc.id)}
                className={cn(
                  'w-full text-left p-4 rounded-2xl border backdrop-blur-xl transition-all flex items-center gap-3 min-h-[72px]',
                  selected
                    ? 'border-purple-500 bg-purple-500/15 shadow-lg shadow-purple-500/10'
                    : 'glass hover:bg-[var(--surface-hover)]'
                )}
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                    selected ? 'bg-purple-600 text-white shadow-md shadow-purple-500/30' : 'bg-[var(--surface-hover)] text-[var(--muted)]'
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{loc.label}</div>
                  <div className="text-xs text-[var(--muted)]">{loc.desc}</div>
                </div>
                {selected && <Check className="w-5 h-5 text-purple-500 shrink-0" />}
              </button>
            )
          })}
        </div>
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
                  'w-full text-left p-4 rounded-2xl border backdrop-blur-xl transition-all flex items-center gap-3.5 min-h-[72px]',
                  selected
                    ? 'border-purple-500 bg-purple-500/15 shadow-lg shadow-purple-500/10'
                    : 'glass hover:bg-[var(--surface-hover)]'
                )}
              >
                <div
                  className={cn(
                    'w-11 h-11 rounded-xl flex items-center justify-center shrink-0',
                    selected ? 'bg-purple-600 text-white shadow-md shadow-purple-500/30' : 'bg-[var(--surface-hover)] text-[var(--muted)]'
                  )}
                >
                  <Icon className="w-5 h-5" />
                </div>
                <div className="flex-1">
                  <div className="font-semibold text-sm">{g.label}</div>
                  <div className="text-xs text-[var(--muted)]">{g.desc}</div>
                </div>
                {selected && <Check className="w-5 h-5 text-purple-500 shrink-0" />}
              </button>
            )
          })}
        </div>
      </div>

      {/* Workout Days per Week */}
      <div className="p-4 rounded-2xl glass space-y-3">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-semibold">Workout Days / Week</h2>
          <span className="text-xs font-semibold text-purple-500 dark:text-purple-400">{activityDays} days</span>
        </div>
        <div className="grid grid-cols-6 gap-2">
          {[2, 3, 4, 5, 6, 7].map((d) => (
            <button
              type="button"
              key={d}
              onClick={() => setActivityDays(d)}
              className={cn(
                'py-2.5 rounded-xl border font-bold text-sm min-h-[44px] transition-all',
                activityDays === d
                  ? 'border-purple-500 bg-purple-500/20 text-purple-600 dark:text-purple-300 shadow-sm'
                  : 'border-[var(--border)] bg-[var(--bg)]/60'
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
        className="w-full py-4 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 disabled:opacity-60 text-white font-semibold text-base flex items-center justify-center gap-2 min-h-[54px] shadow-lg shadow-purple-500/25 transition-all"
      >
        {loading ? 'Generating Your Plan...' : 'Generate Personalized Plan'}
        <ArrowRight className="w-5 h-5" />
      </button>
    </form>
  )
}

