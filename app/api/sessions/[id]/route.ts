import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const updateSessionSchema = z.object({
  status: z.enum(['IN_PROGRESS', 'COMPLETED', 'ABANDONED']).optional(),
  rating: z.number().int().min(1).max(5).nullable().optional(),
  totalActiveSec: z.number().int().min(0).max(86400).optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id } = await params
  const existing = await prisma.workoutSession.findUnique({ where: { id } })
  if (!existing || existing.userId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Session not found', 404)
  }

  const body = await request.json().catch(() => null)
  const parsed = updateSessionSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid session update', 400)
  }

  const session = await prisma.workoutSession.update({
    where: { id },
    data: {
      ...parsed.data,
      endedAt: parsed.data.status === 'COMPLETED' || parsed.data.status === 'ABANDONED' ? new Date() : existing.endedAt,
    },
    include: { setLogs: true },
  })

  return NextResponse.json({ session })
}

