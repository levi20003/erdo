import AxeBuilder from '@axe-core/playwright'
import { expect, test } from '@playwright/test'
import { goTo, MIN, openApp, overflowing, pastSessions } from './helpers'

const SCREENS = ['Fókusz', 'Erdőm', 'Statisztika', 'Jutalmak', 'Profil']

/** A lived-in history: three weeks, a few categories, a failed block, notes. */
function history() {
  const cats = ['tanulas', 'munka', 'olvasas']
  return pastSessions(21).map((s, i) => ({
    ...s,
    categoryId: cats[i % 3],
    ...(i % 7 === 3 ? { status: 'failed', reason: 'left-app' } : {}),
    ...(i % 4 === 0 ? { note: 'Szakdolgozat' } : {}),
  }))
}

// ── Accessibility ────────────────────────────────────────────────────────────
for (const colorScheme of ['light', 'dark']) {
  test(`accessibility (axe, WCAG 2.1 AA): every screen and the main sheets, ${colorScheme}`, async ({ page }) => {
    await page.emulateMedia({ colorScheme, reducedMotion: 'reduce' })
    await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, sessions: history() })
    const audit = async (label) => {
      await page.waitForTimeout(250)
      const { violations } = await new AxeBuilder({ page }).withTags(['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa']).analyze()
      const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(' ')).join(' | ')}`)
      expect(summary, `${label} (${colorScheme})`).toEqual([])
    }
    for (const screen of SCREENS) {
      await goTo(page, screen)
      await audit(screen)
    }
    await goTo(page, 'Jutalmak')
    await page.getByRole('button', { name: /^Első hajtás részletei/ }).click()
    await audit('badge sheet')
    await page.keyboard.press('Escape')
    await goTo(page, 'Fókusz')
    await page.getByRole('button', { name: /Mire fókuszálsz|^Cél:/ }).click()
    await audit('note sheet')
    await page.keyboard.press('Escape')
    await page.getByRole('button', { name: 'Fókusz indítása' }).click()
    await page.clock.runFor(MIN)
    await audit('focus mode')
  })
}

// ── Offline ──────────────────────────────────────────────────────────────────
test('works offline once installed: reload, every screen, a whole block', async ({ page, context }) => {
  await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, sessions: history() })
  await page.waitForFunction(() => navigator.serviceWorker.controller)
  // Let the service worker finish precaching the lazy screens.
  await page.evaluate(() => navigator.serviceWorker.ready)
  await page.clock.runFor(2000)
  await context.setOffline(true)
  await page.reload()
  await expect(page.locator('section[aria-label="Pomodoro"]')).toBeVisible()
  for (const screen of SCREENS) {
    await goTo(page, screen)
    await expect(page.locator('main')).not.toBeEmpty()
  }
  await expect(page.getByRole('heading', { name: /Kitüntetések/ })).toHaveCount(0)
  await goTo(page, 'Jutalmak')
  await expect(page.getByRole('heading', { name: /Kitüntetések/ })).toBeVisible()
  await goTo(page, 'Fókusz')
  await page.getByRole('button', { name: 'Fókusz indítása' }).click()
  await page.clock.runFor(25 * MIN + 400)
  await expect(page.getByRole('status').filter({ hasText: 'Munkamenet kész' })).toBeVisible()
  await context.setOffline(false)
})

// ── Layout matrix ────────────────────────────────────────────────────────────
const VIEWPORTS = [
  [320, 568], // iPhone SE (1st gen) — the smallest we support
  [360, 740], // small Android
  [411, 899], // Pixel 9a-class
  [768, 1024], // tablet portrait
  [1024, 768], // tablet landscape
  [1440, 900], // laptop
]

for (const [width, height] of VIEWPORTS) {
  test(`layout ${width}×${height}: no sideways scroll on any screen, Start visible above the menu`, async ({ page }) => {
    await page.setViewportSize({ width, height })
    for (const colorScheme of ['dark', 'light']) {
      await page.emulateMedia({ colorScheme })
      await openApp(page, { schemaVersion: 7, prefs: { onboarded: true }, sessions: history(), draftNote: 'Egy hosszabb cél, ami nem fér ki egy keskeny telefonon sem' })
      for (const screen of SCREENS) {
        await goTo(page, screen)
        await page.waitForTimeout(200)
        expect(await overflowing(page), `${screen} ${width}×${height} ${colorScheme}`).toEqual([])
      }
      await goTo(page, 'Fókusz')
      await page.evaluate(() => window.scrollTo(0, 0))
      const start = page.getByRole('button', { name: 'Fókusz indítása' })
      // From 600 px tall up, Start is on screen without scrolling; below that it is one short scroll away.
      if (height < 600) await start.evaluate((el) => el.scrollIntoView({ block: 'center' }))
      await expect(start).toBeInViewport({ ratio: 1 })
      const box = await start.boundingBox()
      // The floating pill of the bottom menu (phones only).
      const dockBox = width < 768 ? await page.locator('nav.fixed .pointer-events-auto').boundingBox() : null
      if (dockBox) expect(box.y + box.height, `Start clears the menu at ${width}×${height}`).toBeLessThanOrEqual(dockBox.y)
    }
  })
}

// ── Keyboard only ────────────────────────────────────────────────────────────
test('keyboard only: Tab reaches the menu and Start, Enter starts, focus is always visible', async ({ page }) => {
  await openApp(page)
  const seen = new Set()
  for (let i = 0; i < 40 && !seen.has('Fókusz indítása'); i++) {
    await page.keyboard.press('Tab')
    const info = await page.evaluate(() => {
      const el = document.activeElement
      const style = getComputedStyle(el)
      return { name: el.getAttribute('aria-label') || el.textContent.trim(), outline: style.outlineStyle !== 'none' || style.boxShadow !== 'none' }
    })
    expect(info.outline, `visible focus on "${info.name}"`).toBe(true)
    seen.add(info.name)
  }
  expect(seen).toContain('Fókusz indítása')
  await page.keyboard.press('Enter')
  await expect(page.getByRole('button', { name: /Feladom/ })).toBeVisible()
})
