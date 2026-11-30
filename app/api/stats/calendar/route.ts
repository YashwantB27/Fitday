import { NextResponse } from 'next/server'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { searchParams } = new URL(request.url)
  const from = searchParams.get('from') || '2020-01-01'
  const to = searchParams.get('to') || '2099-12-31'

  const sessions = await prisma.workoutSession.findMany({
    where: {
      userId: user.userId,
      date: { gte: from, lte: to },
    },
    include: { setLogs: { where: { completed: true } } },
    orderBy: { date: 'asc' },
  })

  const days = sessions.map((s) => ({
    date: s.date,
    status: s.status,
    setsCompleted: s.setLogs.length,
    totalActiveSec: s.totalActiveSec,
    rating: s.rating,
  }))

  return NextResponse.json({ days })
}

