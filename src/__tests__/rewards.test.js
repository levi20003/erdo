import { describe, expect, it } from 'vitest'
import { computeRewards, BADGES, tierOf } from '../lib/badges'
import { xpOf } from '../lib/levels'
import { ALL_QUESTS_BONUS, QUEST_XP, QUESTS, questDayXp, questProgress, questsFor } from '../lib/quests'

const at = (y, m, d, h = 12, min = 0) => new Date(y, m - 1, d, h, min).getTime()
let n = 0
const session = (start, { min = 25, status = 'completed', cat = 'tanulas' } = {}) => ({
  id: `s${n++}`,
  categoryId: cat,
  start,
  end: start + min * 60e3,
  durationSec: status === 'completed' ? min * 60 : Math.round(min * 30),
  status,
})
const badge = (r, id) => r.badges.find((b) => b.id === id)

describe('daily quests', () => {
  it('three per day — easy, medium, stretch — the same for the same date, different across dates', () => {
    const q = questsFor('2026-12-17')
    expect(q).toHaveLength(3)
    expect(q.map((id) => QUESTS[id].tier)).toEqual([0, 1, 2])
    expect(questsFor('2026-12-17')).toEqual(q)
    const week = Array.from({ length: 14 }, (_, i) => questsFor(`2026-12-${String(i + 1).padStart(2, '0')}`).join())
    expect(new Set(week).size).toBeGreaterThan(5)
  })

  it('measures progress from the day’s sessions and pays XP, with a bonus for all three', () => {
    const progress = questProgress('2026-12-17', [])
    expect(progress.every((p) => p.value === 0 && !p.done)).toBe(true)
    expect(questDayXp(progress)).toBe(0)
    expect(questDayXp(progress.map((p) => ({ ...p, done: true })))).toBe(3 * QUEST_XP + ALL_QUESTS_BONUS)
    expect(questDayXp([{ done: true }, { done: false }, { done: true }])).toBe(2 * QUEST_XP)
  })

  it('a heavy day completes every possible quest', () => {
    const day = [
      session(at(2026, 12, 17, 8), { min: 90, cat: 'a' }),
      session(at(2026, 12, 17, 10), { min: 50, cat: 'b' }),
      session(at(2026, 12, 17, 18), { cat: 'c' }),
      session(at(2026, 12, 17, 19), { cat: 'c' }),
    ]
    for (let d = 1; d <= 28; d++) {
      const key = `2026-12-${String(d).padStart(2, '0')}`
      expect(questProgress(key, day).every((q) => q.done)).toBe(true)
    }
  })
})

