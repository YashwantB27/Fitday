import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const createPlanSchema = z.object({
  name: z.string().min(1).max(100),
  isActive: z.boolean().optional().default(true),
  goal: z.enum(['strength', 'fitness', 'weight_loss', 'custom']).optional(),
  daysPerWeek: z.number().int().min(1).max(7).optional(),
  template: z.enum(['ppl', 'full_body', 'seven_min']).optional(),
})

async function buildTemplateDays(
  goal: string | undefined,
  daysPerWeek: number,
  template: string | undefined
) {
  const exercises = await prisma.exercise.findMany({ where: { isCustom: false } })
  const byName = (name: string) =>
    exercises.find((e) => e.name.toLowerCase() === name.toLowerCase())

  const pushNames = ['Push-Up', 'Bench Press', 'Overhead Press', 'Lateral Raise', 'Diamond Push-Up', 'Plank']
  const pullNames = ['Pull-Up', 'Bent-Over Row', 'Face Pull', 'Bicep Curl', 'Hammer Curl', 'Superman']
  const legNames = ['Squat', 'Lunge', 'Romanian Deadlift', 'Glute Bridge', 'Calf Raise', 'Wall Sit']
  const fullBodyNames = ['Squat', 'Push-Up', 'Bent-Over Row', 'Overhead Press', 'Lunge', 'Plank']
  const cardioNames = ['Jumping Jacks', 'Burpee', 'Mountain Climber', 'High Knees', 'Plank', 'Squat']
  const sevenMinNames = ['Jumping Jacks', 'Wall Sit', 'Push-Up', 'Crunch', 'Step-Up', 'Squat', 'Plank', 'High Knees', 'Lunge', 'Side Plank']

  const makeItems = (names: string[]) =>
    names
      .map((n, idx) => {
        const ex = byName(n)
        if (!ex) return null
        return {
          exerciseId: ex.id,
          order: idx,
          sets: template === 'seven_min' ? 1 : ex.defaultSets,
          reps: ex.type === 'REPS' ? ex.defaultReps : null,
          durationSec: ex.type === 'TIMED' ? (template === 'seven_min' ? 30 : ex.defaultDurationSec) : null,
          restSec: template === 'seven_min' ? 10 : ex.defaultRestSec,
        }
      })
      .filter((x): x is NonNullable<typeof x> => x !== null)

  // Map 0=Sun..6=Sat
  const activeWeekdaysByCount: Record<number, number[]> = {
    1: [1],
    2: [1, 4],
    3: [1, 3, 5],
    4: [1, 2, 4, 5],
    5: [1, 2, 3, 5, 6],
    6: [1, 2, 3, 4, 5, 6],
    7: [0, 1, 2, 3, 4, 5, 6],
  }
  const activeDays = new Set(activeWeekdaysByCount[daysPerWeek] || [1, 3, 5])

  return [0, 1, 2, 3, 4, 5, 6].map((weekday) => {
    if (!activeDays.has(weekday) && template !== 'seven_min' && template !== 'ppl' && template !== 'full_body') {
      return { weekday, isRestDay: true, items: [] }
    }
    if (template === 'ppl') {
      if (weekday === 0) return { weekday, isRestDay: true, items: [] }
      const cycle = [pushNames, pullNames, legNames][(weekday - 1) % 3]
      return { weekday, isRestDay: false, items: makeItems(cycle) }
    }
    if (template === 'seven_min') {
      if (weekday === 0) return { weekday, isRestDay: true, items: [] }
      return { weekday, isRestDay: false, items: makeItems(sevenMinNames) }
    }
    if (template === 'full_body') {
      if (![1, 3, 5].includes(weekday)) return { weekday, isRestDay: true, items: [] }
      return { weekday, isRestDay: false, items: makeItems(fullBodyNames) }
    }

    if (!activeDays.has(weekday)) {
      return { weekday, isRestDay: true, items: [] }
    }

    if (goal === 'weight_loss') {
      return { weekday, isRestDay: false, items: makeItems(weekday % 2 === 1 ? cardioNames : fullBodyNames) }
    }
    if (goal === 'strength') {
      const cycle = [pushNames, pullNames, legNames][weekday % 3]
      return { weekday, isRestDay: false, items: makeItems(cycle) }
    }
    return { weekday, isRestDay: false, items: makeItems(fullBodyNames) }
  })
}

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const plans = await prisma.plan.findMany({
    where: { userId: user.userId },
    include: {
      days: {
        orderBy: { weekday: 'asc' },
        include: {
          items: {
            orderBy: { order: 'asc' },
            include: { exercise: true },
          },
        },
      },
    },
    orderBy: { createdAt: 'desc' },
  })

  return NextResponse.json({ plans })
}

export async function POST(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const body = await request.json().catch(() => null)
  const parsed = createPlanSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  const { name, isActive, goal, daysPerWeek = 3, template } = parsed.data

  if (isActive) {
    await prisma.plan.updateMany({
      where: { userId: user.userId, isActive: true },
      data: { isActive: false },
    })
  }

  const daysData =
    goal === 'custom' && !template
      ? [0, 1, 2, 3, 4, 5, 6].map((weekday) => ({
          weekday,
          isRestDay: weekday === 0,
          items: [],
        }))
      : await buildTemplateDays(goal, daysPerWeek, template)

  const plan = await prisma.plan.create({
    data: {
      userId: user.userId,
      name,
      isActive,
      days: {
        create: daysData.map((d) => ({
          weekday: d.weekday,
          isRestDay: d.isRestDay,
          items: {
            create: d.items,
          },
        })),
      },
    },
    include: {
      days: {
        orderBy: { weekday: 'asc' },
        include: {
          items: {
            orderBy: { order: 'asc' },
            include: { exercise: true },
          },
        },
      },
    },
  })

  return NextResponse.json({ plan }, { status: 201 })
}

