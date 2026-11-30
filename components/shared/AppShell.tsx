'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { CalendarDays, Dumbbell, History, Settings, WifiOff } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useAppContext } from './Providers'

const NAV_ITEMS = [
  { href: '/today', label: 'Today', icon: Dumbbell },
  { href: '/plan', label: 'Plan', icon: CalendarDays },
  { href: '/history', label: 'History', icon: History },
  { href: '/settings', label: 'Settings', icon: Settings },
]

export function AppShell({ children }: { children: React.ReactNode }) {
  const pathname = usePathname()
  const { isOnline, pendingSyncCount } = useAppContext()

  return (
    <div className="min-h-screen bg-[var(--bg)] text-[var(--fg)] flex flex-col md:flex-row">
      {/* Desktop Sidebar */}
      <aside className="hidden md:flex md:w-64 md:flex-col md:fixed md:inset-y-0 border-r border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl p-4">
        <div className="flex items-center gap-2.5 px-3 py-3 mb-6">
          <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-purple-600 to-violet-600 flex items-center justify-center text-white font-bold text-lg shadow-md shadow-purple-500/30">
            F
          </div>
          <div>
            <span className="font-bold text-lg tracking-tight">FitDay</span>
            <p className="text-xs text-[var(--muted)]">Daily Exercise</p>
          </div>
        </div>

        <nav className="flex-1 space-y-1.5" aria-label="Main navigation">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(`${item.href}/`)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex items-center gap-3 px-3.5 py-3 rounded-xl text-sm font-medium transition-all min-h-[48px]',
                  active
                    ? 'bg-purple-500/20 text-purple-700 dark:text-purple-300 border border-purple-500/30 shadow-sm'
                    : 'text-[var(--muted)] hover:bg-[var(--surface-hover)] hover:text-[var(--fg)]'
                )}
              >
                <Icon className="w-5 h-5" />
                {item.label}
              </Link>
            )
          })}
        </nav>

        {!isOnline && (
          <div className="mt-auto p-3 rounded-xl bg-amber-500/15 text-amber-600 dark:text-amber-400 text-xs flex items-center gap-2">
            <WifiOff className="w-4 h-4 shrink-0" />
            <span>Offline mode {pendingSyncCount > 0 ? `(${pendingSyncCount} queued)` : ''}</span>
          </div>
        )}
      </aside>

      {/* Main Content */}
      <main className="flex-1 md:pl-64 pb-24 md:pb-10">
        {!isOnline && (
          <div className="md:hidden bg-amber-500/15 text-amber-700 dark:text-amber-300 px-4 py-2 text-xs font-medium flex items-center justify-center gap-2">
            <WifiOff className="w-3.5 h-3.5" />
            <span>Offline — workouts saved locally{pendingSyncCount > 0 ? ` (${pendingSyncCount} pending)` : ''}</span>
          </div>
        )}
        <div className="max-w-2xl mx-auto px-4 pt-5 pb-6">{children}</div>
      </main>

      {/* Mobile Bottom Tab Bar */}
      <nav
        aria-label="Mobile navigation"
        className="md:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[var(--border)] bg-[var(--surface)] backdrop-blur-xl pb-safe"
      >
        <div className="grid grid-cols-4 h-16">
          {NAV_ITEMS.map((item) => {
            const active = pathname === item.href || pathname?.startsWith(`${item.href}/`)
            const Icon = item.icon
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  'flex flex-col items-center justify-center gap-1 text-xs font-medium min-h-[48px] transition-colors',
                  active
                    ? 'text-purple-600 dark:text-purple-400'
                    : 'text-[var(--muted)]'
                )}
              >
                <Icon className={cn('w-5 h-5', active && 'stroke-[2.5]')} />
                <span>{item.label}</span>
              </Link>
            )
          })}
        </div>
      </nav>
    </div>
  )
}

