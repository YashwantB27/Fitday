import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const copySchema = z.object({
  toWeekdays: z.array(z.number().int().min(0).max(6)).min(1),
})

export async function POST(
  request: Request,
  { params }: { params: Promise<{ id: string; weekday: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id, weekday: weekdayStr } = await params
  const weekday = Number(weekdayStr)

  const plan = await prisma.plan.findUnique({ where: { id } })
  if (!plan || plan.userId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Plan not found', 404)
  }

  const sourceDay = await prisma.planDay.findUnique({
    where: { planId_weekday: { planId: id, weekday } },
    include: { items: { orderBy: { order: 'asc' } } },
  })
  if (!sourceDay) {
    return errorResponse('NOT_FOUND', 'Source day not found', 404)
  }

  const body = await request.json().catch(() => null)
  const parsed = copySchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid target weekdays', 400)
  }

  await prisma.$transaction(async (tx) => {
    for (const targetWeekday of parsed.data.toWeekdays) {
      if (targetWeekday === weekday) continue
      const targetDay = await tx.planDay.upsert({
        where: { planId_weekday: { planId: id, weekday: targetWeekday } },
        update: { isRestDay: sourceDay.isRestDay },
        create: { planId: id, weekday: targetWeekday, isRestDay: sourceDay.isRestDay },
      })
      await tx.planItem.deleteMany({ where: { planDayId: targetDay.id } })
      for (const item of sourceDay.items) {
        await tx.planItem.create({
          data: {
            planDayId: targetDay.id,
            exerciseId: item.exerciseId,
            order: item.order,
            sets: item.sets,
            reps: item.reps,
            weight: item.weight,
            durationSec: item.durationSec,
            restSec: item.restSec,
            notes: item.notes,
          },
        })
      }
    }
  })

  return NextResponse.json({ ok: true })
}

