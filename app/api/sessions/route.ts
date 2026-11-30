import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser, parseSettings } from '@/server/user'
import { errorResponse } from '@/server/middleware'
import { getLocalDateString } from '@/lib/utils'

const startSessionSchema = z.object({
  date: z.string().regex(/^\d{4}-\d{2}-\d{2}$/).optional(),
  planDayId: z.string().nullable().optional(),
})

export async function POST(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const body = await request.json().catch(() => ({}))
  const parsed = startSessionSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid session payload', 400)
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  const settings = parseSettings(dbUser?.settings)
  const dateStr = parsed.data.date || getLocalDateString(new Date(), settings.timezone)

  const session = await prisma.workoutSession.upsert({
    where: { userId_date: { userId: user.userId, date: dateStr } },
    update: {
      status: 'IN_PROGRESS',
      ...(parsed.data.planDayId !== undefined ? { planDayId: parsed.data.planDayId } : {}),
    },
    create: {
      userId: user.userId,
      date: dateStr,
      planDayId: parsed.data.planDayId ?? null,
      status: 'IN_PROGRESS',
    },
    include: { setLogs: true },
  })

  return NextResponse.json({ session })
}

