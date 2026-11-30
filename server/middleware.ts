import { NextResponse } from 'next/server'
import { auth } from './auth'

export type ApiError = {
  error: {
    code: string
    message: string
  }
}

export function errorResponse(code: string, message: string, status = 400) {
  return NextResponse.json({ error: { code, message } }, { status })
}

export async function requireAuth() {
  const session = await auth()
  if (!session?.user?.id) {
    return { userId: null, error: errorResponse('UNAUTHORIZED', 'Authentication required', 401) }
  }
  return { userId: session.user.id, error: null }
}

// Get user ID from session OR guest token header
export async function getUserId(request: Request): Promise<string | null> {
  const session = await auth()
  if (session?.user?.id) return session.user.id
  
  // Guest mode: X-Guest-Id header
  const guestId = request.headers.get('X-Guest-Id')
  return guestId || null
}

