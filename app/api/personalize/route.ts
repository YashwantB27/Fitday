import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const personalizeSchema = z.object({
  heightCm: z.number().min(80).max(260),
  weightKg: z.number().min(25).max(350),
  age: z.number().int().min(12).max(110).optional().nullable(),
  gender: z.enum(['male', 'female', 'other']).optional().nullable(),
  fitnessGoal: z.enum(['gain', 'lose', 'balanced']),
  activityDays: z.number().int().min(2).max(7).default(4),
})

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const dbUser = await prisma.user.findUnique({
    where: { id: user.userId },
    select: {
      name: true,
      email: true,
      heightCm: true,
      weightKg: true,
      age: true,
      gender: true,
      fitnessGoal: true,
      activityDays: true,
    },
  })

  return NextResponse.json({ profile: dbUser, isGuest: user.isGuest })
}

export async function POST(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const body = await request.json().catch(() => null)
  const parsed = personalizeSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid body details', 400)
  }

  const { heightCm, weightKg, age, gender, fitnessGoal, activityDays } = parsed.data
  const bmi = weightKg / Math.pow(heightCm / 100, 2)

  await prisma.user.update({
    where: { id: user.userId },
    data: {
      heightCm,
      weightKg,
      age: age ?? null,
      gender: gender ?? null,
      fitnessGoal,
      activityDays,
    },
  })

  // Generate personalized workout plan based on height, weight, BMI, and goal
  const exercises = await prisma.exercise.findMany({ where: { isCustom: false } })
  const byName = (name: string) =>
    exercises.find((e) => e.name.toLowerCase() === name.toLowerCase())

  // Choose intensity & rest based on goal and BMI
  const isHeavyBuild = fitnessGoal === 'gain'
  const isFatLoss = fitnessGoal === 'lose'

  const gainSplits = [
    ['Bench Press', 'Push-Up', 'Overhead Press', 'Lateral Raise', 'Diamond Push-Up', 'Plank'], // Push
    ['Pull-Up', 'Bent-Over Row', 'Lat Pulldown', 'Bicep Curl', 'Hammer Curl', 'Superman'], // Pull
    ['Squat', 'Romanian Deadlift', 'Lunge', 'Glute Bridge', 'Calf Raise', 'Wall Sit'], // Legs
  ]

  const loseSplits = [
    ['Jumping Jacks', 'Burpee', 'Squat', 'Mountain Climber', 'High Knees', 'Plank'], // HIIT Cardio
    ['Push-Up', 'Lunge', 'Bent-Over Row', 'Jumping Jacks', 'Bicycle Crunch', 'Side Plank'], // Metabolic Full Body
    ['Jump Rope', 'Box Jump', 'Kettlebell Swing', 'Thrusters', 'Russian Twist', 'Bear Crawl'], // Conditioning
  ]

  const balancedSplits = [
    ['Squat', 'Push-Up', 'Bent-Over Row', 'Plank', 'Hip Flexor Stretch'],
    ['Overhead Press', 'Lunge', 'Lat Pulldown', 'Jumping Jacks', 'Dead Bug', 'Child\'s Pose'],
    ['Glute Bridge', 'Incline Push-Up', 'Bicep Curl', 'Mountain Climber', 'Hamstring Stretch'],
  ]

  const splits = isHeavyBuild ? gainSplits : isFatLoss ? loseSplits : balancedSplits

  const activeWeekdaysByCount: Record<number, number[]> = {
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 5, 6],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  }
  const activeDays = new Set(activeWeekdaysByCount[activityDays] || [1, 2, 4, 5])

  // Adjust sets/reps/rest to goal + BMI
  const buildItems = (names: string[]) =>
    names
      .map((n, idx) => {
        const ex = byName(n)
        if (!ex) return null
        const sets = isHeavyBuild ? Math.min(5, ex.defaultSets + 1) : ex.defaultSets
        const reps =
          ex.type === 'REPS'
            ? isHeavyBuild
              ? Math.max(6, (ex.defaultReps ?? 10) - 2)
              : isFatLoss
              ? (ex.defaultReps ?? 10) + 4
              : ex.defaultReps ?? 10
            : null
        const durationSec =
          ex.type === 'TIMED'
            ? isFatLoss
              ? Math.min(60, (ex.defaultDurationSec ?? 30) + 15)
              : ex.defaultDurationSec ?? 30
            : null
        const restSec = isHeavyBuild ? 90 : isFatLoss ? (bmi > 27 ? 45 : 30) : 60

        return {
          exerciseId: ex.id,
          order: idx,
          sets,
          reps,
          durationSec,
          restSec,
          notes:
            isHeavyBuild
              ? 'Focus on controlled eccentric & progressive overload'
              : isFatLoss
              ? 'Keep pace brisk with short rest'
              : 'Maintain steady form & full range of motion',
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)

  let splitIndex = 0
  const daysData = [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    if (!activeDays.has(weekday)) {
      return { weekday, isRestDay: true, items: [] }
    }
    const chosen = splits[splitIndex % splits.length]
    splitIndex++
    return {
      weekday,
      isRestDay: false,
      items: buildItems(chosen),
    }
  })

  const planNameMap = {
    gain: 'Muscle & Mass Builder',
    lose: 'Fat Burn & Conditioning',
    balanced: 'Balanced Fitness Plan',
  }

  await prisma.plan.updateMany({
    where: { userId: user.userId, isActive: true },
    data: { isActive: false },
  })

  const plan = await prisma.plan.create({
    data: {
      userId: user.userId,
      name: planNameMap[fitnessGoal],
      isActive: true,
      days: {
        create: daysData.map((d) => ({
          weekday: d.weekday,
          isRestDay: d.isRestDay,
          items: { create: d.items },
        })),
      },
    },
    include: {
      days: {
        orderBy: { weekday: 'asc' },
        include: { items: { orderBy: { order: 'asc' }, include: { exercise: true } } },
      },
    },
  })

  return NextResponse.json({
    plan,
    bmi: Number(bmi.toFixed(1)),
  })
}
