import { expect, test } from '@playwright/test'
import { goTo, MIN, openApp, pastSessions, stored, timerCard } from './helpers'

const DAY = 864e5

test('rewards tab: level, XP sources, quests, shields and badge details', async ({ page }) => {
  await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, sessions: pastSessions(3) })
  await goTo(page, 'Jutalmak')
  await expect(page).toHaveURL(/#jutalmak$/)
  await expect(page.getByRole('heading', { name: /Kitüntetések/ })).toBeVisible()
  await expect(page.getByLabel('Honnan jön az XP?')).toContainText('Fókuszpercek')
  await expect(page.locator('section', { hasText: 'Mai küldetések' }).getByRole('listitem')).toHaveCount(3)
  await expect(page.getByRole('img', { name: '0 / 2 védő' })).toBeVisible()

  // Three sessions: the first sprout and the 3-day streak are earned, the grove is not yet.
  await page.getByRole('button', { name: /^Első hajtás részletei: Megszerezve/ }).click()
  const sheet = page.getByRole('dialog', { name: 'Első hajtás' })
  await expect(sheet).toContainText('Teljesítsd az első kört.')
  await expect(sheet).toContainText('+10 XP')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('button', { name: /^Szikra részletei: Megszerezve/ })).toBeVisible()
  await page.getByRole('button', { name: 'Liget részletei: 3/10' }).click()
  await expect(page.getByRole('dialog', { name: 'Liget' })).toContainText('3 / 10 · Még nem szerezted meg')
})

test('a missed day is covered by a streak shield earned after 7 days', async ({ page }) => {
  // Eight days in a row, ending the day before yesterday: yesterday is protected, the streak lives on.
  const sessions = pastSessions(8).map((s) => ({ ...s, end: s.end - DAY, start: s.start - DAY }))
  await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, sessions })
  await goTo(page, 'Statisztika')
  const streak = page.locator('section', { hasText: 'napos sorozat' }).first()
  await expect(streak.locator('p.num').first()).toHaveText('8')
  await expect(streak.getByText('Védett nap')).toHaveCount(1)
  await goTo(page, 'Jutalmak')
  // One earned on day 7, one spent on yesterday.
  await expect(page.getByRole('img', { name: '0 / 2 védő' })).toBeVisible()
})

test('focus note: set it, see it during the block, find it in the forest, pick it again', async ({ page }) => {
  await openApp(page)
  await page.getByRole('button', { name: 'Mire fókuszálsz?' }).click()
  const sheet = page.getByRole('dialog', { name: 'Mire fókuszálsz most?' })
  await expect(sheet.getByRole('textbox')).toBeFocused()
  await sheet.getByRole('textbox').fill('  Szakdolgozat,\n2. fejezet  ')
  await sheet.getByRole('button', { name: 'Mentés' }).click()
  await expect(page.getByRole('button', { name: 'Cél: Szakdolgozat, 2. fejezet. Módosítás' })).toBeVisible()
  expect((await stored(page)).draftNote).toBe('Szakdolgozat, 2. fejezet')

  await page.getByRole('button', { name: 'Fókusz indítása' }).click()
  await expect(timerCard(page)).toContainText('Szakdolgozat, 2. fejezet')
  await page.clock.runFor(25 * MIN + 400)
  await expect(page.getByRole('status').filter({ hasText: 'Munkamenet kész' })).toContainText('Kitüntetés: Első hajtás')
  expect((await stored(page)).sessions[0].note).toBe('Szakdolgozat, 2. fejezet')
  // The note stays for the next block.
  await page.getByRole('button', { name: /Szünet kihagyása/ }).click()
  await expect(page.getByRole('button', { name: /^Cél: Szakdolgozat/ })).toBeVisible()

  await goTo(page, 'Erdőm')
  await page.getByRole('button', { name: /^Tanulás, \d+:\d+, Kinőtt/ }).first().click()
  await expect(page.getByRole('dialog')).toContainText('Szakdolgozat, 2. fejezet')
  await page.keyboard.press('Escape')

  // Earlier notes are one tap away; clearing works.
  await goTo(page, 'Fókusz')
  await page.getByRole('button', { name: /^Cél: Szakdolgozat/ }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Törlés' }).click()
  await page.getByRole('button', { name: 'Mire fókuszálsz?' }).click()
  await page.getByRole('dialog').getByRole('button', { name: 'Szakdolgozat, 2. fejezet' }).click()
  expect((await stored(page)).draftNote).toBe('Szakdolgozat, 2. fejezet')
})

test('keyboard shortcuts: presets, note, help, and Space starts a block', async ({ page }) => {
  await openApp(page)
  await page.keyboard.press('2')
  await expect.poll(async () => (await stored(page)).prefs.preset).toBe('50')
  await expect(timerCard(page)).toContainText('50:00')
  await page.keyboard.press('1')
  await expect(timerCard(page)).toContainText('25:00')

  await page.keyboard.press('n')
  const note = page.getByRole('dialog', { name: 'Mire fókuszálsz most?' })
  await expect(note).toBeVisible()
  // Typing in the field is not a shortcut.
  await note.getByRole('textbox').pressSequentially('12 n?')
  await expect(note.getByRole('textbox')).toHaveValue('12 n?')
  await expect.poll(async () => (await stored(page)).prefs.preset).toBe('25')
  await page.keyboard.press('Escape')

  await page.keyboard.press('Shift+?')
  await expect(page.getByRole('dialog', { name: 'Billentyűparancsok' })).toContainText('Fókusz indítása')
  await page.keyboard.press('Escape')
  await expect(page.getByRole('dialog')).toHaveCount(0)

  await page.locator('body').press('Space')
  await expect.poll(async () => (await stored(page)).timer?.phase).toBe('focus')
  // During a block, Space does nothing more.
  await page.locator('body').press('Space')
  expect((await stored(page)).sessions).toHaveLength(0)
})

test('stats: "when are you at your best?" by time of day and weekday', async ({ page }) => {
  const at = (daysAgo, hour, status = 'completed') => {
    const start = new Date(Date.now() - daysAgo * DAY)
    start.setHours(hour, 0, 0, 0)
    return { id: `s${daysAgo}-${hour}`, categoryId: 'tanulas', start: start.getTime(), end: start.getTime() + 1500e3, durationSec: 1500, status, ...(status === 'failed' ? { reason: 'left-app' } : {}) }
  }
  const sessions = [at(1, 10), at(2, 10), at(3, 10), at(4, 10, 'failed'), at(2, 19), at(3, 19), at(4, 19)]
  await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, sessions })
  await goTo(page, 'Statisztika')
  const card = page.locator('section', { hasText: 'Mikor vagy a legjobb?' })
  await expect(card).toContainText('A legtöbbet délelőtt fókuszálsz (9–12).')
  await expect(card).toContainText('Este a legmegbízhatóbb: 100% sikeres.')
  await expect(card.getByRole('listitem').filter({ hasText: 'Délelőtt (9–12): 1 ó 15 p, 75% sikeres' })).toHaveCount(1)
})

test('a stored note is cleaned and capped', async ({ page }) => {
  await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, draftNote: '\u0000x\u200b'.repeat(100) })
  const s = await stored(page)
  expect(s.draftNote).toBe('x'.repeat(80))
  await expect(page.getByRole('button', { name: `Cél: ${'x'.repeat(80)}. Módosítás` })).toBeVisible()
})
