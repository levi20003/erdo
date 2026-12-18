import { completed } from './stats'
import { dayKey } from './time'

/*
 * Daily quests: three small goals a day, the same for everyone on that date
 * (picked from the date itself), so they can be derived from the session log
 * like everything else — no state, nothing to sync, they come back after a restore.
 * One easy, one medium and one stretch goal; each pays XP, all three a bonus.
 * None of them can be "lost" again later in the day (no "don't fail" quests),
 * so XP never goes down.
 */
export const QUEST_XP = 15
export const ALL_QUESTS_BONUS = 25

const hourOf = (ms) => new Date(ms).getHours()
const minutes = (list) => list.reduce((m, s) => m + s.durationSec / 60, 0)
const categories = (list) => new Set(list.map((s) => s.categoryId)).size

export const QUESTS = {
  one: { tier: 0, target: 1, measure: (d) => d.length },
  morning: { tier: 0, target: 1, measure: (d) => d.filter((s) => hourOf(s.start) < 12).length },
  evening: { tier: 0, target: 1, measure: (d) => d.filter((s) => hourOf(s.start) >= 17).length },
  two: { tier: 1, target: 2, measure: (d) => d.length },
  min50: { tier: 1, target: 50, measure: minutes },
  twoCats: { tier: 1, target: 2, measure: categories },
  long50: { tier: 1, target: 1, measure: (d) => d.filter((s) => s.durationSec >= 50 * 60).length },
  four: { tier: 2, target: 4, measure: (d) => d.length },
  min120: { tier: 2, target: 120, measure: minutes },
  threeCats: { tier: 2, target: 3, measure: categories },
  long90: { tier: 2, target: 1, measure: (d) => d.filter((s) => s.durationSec >= 90 * 60).length },
}
const TIERS = [0, 1, 2].map((tier) => Object.keys(QUESTS).filter((id) => QUESTS[id].tier === tier))

/** FNV-1a: a small, stable hash so the same date always gets the same quests. */
function hash(text) {
  let h = 0x811c9dc5
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

/** The three quest ids of a day ("2026-12-17"): easy, medium, stretch. */
export const questsFor = (key) => TIERS.map((ids, tier) => ids[hash(`${key}#${tier}`) % ids.length])

/** Progress on a day's quests, from that day's completed sessions. */
export function questProgress(key, daySessions) {
  return questsFor(key).map((id) => {
    const { target, measure, tier } = QUESTS[id]
    const value = Math.min(target, Math.floor(measure(daySessions)))
    return { id, tier, target, value, done: value >= target }
  })
}

/** XP a day's quests are worth: QUEST_XP each, plus ALL_QUESTS_BONUS for all three. */
export function questDayXp(progress) {
  const done = progress.filter((q) => q.done).length
  return done * QUEST_XP + (done === progress.length ? ALL_QUESTS_BONUS : 0)
}

/** Completed sessions grouped by the day they ended: Map(dayKey → sessions). */
export function byDay(sessions) {
  const out = new Map()
  for (const s of completed(sessions)) {
    const key = dayKey(s.end)
    if (!out.has(key)) out.set(key, [])
    out.get(key).push(s)
  }
  return out
}
