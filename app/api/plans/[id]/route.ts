import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const updatePlanSchema = z.object({
  name: z.string().min(1).max(100).optional(),
  isActive: z.boolean().optional(),
})

export async function PATCH(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id } = await params
  const existing = await prisma.plan.findUnique({ where: { id } })
  if (!existing || existing.userId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Plan not found', 404)
  }

  const body = await request.json().catch(() => null)
  const parsed = updatePlanSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  if (parsed.data.isActive) {
    await prisma.plan.updateMany({
      where: { userId: user.userId, isActive: true },
      data: { isActive: false },
    })
  }

  const plan = await prisma.plan.update({
    where: { id },
    data: parsed.data,
    include: {
      days: {
        orderBy: { weekday: 'asc' },
        include: { items: { orderBy: { order: 'asc' }, include: { exercise: true } } },
      },
    },
  })

  return NextResponse.json({ plan })
}

export async function DELETE(
  request: Request,
  { params }: { params: Promise<{ id: string }> }
) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const { id } = await params
  const existing = await prisma.plan.findUnique({ where: { id } })
  if (!existing || existing.userId !== user.userId) {
    return errorResponse('NOT_FOUND', 'Plan not found', 404)
  }

  await prisma.plan.delete({ where: { id } })
  return NextResponse.json({ ok: true })
}

