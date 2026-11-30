'use client'

import { QueryClient, QueryClientProvider, useQueryClient } from '@tanstack/react-query'
import { createContext, useContext, useEffect, useState } from 'react'
import { flushOfflineQueue } from '@/lib/api'
import { getPendingCount } from '@/lib/sync/offlineQueue'

type Theme = 'light' | 'dark' | 'system'

interface ThemeContextValue {
  theme: Theme
  setTheme: (t: Theme) => void
  resolvedTheme: 'light' | 'dark'
  isOnline: boolean
  pendingSyncCount: number
}

const ThemeContext = createContext<ThemeContextValue>({
  theme: 'system',
  setTheme: () => {},
  resolvedTheme: 'light',
  isOnline: true,
  pendingSyncCount: 0,
})

export function useAppContext() {
  return useContext(ThemeContext)
}

function SyncAndThemeManager({ children }: { children: React.ReactNode }) {
  const [theme, setThemeState] = useState<Theme>('system')
  const [resolvedTheme, setResolvedTheme] = useState<'light' | 'dark'>('light')
  const [isOnline, setIsOnline] = useState(true)
  const [pendingSyncCount, setPendingSyncCount] = useState(0)
  const qc = useQueryClient()

  useEffect(() => {
    const saved = localStorage.getItem('fitday_theme') as Theme | null
    if (saved) setThemeState(saved)
  }, [])

  useEffect(() => {
    const apply = () => {
      const prefersDark = window.matchMedia('(prefers-color-scheme: dark)').matches
      const resolved = theme === 'system' ? (prefersDark ? 'dark' : 'light') : theme
      setResolvedTheme(resolved)
      document.documentElement.classList.toggle('dark', resolved === 'dark')
    }
    apply()
    const mq = window.matchMedia('(prefers-color-scheme: dark)')
    mq.addEventListener('change', apply)
    return () => mq.removeEventListener('change', apply)
  }, [theme])

  const setTheme = (t: Theme) => {
    setThemeState(t)
    localStorage.setItem('fitday_theme', t)
  }

  useEffect(() => {
    setIsOnline(navigator.onLine)
    getPendingCount().then(setPendingSyncCount)

    const onOnline = async () => {
      setIsOnline(true)
      const count = await flushOfflineQueue().catch(() => 0)
      const remaining = await getPendingCount()
      setPendingSyncCount(remaining)
      if (count > 0) {
        qc.invalidateQueries({ queryKey: ['today'] })
        qc.invalidateQueries({ queryKey: ['stats'] })
      }
    }
    const onOffline = () => setIsOnline(false)

    window.addEventListener('online', onOnline)
    window.addEventListener('offline', onOffline)
    if (navigator.onLine) onOnline()

    return () => {
      window.removeEventListener('online', onOnline)
      window.removeEventListener('offline', onOffline)
    }
  }, [qc])

  // Register Service Worker
  useEffect(() => {
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => {})
    }
  }, [])

  return (
    <ThemeContext.Provider value={{ theme, setTheme, resolvedTheme, isOnline, pendingSyncCount }}>
      {children}
    </ThemeContext.Provider>
  )
}

export function Providers({ children }: { children: React.ReactNode }) {
  const [queryClient] = useState(
    () =>
      new QueryClient({
        defaultOptions: {
          queries: {
            staleTime: 30_000,
            retry: 1,
          },
        },
      })
  )

  return (
    <QueryClientProvider client={queryClient}>
      <SyncAndThemeManager>{children}</SyncAndThemeManager>
    </QueryClientProvider>
  )
}

