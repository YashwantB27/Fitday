import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const updateSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  muscleGroup: z.string().min(1).max(50).optional(),
  type: z.enum(['REPS', 'TIMED']).optional(),
  defaultSets: z.number().int().min(1).max(20).optional(),
  defaultReps: z.number().int().min(1).max(200).nullable().optional(),
  defaultDurationSec: z.number().int().min(5).max(3600).nullable().optional(),
  defaultRestSec: z.number().int().min(0).max(600).optional(),
  instructions: z.string().max(500).optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id } = await params
  const existing = await prisma.exercise.findUnique({ where: { id } })
  if (!existing || !existing.isCustom || existing.ownerId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Custom exercise not found', 404)
  }

  const body = await request.json().catch(() => null)
  const parsed = updateSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  const exercise = await prisma.exercise.update({
    where: { id },
    data: parsed.data,
  })
  return NextResponse.json({ exercise })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id } = await params
  const existing = await prisma.exercise.findUnique({ where: { id } })
  if (!existing || !existing.isCustom || existing.ownerId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Custom exercise not found', 404)
  }

  await prisma.exercise.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}

