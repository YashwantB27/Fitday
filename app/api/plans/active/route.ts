import { NextResponse } from 'next/server'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const plan = await prisma.plan.findFirst({
    where: { userId: user.userId, isActive: true },
    include: {
      days: {
        orderBy: { weekday: 'asc' },
        include: {
          items: {
            orderBy: { order: 'asc' },
            include: { exercise: true },
          },
        },
      },
    },
  })

  return NextResponse.json({ plan })
}

