import { describe, expect, it } from 'vitest'
import { DEFAULT_AVATAR, DEFAULT_DAILY_GOAL, DEFAULT_SOUND, SCHEMA_VERSION } from '../lib/config'
import { MIGRATION_STEPS, migrate, storedVersion } from '../lib/migrations'
import { sanitizeState } from '../lib/sanitize'

const legacy = {
  categories: [{ id: 'a', name: 'Tanulás', color: '#5f6239' }],
  sessions: [{ id: 's1', categoryId: 'a', start: 0, end: 1_500_000, durationSec: 1500, status: 'completed' }],
  prefs: { breakGuide: 'stretch' },
}

describe('migrations', () => {
  it('has a step for every version below the current one', () => {
    for (let v = 1; v < SCHEMA_VERSION; v++) expect(typeof MIGRATION_STEPS[v]).toBe('function')
  })

  it('treats unversioned data as version 1', () => {
    expect(storedVersion(legacy)).toBe(1)
    expect(storedVersion({ ...legacy, schemaVersion: 'x' })).toBe(1)
  })

  it('upgrades legacy data and keeps the user’s choices', () => {
    const { data, from, newer } = migrate(legacy)
    expect(from).toBe(1)
    expect(newer).toBe(false)
    expect(data.schemaVersion).toBe(SCHEMA_VERSION)
    expect(data.prefs).toMatchObject({ breakGuide: 'stretch', lang: 'hu' })
    expect(data.sessions).toEqual(legacy.sessions)
  })

  it('is deterministic and idempotent', () => {
    const once = migrate(legacy).data
    expect(migrate(legacy).data).toEqual(once)
    expect(migrate(once).data).toEqual(once)
  })

  it('does not touch data from a newer app version', () => {
    const future = { ...legacy, schemaVersion: SCHEMA_VERSION + 1, garden: [1, 2] }
    const result = migrate(future)
    expect(result.newer).toBe(true)
    expect(result.data).toBe(future)
  })

  it('sanitizeState runs migrations and assigns growth items to old categories', () => {
    const s = sanitizeState(legacy)
    expect(s.schemaVersion).toBe(SCHEMA_VERSION)
    expect(s.categories[0].growth).toBe('tolgy')
    expect(s.prefs).toEqual({
      breakGuide: 'stretch',
      lang: 'hu',
      feedback: null,
      onboarded: true,
      sound: DEFAULT_SOUND,
      theme: 'system',
      preset: '25',
      dailyGoal: DEFAULT_DAILY_GOAL,
      nickname: '',
      avatar: DEFAULT_AVATAR,
    })
    expect(s.challenges).toEqual([])
  })

  it('2 → 3: existing users skip the introduction, new ones see it', () => {
    const used = migrate({ schemaVersion: 2, sessions: legacy.sessions, prefs: { lang: 'en' } }).data
    expect(used.prefs).toMatchObject({ lang: 'en', onboarded: true, sound: DEFAULT_SOUND })
    const unused = migrate({ schemaVersion: 2, sessions: [] }).data
    expect(unused.prefs.onboarded).toBe(false)
    expect(sanitizeState(null).prefs.onboarded).toBe(false)
  })

  it('3 → 4: follows the device theme, keeps 25/5, daily goal of four, no challenges', () => {
    const v3 = { schemaVersion: 3, sessions: legacy.sessions, prefs: { lang: 'en', onboarded: true, sound: DEFAULT_SOUND } }
    const { data } = migrate(v3)
    expect(data.prefs).toMatchObject({ lang: 'en', onboarded: true, theme: 'system', preset: '25', dailyGoal: 4, nickname: '' })
    expect(data.challenges).toEqual([])
    expect(data.sessions).toEqual(legacy.sessions)
  })

  it('4 → 5: the local profile gets the default avatar, the nickname stays', () => {
    const { data } = migrate({ schemaVersion: 4, prefs: { nickname: 'Levi', theme: 'dark' } })
    expect(data.prefs).toMatchObject({ nickname: 'Levi', theme: 'dark', avatar: 'sprout' })
  })

  it('5 → 6: old palette colours become the new ones; custom colours stay', () => {
    const { data } = migrate({
      schemaVersion: 5,
      categories: [
        { id: 'a', name: 'A', color: '#7D8247', growth: 'tolgy' },
        { id: 'b', name: 'B', color: '#123456', growth: 'gomba' },
      ],
    })
    expect(data.categories.map((c) => c.color)).toEqual(['#62a16a', '#123456'])
    expect(migrate({ schemaVersion: 5 }).data.categories).toBeUndefined()
  })

  it('6 → 7: an empty draft note; sessions untouched', () => {
    const { data } = migrate({ schemaVersion: 6, sessions: legacy.sessions })
    expect(data.draftNote).toBe('')
    expect(data.sessions).toEqual(legacy.sessions)
  })
})
