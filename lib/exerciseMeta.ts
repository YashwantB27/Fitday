export interface MuscleMeta {
  label: string
  symbol: string
  badgeClass: string
}

const MUSCLE_MAP: Record<string, MuscleMeta> = {
  chest: {
    label: 'Chest',
    symbol: '🏋️',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/25',
  },
  back: {
    label: 'Back',
    symbol: '🦾',
    badgeClass: 'bg-indigo-500/15 text-indigo-600 dark:text-indigo-300 border-indigo-500/25',
  },
  legs: {
    label: 'Legs',
    symbol: '🦵',
    badgeClass: 'bg-violet-500/15 text-violet-600 dark:text-violet-300 border-violet-500/25',
  },
  shoulders: {
    label: 'Shoulders',
    symbol: '💪',
    badgeClass: 'bg-fuchsia-500/15 text-fuchsia-600 dark:text-fuchsia-300 border-fuchsia-500/25',
  },
  arms: {
    label: 'Arms',
    symbol: '💪',
    badgeClass: 'bg-pink-500/15 text-pink-600 dark:text-pink-300 border-pink-500/25',
  },
  core: {
    label: 'Core',
    symbol: '🎯',
    badgeClass: 'bg-amber-500/15 text-amber-600 dark:text-amber-300 border-amber-500/25',
  },
  cardio: {
    label: 'Cardio',
    symbol: '🔥',
    badgeClass: 'bg-rose-500/15 text-rose-600 dark:text-rose-300 border-rose-500/25',
  },
  flexibility: {
    label: 'Mobility',
    symbol: '🧘',
    badgeClass: 'bg-teal-500/15 text-teal-600 dark:text-teal-300 border-teal-500/25',
  },
  'full-body': {
    label: 'Full Body',
    symbol: '⚡',
    badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/25',
  },
}

export function getMuscleMeta(muscleGroup: string): MuscleMeta {
  const key = muscleGroup.toLowerCase()
  return (
    MUSCLE_MAP[key] ?? {
      label: muscleGroup,
      symbol: '⚡',
      badgeClass: 'bg-purple-500/15 text-purple-600 dark:text-purple-300 border-purple-500/25',
    }
  )
}

const GYM_EQUIPMENT_KEYWORDS = [
  'bench',
  'press',
  'fly',
  'row',
  'pulldown',
  'deadlift',
  'raise',
  'pull',
  'curl',
  'pushdown',
  'extension',
  'kettlebell',
  'thrusters',
  'turkish',
  'box jump',
]

export function getEquipmentTag(exerciseName: string): { symbol: string; label: string } {
  const lower = exerciseName.toLowerCase()
  const isWeighted = GYM_EQUIPMENT_KEYWORDS.some((kw) => lower.includes(kw))
  return isWeighted
    ? { symbol: '🏋️', label: 'Weights / Gym' }
    : { symbol: '🏠', label: 'Bodyweight' }
}

export function estimateWorkoutStats(
  items: { sets: number; durationSec?: number | null; restSec: number; exercise: { type: string; muscleGroup: string } }[]
): { estimatedMinutes: number; estimatedCalories: number } {
  let totalSec = 0
  let totalKcal = 0

  for (const item of items) {
    const activePerSet = item.exercise.type === 'TIMED' ? item.durationSec ?? 30 : 40
    const restTotal = Math.max(0, item.sets - 1) * item.restSec
    totalSec += item.sets * activePerSet + restTotal

    const isCardio = item.exercise.muscleGroup.toLowerCase() === 'cardio'
    totalKcal += item.sets * (isCardio ? 14 : 9)
  }

  return {
    estimatedMinutes: Math.max(1, Math.round(totalSec / 60)),
    estimatedCalories: Math.round(totalKcal),
  }
}
