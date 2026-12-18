import { useMemo } from 'react'
import { computeRewards } from '../lib/badges'
import { levelOf, titleIndex } from '../lib/levels'
import { questProgress } from '../lib/quests'
import { completed, computeStreak } from '../lib/stats'
import { t } from '../lib/strings'
import { dayKey } from '../lib/time'
import { nextUnlock } from '../lib/unlocks'
import { useAppStore } from '../store/AppStore'
import { useToday } from './useToday'

/** Everything the "how am I doing" UI needs, derived from the sessions (never stored). */
export function useProgress() {
  const { sessions, prefs } = useAppStore().state
  const today = useToday()
  return useMemo(() => {
    const done = completed(sessions)
    const todays = done.filter((s) => dayKey(s.end) === today)
    // Badges, quests and XP are one replay of the log (lib/badges.js).
    const rewards = computeRewards(sessions)
    const xp = rewards.xp
    const level = levelOf(xp)
    return {
      xp,
      rewards,
      quests: questProgress(today, todays),
      level,
      title: t.levels.titles[titleIndex(level.level)],
      todayCount: todays.length,
      todayMin: todays.reduce((m, s) => m + s.durationSec / 60, 0),
      goal: prefs.dailyGoal,
      completedCount: done.length,
      streak: computeStreak(sessions),
      next: nextUnlock(done.length),
    }
  }, [sessions, today, prefs.dailyGoal])
}
