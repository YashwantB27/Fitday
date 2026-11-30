import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const setLogSchema = z.object({
  exerciseId: z.string().min(1),
  completed: z.boolean(),
  repsDone: z.number().int().min(0).max(1000).nullable().optional(),
  weightUsed: z.number().min(0).max(2000).nullable().optional(),
  durationDoneSec: z.number().int().min(0).max(3600).nullable().optional(),
  clientId: z.string().optional(),
})

export async function PUT(
  request: Request,
  { params }: { params: Promise<{ id: string; planItemId: string; setNumber: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id: sessionId, planItemId, setNumber: setNumStr } = await params
  const setNumber = Number(setNumStr)
  if (!Number.isInteger(setNumber) || setNumber < 1) {
    return errorResponse('VALIDATION_ERROR', 'Invalid setNumber', 400)
  }

  const session = await prisma.workoutSession.findUnique({ where: { id: sessionId } })
  if (!session || session.userId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Session not found', 404)
  }

  const body = await request.json().catch(() => null)
  const parsed = setLogSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid set log', 400)
  }

  const setLog = await prisma.setLog.upsert({
    where: {
      sessionId_planItemId_setNumber: {
        sessionId,
        planItemId,
        setNumber,
      },
    },
    update: {
      completed: parsed.data.completed,
      repsDone: parsed.data.repsDone ?? null,
      weightUsed: parsed.data.weightUsed ?? null,
      durationDoneSec: parsed.data.durationDoneSec ?? null,
      completedAt: parsed.data.completed ? new Date() : null,
    },
    create: {
      sessionId,
      planItemId,
      exerciseId: parsed.data.exerciseId,
      setNumber,
      completed: parsed.data.completed,
      repsDone: parsed.data.repsDone ?? null,
      weightUsed: parsed.data.weightUsed ?? null,
      durationDoneSec: parsed.data.durationDoneSec ?? null,
      completedAt: parsed.data.completed ? new Date() : null,
      clientId: parsed.data.clientId ?? null,
    },
  })

  return NextResponse.json({ setLog })
}

