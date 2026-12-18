import { addDays, dayKey } from './time'

export const completed = (sessions) => sessions.filter((s) => s.status === 'completed')

/** { [categoryId]: minutes } for completed sessions on the given day keys. */
export function minutesByCategory(sessions, keys) {
  const out = {}
  for (const s of completed(sessions)) {
    if (keys.has(dayKey(s.end))) out[s.categoryId] = (out[s.categoryId] ?? 0) + s.durationSec / 60
  }
  return out
}

/** One bucket per day: { key, date, total, byCategory }. */
export function dailySeries(sessions, days) {
  const map = new Map(days.map((date) => [dayKey(date), { key: dayKey(date), date, total: 0, byCategory: {} }]))
  for (const s of completed(sessions)) {
    const b = map.get(dayKey(s.end))
    if (!b) continue
    const min = s.durationSec / 60
    b.total += min
    b.byCategory[s.categoryId] = (b.byCategory[s.categoryId] ?? 0) + min
  }
  return [...map.values()]
}

export const totalMinutes = (sessions) => completed(sessions).reduce((sum, s) => sum + s.durationSec / 60, 0)

/** A streak freeze is earned every this many days of a running streak… */
export const FREEZE_EVERY = 7
/** …and at most this many are held at a time. */
export const MAX_FREEZES = 2

/**
 * The daily streak, with streak freezes ("sorozatvédő").
 *
 * Walks every calendar day from the first completed session to today:
 * - a day with a completed session extends the run; every FREEZE_EVERY-th day
 *   of a run earns a freeze (at most MAX_FREEZES held);
 * - a missed day spends a freeze if there is one — the run survives (the day is
 *   "frozen": it keeps the streak alive but doesn't add to it) — otherwise the run ends;
 * - today not done yet never breaks anything: the streak stays alive until midnight.
 *
 * Everything is derived from the sessions, so it is the same on every device
 * and after a restore. Returns { current, longest, doneToday, days, frozen, freezes }.
 */
export function computeStreak(sessions, today = new Date()) {
  const days = new Set(completed(sessions).map((s) => dayKey(s.end)))
  const todayKey = dayKey(today)
  const frozen = new Set()
  let longest = 0
  let last = { run: 0, freezes: 0 }
  for (const step of streakDays(days, todayKey)) {
    if (step.frozen) frozen.add(step.key)
    longest = Math.max(longest, step.run)
    last = step
  }
  return { current: last.run, longest, doneToday: days.has(todayKey), days, frozen, freezes: last.freezes }
}

/**
 * The day-by-day walk behind computeStreak, shared with the badges: one step per
 * calendar day from the first active day to today, { key, active, frozen, run, freezes }.
 */
export function* streakDays(days, todayKey) {
  if (!days.size) return
  const [y, m, d] = [...days].sort()[0].split('-').map(Number)
  let run = 0
  let freezes = 0
  for (let cursor = new Date(y, m - 1, d); ; cursor = addDays(cursor, 1)) {
    const key = dayKey(cursor)
    if (key > todayKey) return
    const active = days.has(key)
    let frozen = false
    if (active) {
      run++
      if (run % FREEZE_EVERY === 0) freezes = Math.min(MAX_FREEZES, freezes + 1)
    } else if (key !== todayKey) {
      if (run > 0 && freezes > 0) {
        freezes--
        frozen = true
      } else run = 0
    }
    yield { key, active, frozen, run, freezes }
  }
}
