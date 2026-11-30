import { NextResponse } from 'next/server'
import { prisma } from '@/server/db'
import { resolveUser, parseSettings } from '@/server/user'
import { errorResponse } from '@/server/middleware'
import { calculateStreaks, DayActivity } from '@/lib/streaks/streaks'
import { getLocalDateString, getWeekdayFromDateString } from '@/lib/utils'

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  const settings = parseSettings(dbUser?.settings)
  const { searchParams } = new URL(request.url)
  const tz = searchParams.get('tz') || settings.timezone
  const todayStr = getLocalDateString(new Date(), tz)

  const sessions = await prisma.workoutSession.findMany({
    where: { userId: user.userId },
    include: { setLogs: { where: { completed: true } } },
    orderBy: { date: 'desc' },
  })

  const activePlan = await prisma.plan.findFirst({
    where: { userId: user.userId, isActive: true },
    include: { days: true },
  })

  const restWeekdays = new Set(
    activePlan?.days.filter((d) => d.isRestDay).map((d) => d.weekday) ?? []
  )

  // Build 90-day activity map for streak calculation
  const sessionByDate = new Map(sessions.map((s) => [s.date, s]))
  const activities: DayActivity[] = []
  const [y, m, d] = todayStr.split('-').map(Number)

  for (let i = 0; i < 90; i++) {
    const dt = new Date(Date.UTC(y, m - 1, d - i))
    const dateStr = dt.toISOString().slice(0, 10)
    const s = sessionByDate.get(dateStr)
    const weekday = getWeekdayFromDateString(dateStr)
    const isRest = restWeekdays.has(weekday)
    const completed = s ? s.status === 'COMPLETED' || s.setLogs.length > 0 : false
    activities.push({ date: dateStr, completed, isRestDay: isRest })
  }

  const streaks = calculateStreaks(activities, todayStr)

  // Weekly completion % (last 7 days excluding rest days)
  const last7 = activities.slice(0, 7)
  const workoutDays = last7.filter((a) => !a.isRestDay || a.completed)
  const completedLast7 = workoutDays.filter((a) => a.completed).length
  const weeklyCompletionPct =
    workoutDays.length > 0 ? Math.round((completedLast7 / workoutDays.length) * 100) : 0

  const totalWorkoutSec = sessions.reduce((acc, s) => acc + (s.totalActiveSec || 0), 0)
  const totalSessionsCompleted = sessions.filter((s) => s.status === 'COMPLETED').length
  const totalSetsCompleted = sessions.reduce((acc, s) => acc + s.setLogs.length, 0)

  return NextResponse.json({
    currentStreak: streaks.currentStreak,
    longestStreak: streaks.longestStreak,
    weeklyCompletionPct,
    totalWorkoutSec,
    totalSessionsCompleted,
    totalSetsCompleted,
  })
}

