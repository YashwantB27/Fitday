'use client'

import { useQuery, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { Download, LogOut, Moon, Sun, Monitor, UserCheck, Volume2, Vibrate } from 'lucide-react'
import { apiFetch } from '@/lib/api'
import { useAppContext } from '@/components/shared/Providers'
import { cn } from '@/lib/utils'
import Link from 'next/link'

interface SettingsData {
  settings: {
    units: 'kg' | 'lb'
    sound: boolean
    vibration: boolean
    defaultRestSec: number
    theme: 'light' | 'dark' | 'system'
    weekStartDay: 0 | 1
    reminderTime: string
  }
  user: {
    id: string
    email: string | null
    name: string | null
    isGuest: boolean
  }
}

export default function SettingsPage() {
  const router = useRouter()
  const qc = useQueryClient()
  const { theme, setTheme } = useAppContext()

  const handleLogout = async () => {
    await apiFetch('/api/auth/logout', { method: 'POST' }).catch(() => {})
    qc.clear()
    router.push('/login')
  }

  const { data, isLoading } = useQuery<SettingsData>({
    queryKey: ['settings'],
    queryFn: () => apiFetch('/api/settings'),
  })

  const updateSetting = async (patch: Partial<SettingsData['settings']>) => {
    await apiFetch('/api/settings', {
      method: 'PATCH',
      body: JSON.stringify(patch),
    })
    qc.invalidateQueries({ queryKey: ['settings'] })
  }

  const exportJson = async () => {
    const today = await apiFetch('/api/today')
    const stats = await apiFetch('/api/stats/summary')
    const blob = new Blob([JSON.stringify({ today, stats }, null, 2)], { type: 'application/json' })
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = `fitday-export-${new Date().toISOString().slice(0, 10)}.json`
    a.click()
  }

  if (isLoading || !data) {
    return <div className="h-64 rounded-2xl bg-[var(--surface)] animate-pulse" />
  }

  const s = data.settings

  return (
    <div className="space-y-6">
      <div>
        <h1 className="text-2xl font-bold tracking-tight">Settings</h1>
        <p className="text-xs text-[var(--muted)]">Customize your workout experience</p>
      </div>

      {/* Account Card */}
      <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between gap-3">
        <div>
          <div className="font-semibold text-sm">
            {data.user.isGuest ? 'Guest Mode' : data.user.name || data.user.email}
          </div>
          <div className="text-xs text-[var(--muted)]">
            {data.user.isGuest ? 'Data stored locally & synced to guest profile' : data.user.email}
          </div>
        </div>
        {data.user.isGuest ? (
          <Link
            href="/login"
            className="px-4 py-2 rounded-xl bg-emerald-500 text-white text-xs font-semibold min-h-[40px] flex items-center"
          >
            Sign In
          </Link>
        ) : (
          <button
            onClick={handleLogout}
            className="px-3.5 py-2 rounded-xl border border-[var(--border)] text-xs font-semibold flex items-center gap-1.5 min-h-[40px] hover:bg-[var(--surface-hover)]"
          >
            <LogOut className="w-3.5 h-3.5" /> Sign Out
          </button>
        )}
      </div>

      {/* Personalization Link */}
      <Link
        href="/personalize"
        className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] flex items-center justify-between hover:bg-[var(--surface-hover)] transition-colors"
      >
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-emerald-500/15 text-emerald-500 flex items-center justify-center">
            <UserCheck className="w-5 h-5" />
          </div>
          <div>
            <div className="font-semibold text-sm">Body Details & Goal</div>
            <div className="text-xs text-[var(--muted)]">Update height, weight, and regenerate your plan</div>
          </div>
        </div>
        <span className="text-xs font-semibold text-emerald-500">Edit</span>
      </Link>

      {/* Theme */}
      <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-3">
        <span className="text-sm font-semibold block">Theme</span>
        <div className="grid grid-cols-3 gap-2">
          {(
            [
              { id: 'light', label: 'Light', icon: Sun },
              { id: 'dark', label: 'Dark', icon: Moon },
              { id: 'system', label: 'System', icon: Monitor },
            ] as const
          ).map((opt) => {
            const Icon = opt.icon
            const active = theme === opt.id
            return (
              <button
                key={opt.id}
                onClick={() => {
                  setTheme(opt.id)
                  updateSetting({ theme: opt.id })
                }}
                className={cn(
                  'py-2.5 px-3 rounded-xl border text-xs font-semibold flex items-center justify-center gap-1.5 min-h-[44px]',
                  active
                    ? 'bg-emerald-500 text-white border-emerald-500'
                    : 'bg-[var(--bg)] border-[var(--border)]'
                )}
              >
                <Icon className="w-4 h-4" /> {opt.label}
              </button>
            )
          })}
        </div>
      </div>

      {/* Preferences */}
      <div className="p-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] space-y-4">
        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Weight Units</span>
          <div className="flex gap-1.5">
            {(['kg', 'lb'] as const).map((u) => (
              <button
                key={u}
                onClick={() => updateSetting({ units: u })}
                className={cn(
                  'px-3.5 py-1.5 rounded-xl text-xs font-semibold uppercase min-h-[38px]',
                  s.units === u ? 'bg-emerald-500 text-white' : 'bg-[var(--bg)] border border-[var(--border)]'
                )}
              >
                {u}
              </button>
            ))}
          </div>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium flex items-center gap-2">
            <Volume2 className="w-4 h-4 text-[var(--muted)]" /> Timer Sound
          </span>
          <button
            role="switch"
            aria-checked={s.sound}
            onClick={() => updateSetting({ sound: !s.sound })}
            className={cn('w-12 h-7 rounded-full p-1 transition-colors', s.sound ? 'bg-emerald-500' : 'bg-[var(--border)]')}
          >
            <div className={cn('w-5 h-5 rounded-full bg-white transition-transform', s.sound ? 'translate-x-5' : 'translate-x-0')} />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium flex items-center gap-2">
            <Vibrate className="w-4 h-4 text-[var(--muted)]" /> Vibration
          </span>
          <button
            role="switch"
            aria-checked={s.vibration}
            onClick={() => updateSetting({ vibration: !s.vibration })}
            className={cn('w-12 h-7 rounded-full p-1 transition-colors', s.vibration ? 'bg-emerald-500' : 'bg-[var(--border)]')}
          >
            <div className={cn('w-5 h-5 rounded-full bg-white transition-transform', s.vibration ? 'translate-x-5' : 'translate-x-0')} />
          </button>
        </div>

        <div className="flex items-center justify-between">
          <span className="text-sm font-medium">Default Rest (sec)</span>
          <input
            type="number"
            min={0}
            max={300}
            value={s.defaultRestSec}
            onChange={(e) => updateSetting({ defaultRestSec: Number(e.target.value) || 60 })}
            className="w-20 px-3 py-1.5 rounded-xl bg-[var(--bg)] border border-[var(--border)] text-sm text-right"
          />
        </div>
      </div>

      {/* Export */}
      <button
        onClick={exportJson}
        className="w-full py-3.5 px-4 rounded-2xl bg-[var(--surface)] border border-[var(--border)] font-medium text-sm flex items-center justify-center gap-2 min-h-[48px]"
      >
        <Download className="w-4 h-4" /> Export Data (JSON)
      </button>
    </div>
  )
}