describe('badges', () => {
  it('nothing earned without sessions', () => {
    const r = computeRewards([], new Date(at(2026, 12, 17)))
    expect(r).toMatchObject({ badgeXp: 0, questXp: 0, minutesXp: 0, xp: 0 })
    expect(r.badges.every((b) => !b.done && b.value === 0)).toBe(true)
  })

  it('each badge knows the day it was earned', () => {
    const sessions = [session(at(2026, 12, 1, 6, 30)), session(at(2026, 12, 2, 23)), session(at(2026, 12, 3, 9), { min: 50 })]
    const r = computeRewards(sessions, new Date(at(2026, 12, 3, 20)))
    expect(badge(r, 'firstSprout')).toMatchObject({ done: true, earnedOn: '2026-12-01' })
    expect(badge(r, 'earlyBird')).toMatchObject({ done: true, earnedOn: '2026-12-01' })
    expect(badge(r, 'nightOwl')).toMatchObject({ done: true, earnedOn: '2026-12-02' })
    expect(badge(r, 'spark')).toMatchObject({ done: true, earnedOn: '2026-12-03' })
    expect(badge(r, 'deepDive').done).toBe(true)
    expect(badge(r, 'flow')).toMatchObject({ done: false, value: 0, earnedOn: null })
    expect(badge(r, 'grove')).toMatchObject({ done: false, value: 3, target: 10 })
  })

  it('a withered plant restarts the "steady" run; a long pause makes a comeback; a full weekend counts', () => {
    const steady = Array.from({ length: 12 }, (_, i) => session(at(2026, 11, 2, 8 + i)))
    const withered = session(at(2026, 11, 3, 8), { status: 'failed' })
    const r = computeRewards([...steady.slice(0, 9), withered, ...steady.slice(9).map((s, i) => session(at(2026, 11, 3, 9 + i)))], new Date(at(2026, 11, 3, 23)))
    expect(badge(r, 'steady10')).toMatchObject({ done: false, value: 9 })

    const back = computeRewards([session(at(2026, 11, 2)), session(at(2026, 11, 7))], new Date(at(2026, 11, 7, 20)))
    expect(badge(back, 'comeback').done).toBe(true)
    const notYet = computeRewards([session(at(2026, 11, 2)), session(at(2026, 11, 5))], new Date(at(2026, 11, 5, 20)))
    expect(badge(notYet, 'comeback').done).toBe(false)

    // 2026-11-07 is a Saturday.
    const weekend = computeRewards([session(at(2026, 11, 7)), session(at(2026, 11, 8))], new Date(at(2026, 11, 8, 20)))
    expect(badge(weekend, 'weekend').done).toBe(true)
  })

  it('XP adds minutes, quests and badges, and never goes down as the day goes on', () => {
    const day = [session(at(2026, 12, 17, 9)), session(at(2026, 12, 17, 10)), session(at(2026, 12, 17, 11), { status: 'failed' })]
    const r = computeRewards(day, new Date(at(2026, 12, 17, 22)))
    expect(r.minutesXp).toBe(50)
    expect(r.xp).toBe(r.minutesXp + r.questXp + r.badgeXp)
    expect(r.badgeXp).toBeGreaterThanOrEqual(10)
    const before = xpOf(day.slice(0, 2), new Date(at(2026, 12, 17, 22)))
    expect(xpOf(day, new Date(at(2026, 12, 17, 22)))).toBe(before)
  })

  it('every badge has a reachable target and a tier', () => {
    for (const b of BADGES) {
      expect(b.target).toBeGreaterThan(0)
      expect(['bronze', 'silver', 'gold']).toContain(tierOf(b))
    }
    expect(new Set(BADGES.map((b) => b.id)).size).toBe(BADGES.length)
  })
})

describe('rewards are a pure replay of the log', () => {
  // A deterministic pseudo-random month: mixed lengths, categories, hours, failures and gaps.
  const month = () => {
    let seed = 7
    const rnd = () => ((seed = (seed * 1103515245 + 12345) % 2 ** 31) / 2 ** 31)
    const out = []
    for (let day = 1; day <= 30; day++) {
      if (rnd() < 0.2) continue
      for (let k = Math.floor(rnd() * 4); k >= 0; k--) {
        const status = rnd() < 0.15 ? 'failed' : 'completed'
        out.push(session(at(2026, 3, day, 5 + Math.floor(rnd() * 18), Math.floor(rnd() * 50)), { min: [25, 50, 90][Math.floor(rnd() * 3)], status, cat: ['tanulas', 'munka', 'olvasas'][Math.floor(rnd() * 3)] }))
      }
    }
    return out.sort((a, b) => a.end - b.end)
  }
  const today = new Date(2026, 3, 2)

  it('the same log in any order gives the same rewards', () => {
    const log = month()
    const shuffled = [...log].reverse()
    expect(computeRewards(shuffled, today)).toEqual(computeRewards(log, today))
  })

  it('XP never goes down as sessions are added, failed ones included', () => {
    const log = month()
    let last = 0
    for (let i = 1; i <= log.length; i++) {
      const xp = computeRewards(log.slice(0, i), today).xp
      expect(xp).toBeGreaterThanOrEqual(last)
      last = xp
    }
  })

  it('a badge, once earned, stays earned with the same date', () => {
    const log = month()
    const before = computeRewards(log.slice(0, Math.floor(log.length / 2)), today)
    const after = computeRewards(log, today)
    for (const b of before.badges.filter((x) => x.done)) expect(badge(after, b.id)).toMatchObject({ done: true, earnedOn: b.earnedOn })
  })
})
