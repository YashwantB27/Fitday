import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const dayItemSchema = z.object({
  id: z.string().optional(),
  exerciseId: z.string().min(1),
  sets: z.number().int().min(1).max(20),
  reps: z.number().int().min(1).max(500).nullable().optional(),
  weight: z.number().min(0).max(2000).nullable().optional(),
  durationSec: z.number().int().min(5).max(3600).nullable().optional(),
  restSec: z.number().int().min(0).max(600),
  notes: z.string().max(300).nullable().optional(),
})

const putDaySchema = z.object({
  isRestDay: z.boolean(),
  items: z.array(dayItemSchema),
})

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; weekday: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id, weekday: weekdayStr } = await params
  const weekday = Number(weekdayStr)
  if (!Number.isInteger(weekday) || weekday < 0 || weekday > 6) {
    return errorResponse('VALIDATION_ERROR', 'Weekday must be 0..6', 400)
  }

  const plan = await prisma.plan.findUnique({ where: { id } })
  if (!plan || plan.userId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Plan not found', 404)
  }

  const body = await request.json().catch(() => null)
  const parsed = putDaySchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  const planDay = await prisma.planDay.upsert({
    where: { planId_weekday: { planId: id, weekday } },
    update: { isRestDay: parsed.data.isRestDay },
    create: { planId: id, weekday, isRestDay: parsed.data.isRestDay },
  })

  // Replace items cleanly in a transaction
  await prisma.$transaction(async (tx) => {
    await tx.planItem.deleteMany({ where: { planDayId: planDay.id } })
    for (let i = 0; i < parsed.data.items.length; i++) {
      const item = parsed.data.items[i]
      await tx.planItem.create({
        data: {
          planDayId: planDay.id,
          exerciseId: item.exerciseId,
          order: i,
          sets: item.sets,
          reps: item.reps ?? null,
          weight: item.weight ?? null,
          durationSec: item.durationSec ?? null,
          restSec: item.restSec,
          notes: item.notes ?? null,
        },
      })
    }
  })

  const updated = await prisma.planDay.findUnique({
    where: { id: planDay.id },
    include: { items: { orderBy: { order: 'asc' }, include: { exercise: true } } },
  })

  return NextResponse.json({ day: updated })
}

