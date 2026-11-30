import { NextResponse } from 'next/server'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

export async function GET(
  request: Request,
  { params }: { params: Promise<{ exerciseId: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { exerciseId } = await params
  const logs = await prisma.setLog.findMany({
    where: {
      exerciseId,
      completed: true,
      session: { userId: user.userId },
    },
    include: { session: { select: { date: true } } },
    orderBy: { completedAt: 'asc' },
  })

  const byDate = new Map<string, { date: string; maxWeight: number; totalReps: number; maxDuration: number }>()
  for (const log of logs) {
    const date = log.session.date
    const curr = byDate.get(date) || { date, maxWeight: 0, totalReps: 0, maxDuration: 0 }
    if (log.weightUsed && log.weightUsed > curr.maxWeight) curr.maxWeight = log.weightUsed
    if (log.repsDone) curr.totalReps += log.repsDone
    if (log.durationDoneSec && log.durationDoneSec > curr.maxDuration) curr.maxDuration = log.durationDoneSec
    byDate.set(date, curr)
  }

  return NextResponse.json({ progress: Array.from(byDate.values()) })
}

