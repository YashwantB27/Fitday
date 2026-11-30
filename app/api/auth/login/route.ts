import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { SESSION_COOKIE_NAME, signSessionToken, verifyPassword } from '@/server/session'
import { errorResponse } from '@/server/middleware'

const loginSchema = z.object({
  email: z.string().email(),
  password: z.string().min(1),
})

export async function POST(request: Request) {
  const body = await request.json().catch(() => null)
  const parsed = loginSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', 'Valid email and password are required', 400)
  }

  const email = parsed.data.email.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email } })
  if (!user || !user.passwordHash || !verifyPassword(parsed.data.password, user.passwordHash)) {
    return errorResponse('INVALID_CREDENTIALS', 'Invalid email or password', 401)
  }

  const token = signSessionToken(user.id)
  const needsPersonalization = !user.heightCm || !user.weightKg || !user.fitnessGoal

  const res = NextResponse.json({
    user: { id: user.id, name: user.name, email: user.email },
    needsPersonalization,
  })
  res.cookies.set(SESSION_COOKIE_NAME, token, {
    httpOnly: true,
    sameSite: 'lax',
    path: '/',
    maxAge: 60 * 60 * 24 * 30,
  })
  return res
}
