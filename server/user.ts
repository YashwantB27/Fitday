import { prisma } from './db'
import { auth } from './auth'
import { getSessionCookieUserId } from './session'
import { NextResponse } from 'next/server'

export interface UserSettings {
  units: 'kg' | 'lb'
  sound: boolean
  vibration: boolean
  defaultRestSec: number
  theme: 'light' | 'dark' | 'system'
  weekStartDay: 0 | 1 // 0=Sun, 1=Mon
  reminderTime: string // HH:mm
  timezone: string
}

export const DEFAULT_SETTINGS: UserSettings = {
  units: 'kg',
  sound: true,
  vibration: true,
  defaultRestSec: 60,
  theme: 'system',
  weekStartDay: 1,
  reminderTime: '08:00',
  timezone: 'UTC',
}

export function parseSettings(raw: string | null | undefined): UserSettings {
  if (!raw) return { ...DEFAULT_SETTINGS }
  try {
    return { ...DEFAULT_SETTINGS, ...JSON.parse(raw) }
  } catch {
    return { ...DEFAULT_SETTINGS }
  }
}

export async function resolveUser(request: Request): Promise<{ userId: string; isGuest: boolean } | null> {
  const cookieUserId = await getSessionCookieUserId()
  if (cookieUserId) {
    const exists = await prisma.user.findUnique({ where: { id: cookieUserId }, select: { id: true } })
    if (exists) return { userId: exists.id, isGuest: false }
  }

  const session = await auth()
  if (session?.user?.id) {
    return { userId: session.user.id, isGuest: false }
  }

  const guestId = request.headers.get('X-Guest-Id')
  if (guestId && guestId.length >= 6 && guestId.length <= 128) {
    await prisma.user.upsert({
      where: { id: guestId },
      update: {},
      create: {
        id: guestId,
        name: 'Guest',
        settings: JSON.stringify(DEFAULT_SETTINGS),
      },
    })
    return { userId: guestId, isGuest: true }
  }

  return null
}

// Simple in-memory rate limiter
const rateMap = new Map<string, { count: number; resetAt: number }>()

export function checkRateLimit(key: string, limit = 120, windowMs = 60_000): NextResponse | null {
  const now = Date.now()
  const entry = rateMap.get(key)
  if (!entry || now > entry.resetAt) {
    rateMap.set(key, { count: 1, resetAt: now + windowMs })
    return null
  }
  entry.count++
  if (entry.count > limit) {
    return NextResponse.json(
      { error: { code: 'RATE_LIMITED', message: 'Too many requests' } },
      { status: 429 }
    )
  }
  return null
}

