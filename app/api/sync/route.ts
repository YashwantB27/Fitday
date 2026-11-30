import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const mutationSchema = z.object({
  clientId: z.string().min(1),
  type: z.enum(['SET_LOG', 'SESSION_FINISH']),
  timestamp: z.number(),
  payload: z.record(z.string(), z.unknown()),
})

const syncSchema = z.object({
  mutations: z.array(mutationSchema).max(200),
})

export async function POST(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const body = await request.json().catch(() => null)
  const parsed = syncSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid sync batch', 400)
  }

  const processedIds: string[] = []
  const sorted = [...parsed.data.mutations].sort((a, b) => a.timestamp - b.timestamp)

  for (const m of sorted) {
    if (m.type === 'SET_LOG') {
      const p = m.payload as {
        date: string
        planDayId?: string | null
        planItemId: string
        exerciseId: string
        setNumber: number
        completed: boolean
        repsDone?: number | null
        weightUsed?: number | null
        durationDoneSec?: number | null
      }

      // Check idempotency via clientId
      const existingByClient = await prisma.setLog.findUnique({
        where: { clientId: m.clientId },
      })
      if (existingByClient) {
        processedIds.push(m.clientId)
        continue
      }

      const session = await prisma.workoutSession.upsert({
        where: { userId_date: { userId: user.userId, date: p.date } },
        update: {},
        create: {
          userId: user.userId,
          date: p.date,
          planDayId: p.planDayId ?? null,
          status: 'IN_PROGRESS',
        },
      })

      await prisma.setLog.upsert({
        where: {
          sessionId_planItemId_setNumber: {
            sessionId: session.id,
            planItemId: p.planItemId,
            setNumber: p.setNumber,
          },
        },
        update: {
          completed: p.completed,
          repsDone: p.repsDone ?? null,
          weightUsed: p.weightUsed ?? null,
          durationDoneSec: p.durationDoneSec ?? null,
          completedAt: p.completed ? new Date(m.timestamp) : null,
        },
        create: {
          sessionId: session.id,
          planItemId: p.planItemId,
          exerciseId: p.exerciseId,
          setNumber: p.setNumber,
          completed: p.completed,
          repsDone: p.repsDone ?? null,
          weightUsed: p.weightUsed ?? null,
          durationDoneSec: p.durationDoneSec ?? null,
          completedAt: p.completed ? new Date(m.timestamp) : null,
          clientId: m.clientId,
        },
      })
      processedIds.push(m.clientId)
    } else if (m.type === 'SESSION_FINISH') {
      const p = m.payload as {
        date: string
        rating?: number | null
        totalActiveSec?: number
      }
      await prisma.workoutSession.updateMany({
        where: { userId: user.userId, date: p.date },
        data: {
          status: 'COMPLETED',
          endedAt: new Date(m.timestamp),
          rating: p.rating ?? null,
          totalActiveSec: p.totalActiveSec ?? 0,
        },
      })
      processedIds.push(m.clientId)
    }
  }

  return NextResponse.json({ processedIds })
}

