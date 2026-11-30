'use client'

import { clearMutations, enqueueMutation, getPendingMutations, OfflineMutation } from './sync/offlineQueue'

const GUEST_KEY = 'fitday_guest_id'

export function getGuestId(): string {
  if (typeof window === 'undefined') return ''
  let id = localStorage.getItem(GUEST_KEY)
  if (!id) {
    id = `guest-${crypto.randomUUID()}`
    localStorage.setItem(GUEST_KEY, id)
  }
  return id
}

export async function apiFetch<T = unknown>(
  url: string,
  options: RequestInit = {}
): Promise<T> {
  const guestId = getGuestId()
  const headers = new Headers(options.headers)
  if (guestId) headers.set('X-Guest-Id', guestId)
  if (options.body && !headers.has('Content-Type')) {
    headers.set('Content-Type', 'application/json')
  }

  const res = await fetch(url, {
    ...options,
    headers,
  })

  if (!res.ok) {
    const data = await res.json().catch(() => null)
    throw new Error(data?.error?.message || `Request failed (${res.status})`)
  }
  return res.json()
}

export async function queueOrFetchSetLog(payload: {
  sessionId?: string | null
  date: string
  planDayId?: string | null
  planItemId: string
  exerciseId: string
  setNumber: number
  completed: boolean
  repsDone?: number | null
  weightUsed?: number | null
  durationDoneSec?: number | null
}) {
  const clientId = crypto.randomUUID()
  const mutation: OfflineMutation = {
    clientId,
    type: 'SET_LOG',
    timestamp: Date.now(),
    payload,
  }

  if (typeof navigator !== 'undefined' && !navigator.onLine) {
    await enqueueMutation(mutation)
    return { queued: true }
  }

  try {
    let sessionId = payload.sessionId
    if (!sessionId) {
      const started = await apiFetch<{ session: { id: string } }>('/api/sessions', {
        method: 'POST',
        body: JSON.stringify({ date: payload.date, planDayId: payload.planDayId }),
      })
      sessionId = started.session.id
    }
    return await apiFetch(`/api/sessions/${sessionId}/sets/${payload.planItemId}/${payload.setNumber}`, {
      method: 'PUT',
      body: JSON.stringify({
        exerciseId: payload.exerciseId,
        completed: payload.completed,
        repsDone: payload.repsDone,
        weightUsed: payload.weightUsed,
        durationDoneSec: payload.durationDoneSec,
        clientId,
      }),
    })
  } catch {
    await enqueueMutation(mutation)
    return { queued: true }
  }
}

export async function flushOfflineQueue(): Promise<number> {
  if (typeof navigator !== 'undefined' && !navigator.onLine) return 0
  const pending = await getPendingMutations()
  if (pending.length === 0) return 0

  const res = await apiFetch<{ processedIds: string[] }>('/api/sync', {
    method: 'POST',
    body: JSON.stringify({ mutations: pending }),
  })
  if (res.processedIds?.length) {
    await clearMutations(res.processedIds)
  }
  return res.processedIds?.length ?? 0
}

