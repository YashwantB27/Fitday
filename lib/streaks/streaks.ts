/**
 * Streak calculation logic
 * Rest days do not break a streak (nor do they increment it unless workout is done).
 */

export interface DayActivity {
  date: string // YYYY-MM-DD
  completed: boolean
  isRestDay: boolean
}

export interface StreakResult {
  currentStreak: number
  longestStreak: number
}

function addDays(dateStr: string, delta: number): string {
  const [y, m, d] = dateStr.split('-').map(Number)
  const dt = new Date(Date.UTC(y, m - 1, d + delta))
  return dt.toISOString().slice(0, 10)
}

export function calculateStreaks(
  activities: DayActivity[],
  todayStr: string
): StreakResult {
  const map = new Map<string, DayActivity>()
  for (const a of activities) {
    map.set(a.date, a)
  }

  // Current streak: walk backwards from todayStr
  let currentStreak = 0
  let cursor = todayStr
  const todayAct = map.get(todayStr)

  // If today isn't completed yet, start checking from yesterday
  if (!todayAct?.completed) {
    cursor = addDays(todayStr, -1)
  }

  for (let i = 0; i < 3650; i++) {
    const act = map.get(cursor)
    if (act?.completed) {
      currentStreak++
      cursor = addDays(cursor, -1)
    } else if (act?.isRestDay) {
      // Rest day preserves streak without incrementing
      cursor = addDays(cursor, -1)
    } else {
      break
    }
  }

  // Longest streak across all sorted dates
  const sortedDates = Array.from(map.keys()).sort()
  let longestStreak = currentStreak
  if (sortedDates.length > 0) {
    let run = 0
    let prevDate: string | null = null
    for (const date of sortedDates) {
      if (prevDate && addDays(prevDate, 1) !== date) {
        // Gap in recorded days
        run = 0
      }
      const act = map.get(date)!
      if (act.completed) {
        run++
        if (run > longestStreak) longestStreak = run
      } else if (!act.isRestDay) {
        run = 0
      }
      prevDate = date
    }
  }

  return { currentStreak, longestStreak }
}

