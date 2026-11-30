import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { DEFAULT_SETTINGS } from '@/server/user'
import { hashPassword, SESSION_COOKIE_NAME, signSessionToken } from '@/server/session'
import { errorResponse } from '@/server/middleware'

const registerSchema = z.object({
  name: z.string().min(1).max(80),
  email: z.string().email(),
  password: z.string().min(6).max(128),
})

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = registerSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid registration data', 400)
  }

  const email = parsed.data.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email } })
  if (existing) {
    return errorResponse('EMAIL_EXISTS', 'An account with this email already exists', 409)
  }

  const user = await prisma.user.create({
    data: {
      name: parsed.data.name.trim(),
      email,
      passwordHash: hashPassword(parsed.data.password),
      settings: JSON.stringify(DEFAULT_SETTINGS),
    },
  })

  // Optional: migrate guest plans/sessions if X-Guest-Id was provided
  const guestId = request.headers.get('X-Guest-Id')
  if (guestId && guestId.startsWith('guest-')) {
    await prisma.plan.updateMany({ where: { userId: guestId }, data: { userId: user.id } }).catch(() => {})
    await prisma.exercise.updateMany({ where: { ownerId: guestId }, data: { ownerId: user.id } }).catch(() => {})
  }

  const token = signSessionToken(user.id)
  const res = NextResponse.json(
    {
      user: { id: user.id, name: user.name, email: user.email },
      needsPersonalization: true,
    },
    { status: 201 }
  )
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}
