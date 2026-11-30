'use client'

import { useState } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { useQueryClient } from '@tanstack/react-query'
import { Dumbbell, Lock, Mail, User } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { cn } from '@/lib/utils'

export default function LoginPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const [mode, setMode] = useState<'login' | 'register'>('login')
  const [name, setName] = useState('')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault()
    setError('')
    setLoading(true)
    try {
      const endpoint = mode === 'login' ? '/api/auth/login' : '/api/auth/register'
      const body = mode === 'login' ? { email, password } : { name, email, password }
      const res = await apiFetch<{ needsPersonalization: boolean }>(endpoint, {
        method: 'POST',
        body: JSON.stringify(body),
      })
      qc.clear()
      router.push(res.needsPersonalization ? '/personalize' : '/today')
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Authentication failed')
    } finally {
      setLoading(false)
    }
  }

  return (
    <div className="min-h-screen flex items-center justify-center p-4 text-[var(--fg)]">
      <div className="max-w-md w-full p-6 rounded-3xl glass space-y-6">
        <div className="text-center space-y-2">
          <div className="w-12 h-12 rounded-2xl bg-gradient-to-br from-purple-600 to-violet-600 text-white flex items-center justify-center mx-auto shadow-lg shadow-purple-500/30">
            <Dumbbell className="w-6 h-6" />
          </div>
          <h1 className="text-2xl font-bold tracking-tight">
            {mode === 'login' ? 'Welcome back' : 'Create your FitDay account'}
          </h1>
          <p className="text-sm text-[var(--muted)]">
            {mode === 'login'
              ? 'Sign in to access your personalized workout plan'
              : 'Get a custom workout plan tailored to your body & goals'}
          </p>
        </div>

        {/* Mode Toggle */}
        <div className="grid grid-cols-2 p-1 rounded-xl bg-[var(--bg)] border border-[var(--border)]">
          <button
            type="button"
            onClick={() => {
              setMode('login')
              setError('')
            }}
            className={cn(
              'py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px]',
              mode === 'login' ? 'bg-[var(--surface)] text-[var(--fg)] shadow-sm' : 'text-[var(--muted)]'
            )}
          >
            Sign In
          </button>
          <button
            type="button"
            onClick={() => {
              setMode('register')
              setError('')
            }}
            className={cn(
              'py-2 rounded-lg text-sm font-semibold transition-colors min-h-[40px]',
              mode === 'register' ? 'bg-[var(--surface)] text-[var(--fg)] shadow-sm' : 'text-[var(--muted)]'
            )}
          >
            Sign Up
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-3.5">
          {mode === 'register' && (
            <div className="relative">
              <User className="w-4 h-4 absolute left-3.5 top-3.5 text-[var(--muted)]" />
              <input
                type="text"
                required
                placeholder="Full name"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm min-h-[48px]"
              />
            </div>
          )}

          <div className="relative">
            <Mail className="w-4 h-4 absolute left-3.5 top-3.5 text-[var(--muted)]" />
            <input
              type="email"
              required
              placeholder="Email address"
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm min-h-[48px]"
            />
          </div>

          <div className="relative">
            <Lock className="w-4 h-4 absolute left-3.5 top-3.5 text-[var(--muted)]" />
            <input
              type="password"
              required
              minLength={6}
              placeholder="Password (min 6 characters)"
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full pl-10 pr-4 py-3 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm min-h-[48px]"
            />
          </div>

          {error && (
            <p className="text-xs text-red-500 bg-red-500/10 px-3 py-2 rounded-xl">{error}</p>
          )}

          <button
            type="submit"
            disabled={loading}
            className="w-full py-3.5 rounded-2xl bg-gradient-to-r from-purple-600 to-violet-600 hover:from-purple-500 hover:to-violet-500 disabled:opacity-60 text-white font-semibold text-sm min-h-[50px] transition-all shadow-lg shadow-purple-500/25"
          >
            {loading
              ? mode === 'login'
                ? 'Signing in...'
                : 'Creating account...'
              : mode === 'login'
              ? 'Sign In'
              : 'Create Account & Personalize'}
          </button>
        </form>

        <div className="relative flex items-center justify-center text-xs text-[var(--muted)]">
          <span className="bg-[var(--surface)] px-2 z-10">or</span>
          <div className="absolute inset-x-0 h-px bg-[var(--border)]" />
        </div>

        <Link
          href="/personalize"
          className="block w-full py-3 rounded-2xl bg-[var(--surface-hover)] text-center text-sm font-medium min-h-[48px] flex items-center justify-center"
        >
          Continue as Guest
        </Link>
      </div>
    </div>
  )
}
