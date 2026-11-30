'use client'

import { useState } from 'react'
import { motion } from 'framer-motion'
import { ArrowRight, Check, Dumbbell, Flame, Sparkles, Zap } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'

interface OnboardingFlowProps {
  onComplete: () => void
}

const GOALS = [
  { id: 'strength', label: 'Build Strength', desc: 'Push/Pull/Legs split for muscle & power', icon: Dumbbell },
  { id: 'fitness', label: 'General Fitness', desc: 'Balanced full-body workouts & mobility', icon: Sparkles },
  { id: 'weight_loss', label: 'Fat Loss & Cardio', desc: 'High-energy circuits & conditioning', icon: Flame },
] as const

export function OnboardingFlow({ onComplete }: OnboardingFlowProps) {
  const [step, setStep] = useState<1 | 2 | 3>(1)
  const [goal, setGoal] = useState<'strength' | 'fitness' | 'weight_loss'>('fitness')
  const [daysPerWeek, setDaysPerWeek] = useState(3)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    setLoading(true)
    setError('')
    try {
      const nameMap = {
        strength: 'Strength Builder',
        fitness: 'Daily Fitness',
        weight_loss: 'Lean & Active',
      }
      await apiFetch('/api/plans', {
        method: 'POST',
        body: JSON.stringify({
          name: nameMap[goal],
          isActive: true,
          goal,
          daysPerWeek,
        }),
      })
      onComplete()
    } catch (e) {
      setError(e instanceof Error ? e.message : 'Failed to create plan')
    } finally {
      setLoading(false)
    }
  }

  const handleSkip = async () => {
    setLoading(true)
    try {
      await apiFetch('/api/plans', {
        method: 'POST',
        body: JSON.stringify({
          name: 'Starter Plan',
          isActive: true,
          template: 'full_body',
        }),
      })
      onComplete()
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-[75vh] flex flex-col justify-center py-6">
      <div className="flex items-center justify-between mb-6">
        <div className="flex gap-1.5">
          {[1, 2, 3].map((s) => (
            <div
              key={s}
              className={cn(
                'h-1.5 rounded-full transition-all',
                s <= step ? 'w-8 bg-emerald-500' : 'w-4 bg-[var(--border)]'
              )}
            />
          ))}
        </div>
        <button
          onClick={handleSkip}
          disabled={loading}
          className="text-sm text-[var(--muted)] hover:text-[var(--fg)] px-3 py-1.5 min-h-[44px]"
        >
          Skip setup
        </button>
      </div>

      {step === 1 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight">What&apos;s your main goal?</h1>
          <p className="text-[var(--muted)] text-sm">We&apos;ll tailor your weekly schedule and exercises.</p>
          <div className="space-y-3 pt-2">
            {GOALS.map((g) => {
              const Icon = g.icon
              const selected = goal === g.id
              return (
                <button
                  key={g.id}
                  onClick={() => setGoal(g.id)}
                  className={cn(
                    'w-full text-left p-4 rounded-2xl border transition-all flex items-center gap-4 min-h-[72px]',
                    selected
                      ? 'border-emerald-500 bg-emerald-500/10'
                      : 'border-[var(--border)] bg-[var(--surface)] hover:bg-[var(--surface-hover)]'
                  )}
                >
                  <div className={cn('w-11 h-11 rounded-xl flex items-center justify-center shrink-0', selected ? 'bg-emerald-500 text-white' : 'bg-[var(--surface-hover)] text-[var(--muted)]')}>
                    <Icon className="w-5 h-5" />
                  </div>
                  <div className="flex-1">
                    <div className="font-semibold">{g.label}</div>
                    <div className="text-xs text-[var(--muted)]">{g.desc}</div>
                  </div>
                  {selected && <Check className="w-5 h-5 text-emerald-500 shrink-0" />}
                </button>
              )
            })}
          </div>
          <button
            onClick={() => setStep(2)}
            className="w-full mt-4 bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-2xl py-3.5 min-h-[52px] flex items-center justify-center gap-2 transition-colors"
          >
            Continue <ArrowRight className="w-4 h-4" />
          </button>
        </motion.div>
      )}

      {step === 2 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-4">
          <h1 className="text-2xl font-bold tracking-tight">How many days per week?</h1>
          <p className="text-[var(--muted)] text-sm">Rest days are built in and never break your streak.</p>
          <div className="grid grid-cols-4 gap-2.5 pt-2">
            {[2, 3, 4, 5, 6, 7].map((d) => (
              <button
                key={d}
                onClick={() => setDaysPerWeek(d)}
                className={cn(
                  'p-4 rounded-2xl border font-bold text-lg min-h-[64px] transition-all',
                  daysPerWeek === d
                    ? 'border-emerald-500 bg-emerald-500/10 text-emerald-600 dark:text-emerald-400'
                    : 'border-[var(--border)] bg-[var(--surface)]'
                )}
              >
                {d}d
              </button>
            ))}
          </div>
          <div className="flex gap-3 pt-4">
            <button
              onClick={() => setStep(1)}
              className="flex-1 border border-[var(--border)] bg-[var(--surface)] font-medium rounded-2xl py-3.5 min-h-[52px]"
            >
              Back
            </button>
            <button
              onClick={() => setStep(3)}
              className="flex-[2] bg-emerald-500 hover:bg-emerald-600 text-white font-semibold rounded-2xl py-3.5 min-h-[52px] flex items-center justify-center gap-2"
            >
              Next <ArrowRight className="w-4 h-4" />
            </button>
          </div>
        </motion.div>
      )}

      {step === 3 && (
        <motion.div initial={{ opacity: 0, y: 10 }} animate={{ opacity: 1, y: 0 }} className="space-y-5">
          <div className="w-14 h-14 rounded-2xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <Zap className="w-7 h-7" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">Ready to build your plan!</h1>
          <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-2 text-sm">
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Goal</span>
              <span className="font-semibold capitalize">{goal.replace('_', ' ')}</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Schedule</span>
              <span className="font-semibold">{daysPerWeek} workout days / week</span>
            </div>
            <div className="flex justify-between">
              <span className="text-[var(--muted)]">Customizable</span>
              <span className="font-semibold text-emerald-500">Edit anytime</span>
            </div>
          </div>
          {error && <p className="text-sm text-red-500">{error}</p>}
          <div className="flex gap-3">
            <button
              onClick={() => setStep(2)}
              disabled={loading}
              className="flex-1 border border-[var(--border)] bg-[var(--surface)] font-medium rounded-2xl py-3.5 min-h-[52px]"
            >
              Back
            </button>
            <button
              onClick={handleGenerate}
              disabled={loading}
              className="flex-[2] bg-emerald-500 hover:bg-emerald-600 disabled:opacity-60 text-white font-semibold rounded-2xl py-3.5 min-h-[52px]"
            >
              {loading ? 'Generating...' : 'Generate My Plan'}
            </button>
          </div>
        </motion.div>
      )}
    </div>
  )
}

