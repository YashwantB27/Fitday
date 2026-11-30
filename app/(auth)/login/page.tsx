'use client'

import Link from 'next/link'
import { Dumbbell } from 'lucide-react'

export default function LoginPage() {
  return (
    <div className="min-h-screen flex items-center justify-center p-4 bg-[var(--bg)] text-[var(--fg)]">
      <div className="max-w-sm w-full p-6 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-5 text-center">
        <div className="w-12 h-12 rounded-2xl bg-emerald-500 text-white flex items-center justify-center mx-auto">
          <Dumbbell className="w-6 h-6" />
        </div>
        <div>
          <h1 className="text-2xl font-bold">Sign in to FitDay</h1>
          <p className="text-sm text-[var(--muted)] mt-1">
            Sync your workouts across devices, or continue as a guest.
          </p>
        </div>

        <div className="space-y-2.5">
          <Link
            href="/api/auth/signin"
            className="block w-full py-3.5 rounded-2xl bg-emerald-500 hover:bg-emerald-600 text-white font-semibold text-sm min-h-[48px]"
          >
            Continue with Email or Google
          </Link>
          <Link
            href="/today"
            className="block w-full py-3.5 rounded-2xl bg-[var(--surface-hover)] text-sm font-medium min-h-[48px]"
          >
            Continue as Guest
          </Link>
        </div>
      </div>
    </div>
  )
}

