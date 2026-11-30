import { NextResponse } from 'next/server'
import { prisma } from '@/server/db'
import { resolveUser, parseSettings } from '@/server/user'
import { errorResponse } from '@/server/middleware'
import { getLocalDateString, getWeekdayFromDateString } from '@/lib/utils'

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { searchParams } = new URL(request.url)
  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  const settings = parseSettings(dbUser?.settings)

  const dateParam = searchParams.get('date')
  const tzParam = searchParams.get('tz') || settings.timezone
  const dateStr = dateParam && /^\d{4}-\d{2}-\d{2}$/.test(dateParam)
    ? dateParam
    : getLocalDateString(new Date(), tzParam)
  const weekday = getWeekdayFromDateString(dateStr)

  const activePlan = await prisma.plan.findFirst({
    where: { userId: user.userId, isActive: true },
    include: {
      days: {
        where: { weekday },
        include: {
          items: {
            orderBy: { order: 'asc' },
            include: { exercise: true },
          },
        },
      },
    },
  })

  const planDay = activePlan?.days[0] ?? null

  const session = await prisma.workoutSession.findUnique({
    where: { userId_date: { userId: user.userId, date: dateStr } },
    include: { setLogs: true },
  })

  return NextResponse.json({
    date: dateStr,
    weekday,
    hasPlan: !!activePlan,
    planId: activePlan?.id ?? null,
    planName: activePlan?.name ?? null,
    isRestDay: planDay?.isRestDay ?? false,
    planDayId: planDay?.id ?? null,
    items: planDay?.items ?? [],
    session,
  })
}

