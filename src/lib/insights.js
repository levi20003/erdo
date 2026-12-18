import { addDays, dayKey, startOfDay } from './time'
import { completed } from './stats'

/*
 * "My progress" numbers, derived on the device from the session log. Nothing
 * extra is recorded: this is the only analytics FocusGrove has.
 */
export function computeInsights(sessions, now = new Date()) {
  const done = completed(sessions)
  const todayStart = startOfDay(now).getTime()
  const windowStart = addDays(todayStart, -6).getTime() // last 7 days including today
  const prevStart = addDays(todayStart, -13).getTime()

  let last7 = 0
  let prev7 = 0
  const perDay = new Map()
  const perCategory = new Map()
  for (const s of done) {
    const min = s.durationSec / 60
    if (s.end >= windowStart) last7 += min
    else if (s.end >= prevStart) prev7 += min
    const key = dayKey(s.end)
    perDay.set(key, (perDay.get(key) ?? 0) + min)
    perCategory.set(s.categoryId, (perCategory.get(s.categoryId) ?? 0) + min)
  }

  const totalMin = [...perDay.values()].reduce((a, b) => a + b, 0)
  const activeDays = perDay.size
  const best = [...perDay.entries()].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? 1 : -1))[0]
  const favorite = [...perCategory.entries()].sort((a, b) => b[1] - a[1])[0]

  return {
    last7Min: last7,
    // null when there is nothing to compare with (avoids a meaningless "+∞%").
    deltaPct: prev7 > 0 ? Math.round(((last7 - prev7) / prev7) * 100) : null,
    activeDays,
    avgPerActiveDayMin: activeDays ? totalMin / activeDays : 0,
    bestDay: best ? { key: best[0], min: best[1] } : null,
    favoriteCategoryId: favorite?.[0] ?? null,
  }
}

/** Parts of the day by start hour: [from, to). */
export const DAY_PARTS = [
  [0, 6],
  [6, 9],
  [9, 12],
  [12, 15],
  [15, 18],
  [18, 21],
  [21, 24],
]

/**
 * "When are you at your best?" — focus minutes and success rate by part of the
 * day (by start time), and minutes by weekday (Monday first).
 * best: the part with the most completed minutes; steadiest: the part with the
 * highest success rate among those tried at least 3 times.
 */
export function timeProfile(sessions) {
  const parts = DAY_PARTS.map(([from, to]) => ({ from, to, minutes: 0, attempts: 0, completed: 0, rate: null }))
  const weekdays = Array.from({ length: 7 }, (_, day) => ({ day, minutes: 0, completed: 0 }))
  for (const s of sessions) {
    const start = new Date(s.start)
    const part = parts.find((p) => start.getHours() >= p.from && start.getHours() < p.to)
    part.attempts++
    if (s.status !== 'completed') continue
    part.completed++
    part.minutes += s.durationSec / 60
    const wd = weekdays[(new Date(s.end).getDay() + 6) % 7]
    wd.minutes += s.durationSec / 60
    wd.completed++
  }
  for (const p of parts) p.rate = p.attempts ? p.completed / p.attempts : null
  const best = [...parts].filter((p) => p.completed).sort((a, b) => b.minutes - a.minutes)[0] ?? null
  const steadiest = [...parts].filter((p) => p.attempts >= 3).sort((a, b) => b.rate - a.rate || b.attempts - a.attempts)[0] ?? null
  const bestDay = [...weekdays].filter((d) => d.completed).sort((a, b) => b.minutes - a.minutes)[0] ?? null
  return { parts, weekdays, best, steadiest, bestDay }
}
