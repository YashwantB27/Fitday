import { NextResponse } from 'next/server'
import { z } from 'zod'
import { prisma } from '@/server/db'
import { resolveUser } from '@/server/user'
import { errorResponse } from '@/server/middleware'

const createExerciseSchema = z.object({
  name: z.string().min(1).max(100),
  muscleGroup: z.string().min(1).max(50),
  type: z.enum(['REPS', 'TIMED']),
  defaultSets: z.number().int().min(1).max(20).default(3),
  defaultReps: z.number().int().min(1).max(200).nullable().optional(),
  defaultDurationSec: z.number().int().min(5).max(3600).nullable().optional(),
  defaultRestSec: z.number().int().min(0).max(600).default(60),
  instructions: z.string().max(500).optional(),
})

export async function GET(request: Request) {
  const user = await resolveUser(request)
  const { searchParams } = new URL(request.url)
  const q = searchParams.get('q')?.trim().toLowerCase() || ''
  const muscle = searchParams.get('muscle')?.trim().toLowerCase() || ''
  const type = searchParams.get('type')?.trim().toUpperCase() || ''

  const exercises = await prisma.exercise.findMany({
    where: {
      AND: [
        {
          OR: [
            { isCustom: false },
            ...(user ? [{ ownerId: user.userId }] : []),
          ],
        },
        ...(muscle && muscle !== 'all' ? [{ muscleGroup: muscle }] : []),
        ...(type === 'REPS' || type === 'TIMED' ? [{ type: type as 'REPS' | 'TIMED' }] : []),
      ],
    },
    orderBy: [{ isCustom: 'desc' }, { name: 'asc' }],
  })

  const filtered = q
    ? exercises.filter(
        (e) =>
          e.name.toLowerCase().includes(q) ||
          e.muscleGroup.toLowerCase().includes(q)
      )
    : exercises

  return NextResponse.json({ exercises: filtered })
}

export async function POST(request: Request) {
  const user = await resolveUser(request)
  if (!user) return errorResponse('UNAUTHORIZED', 'Authentication required', 401)

  const body = await request.json().catch(() => null)
  const parsed = createExerciseSchema.safeParse(body)
  if (!parsed.success) {
    return errorResponse('VALIDATION_ERROR', parsed.error.issues[0]?.message || 'Invalid input', 400)
  }

  const exercise = await prisma.exercise.create({
    data: {
      ...parsed.data,
      isCustom: true,
      ownerId: user.userId,
    },
  })

  return NextResponse.json({ exercise }, { status: 201 })
}

