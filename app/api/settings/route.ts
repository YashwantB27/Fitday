import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser, parseSettings } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const settingsSchema = z.object({
  units: z.enum(['kg', 'lb']).optional(),
  sound: z.boolean().optional(),
  vibration: z.boolean().optional(),
  defaultRestSec: z.number().int().min(0).max(600).optional(),
  theme: z.enum(['light', 'dark', 'system']).optional(),
  weekStartDay: z.union([z.literal(0), z.literal(1)]).optional(),
  reminderTime: z.string().regex(/^\d{2}:\d{2}$/).optional(),
  timezone: z.string().min(1).max(100).optional(),
})

export async function GET(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  return NextResponse.json({
    settings: parseSettings(dbUser?.settings),
    user: {
      id: dbUser?.id,
      email: dbUser?.email,
      name: dbUser?.name,
      isGuest: user.isGuest,
    },
  })
}

export async function PATCH(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const body = await request.json().catch(() => null)
  const parsed = settingsSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Invalid settings', 400)
  }

  const dbUser = await prisma.user.findUnique({ where: { id: user.userId } })
  const merged = { ...parseSettings(dbUser?.settings), ...parsed.data }

  await prisma.user.update({
    where: { id: user.userId },
    data: { settings: JSON.stringify(merged) },
  })

  return NextResponse.json({ settings: merged })
}

