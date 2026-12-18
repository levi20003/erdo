import { byDay, questDayXp, questProgress } from './quests'
import { completed, streakDays } from './stats'
import { addDays, dayKey, parseDayKey } from './time'

/*
 * Badges ("kitüntetések"): milestones earned by focusing, each worth extra XP.
 * Like levels and quests they are derived from the session log by replaying it
 * day by day, so every badge also knows the day it was earned.
 *
 * value(facts) is the progress towards `target`; facts are cumulative up to
 * and including the day being replayed.
 */
export const BADGE_GROUPS = ['growth', 'streak', 'depth', 'time', 'discipline', 'variety']

export const BADGES = [
  { id: 'firstSprout', group: 'growth', icon: 'sprout', xp: 10, target: 1, value: (f) => f.completed },
  { id: 'grove', group: 'growth', icon: 'tree', xp: 25, target: 10, value: (f) => f.completed },
  { id: 'woods', group: 'growth', icon: 'tree', xp: 50, target: 50, value: (f) => f.completed },
  { id: 'wildwood', group: 'growth', icon: 'tree', xp: 100, target: 150, value: (f) => f.completed },
  { id: 'ancient', group: 'growth', icon: 'tree', xp: 200, target: 500, value: (f) => f.completed },
  { id: 'hours10', group: 'growth', icon: 'clock', xp: 40, target: 10, value: (f) => Math.floor(f.minutes / 60) },
  { id: 'hours100', group: 'growth', icon: 'clock', xp: 150, target: 100, value: (f) => Math.floor(f.minutes / 60) },
  { id: 'spark', group: 'streak', icon: 'flame', xp: 15, target: 3, value: (f) => f.longestRun },
  { id: 'campfire', group: 'streak', icon: 'flame', xp: 40, target: 7, value: (f) => f.longestRun },
  { id: 'eternalFlame', group: 'streak', icon: 'flame', xp: 120, target: 30, value: (f) => f.longestRun },
  { id: 'forestFire', group: 'streak', icon: 'flame', xp: 300, target: 100, value: (f) => f.longestRun },
  { id: 'deepDive', group: 'depth', icon: 'target', xp: 25, target: 1, value: (f) => f.deep },
  { id: 'flow', group: 'depth', icon: 'bolt', xp: 50, target: 1, value: (f) => f.flow },
  { id: 'marathon', group: 'depth', icon: 'trophy', xp: 60, target: 240, value: (f) => Math.floor(f.bestDayMin) },
  { id: 'earlyBird', group: 'time', icon: 'sun', xp: 20, target: 1, value: (f) => f.early },
  { id: 'nightOwl', group: 'time', icon: 'moon', xp: 20, target: 1, value: (f) => f.late },
  { id: 'weekend', group: 'time', icon: 'calendar', xp: 25, target: 1, value: (f) => f.weekends },
  { id: 'steady10', group: 'discipline', icon: 'check', xp: 40, target: 10, value: (f) => f.bestClean },
  { id: 'steady50', group: 'discipline', icon: 'check', xp: 120, target: 50, value: (f) => f.bestClean },
  { id: 'comeback', group: 'discipline', icon: 'refresh', xp: 15, target: 1, value: (f) => f.comebacks },
  { id: 'versatile', group: 'variety', icon: 'leaf', xp: 20, target: 3, value: (f) => f.categories.size },
  { id: 'questDay', group: 'variety', icon: 'sparkle', xp: 30, target: 1, value: (f) => f.questDays },
  { id: 'questWeek', group: 'variety', icon: 'sparkle', xp: 80, target: 7, value: (f) => f.questDays },
]

/** Bronze, silver or gold, by how much the badge is worth. */
export const tierOf = (badge) => (badge.xp >= 100 ? 'gold' : badge.xp >= 40 ? 'silver' : 'bronze')

const COMEBACK_GAP_DAYS = 3

/**
 * Replays the log: everything earned up to `today`.
 * Returns { badges: [{ ...badge, value, done, earnedOn }], badgeXp, questXp, questDays, minutesXp, xp }.
 */
export function computeRewards(sessions, today = new Date()) {
  const todayKey = dayKey(today)
  const done = completed(sessions)
  const perDay = byDay(sessions)
  // Every session (failed ones too) by day, in order — for the "no withered plant" runs.
  const allByDay = new Map()
  for (const s of [...sessions].sort((a, b) => a.end - b.end)) {
    const key = dayKey(s.end)
    if (!allByDay.has(key)) allByDay.set(key, [])
    allByDay.get(key).push(s)
  }

  const facts = { completed: 0, minutes: 0, longestRun: 0, deep: 0, flow: 0, bestDayMin: 0, early: 0, late: 0, weekends: 0, bestClean: 0, comebacks: 0, categories: new Set(), questDays: 0 }
  const earnedOn = new Map()
  let clean = 0
  let questXp = 0
  let lastActive = null

  for (const step of streakDays(new Set(perDay.keys()), todayKey)) {
    const day = perDay.get(step.key) ?? []
    for (const s of allByDay.get(step.key) ?? []) {
      if (s.status !== 'completed') {
        clean = 0
        continue
      }
      clean++
      facts.bestClean = Math.max(facts.bestClean, clean)
      facts.completed++
      facts.minutes += s.durationSec / 60
      facts.categories.add(s.categoryId)
      if (s.durationSec >= 50 * 60) facts.deep++
      if (s.durationSec >= 90 * 60) facts.flow++
      const hour = new Date(s.start).getHours()
      if (hour < 7) facts.early++
      if (hour >= 22) facts.late++
    }
    if (step.active) {
      facts.bestDayMin = Math.max(facts.bestDayMin, day.reduce((m, s) => m + s.durationSec / 60, 0))
      // Sunday with a completed session on the Saturday before it.
      if (parseDayKey(step.key).getDay() === 0 && perDay.has(dayKey(addDays(parseDayKey(step.key), -1)))) facts.weekends++
      if (lastActive && parseDayKey(step.key) - parseDayKey(lastActive) > COMEBACK_GAP_DAYS * 864e5) facts.comebacks++
      lastActive = step.key
      const quests = questProgress(step.key, day)
      questXp += questDayXp(quests)
      if (quests.every((q) => q.done)) facts.questDays++
    }
    facts.longestRun = Math.max(facts.longestRun, step.run)
    for (const b of BADGES) if (!earnedOn.has(b.id) && b.value(facts) >= b.target) earnedOn.set(b.id, step.key)
  }

  const badges = BADGES.map((b) => {
    const value = Math.min(b.target, b.value(facts))
    return { ...b, value, done: earnedOn.has(b.id), earnedOn: earnedOn.get(b.id) ?? null }
  })
  const badgeXp = badges.reduce((sum, b) => sum + (b.done ? b.xp : 0), 0)
  const minutesXp = Math.floor(done.reduce((m, s) => m + s.durationSec / 60, 0))
  return { badges, badgeXp, questXp, questDays: facts.questDays, minutesXp, xp: minutesXp + questXp + badgeXp }
}
