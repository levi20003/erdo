# Testing

```bash
npm run lint        # ESLint
npm test            # Vitest unit tests (≈1 s)
npm run test:e2e    # Playwright: builds the app, serves it, runs the browser suite (≈30 s)
npm run size        # bundle budget (after a build)
npm run check       # lint + unit tests + build + bundle budget
```

If Playwright can't find its own browser (e.g. in a container with a preinstalled Chromium), point it at one: `PW_CHROMIUM=/path/to/chromium npx playwright test`.

CI (`.github/workflows/ci.yml`) runs all of it on every push and pull request; the deploy workflow refuses to publish if lint or unit tests fail.

## Unit tests (`src/__tests__/`, Vitest)

| File | Covers |
| --- | --- |
| `reducer.test.js` | Start / complete / fail rules, double-dispatch, celebration → 5-min break, one id per block, guarded deletes |
| `features.test.js` | Validated prefs (incl. `__proto__`), import merge, category id immutability, feedback state, insights, feedback-prompt rules, sound settings validation, onboarding actions |
| `forest.test.js` | Day/week/month/year ranges (Monday weeks), period shifting, unlock thresholds, "next unlock" and its progress bar |
| `challenge.test.js` | Link round-trip (accents), rejection of malformed / out-of-range / oversized links, nickname cleaning, invite vs update vs own link, accept once, newer-only updates, status and leader, repair of stored challenges |
| `progress.test.js` | 50- and 90-minute presets (break length, planned length of a failed block), saved timer validation, daily goal and theme validation, levels and titles, year heat-map weeks and summary, seasons, time-of-day profile |
| `sanitize.test.js` | Repair of garbage, broken sessions/categories/timers, duplicates, ordering |
| `migrations.test.js` | Every step present, v1 → … → v7 (incl. the palette change and the session note), determinism and idempotency, newer-version data untouched |
| `storage.test.js` | Empty, corrupt JSON (copy kept), legacy (backup kept), newer version (unknown fields preserved), full quota (frees space, retries), blocked storage, no duplicate writes |
| `errorLog.test.js` | Anonymisation, entry and size caps, never throws, clearing |
| `exportData.test.js` | CSV BOM / separators / decimal marks per language, quoting, formula neutralisation, backup round-trip, emergency-file import, rejection of foreign files |
| `strictGuard.test.js` | Strict Mode with fake timers (forgiven peek, timed fail, frozen-timer fail, single verdict, no leaked timers); ticker alignment, no drift, single pending timer |
| `i18n.test.js` | Key parity HU ↔ EN, per-key fallback, units/locale/growth names switch together |
| `streak.test.js` | Streak across midnight and month boundaries, growth-stage thresholds, shields: earned every 7 days (max 2), spent on a missed day, today never breaks the run |
| `rewards.test.js` | Daily quests (deterministic per date, progress, XP and bonus), badges (earned dates, steady runs reset by a withered plant, comebacks, weekends), XP sources; replay properties: order-independent, XP never decreases, a badge once earned stays earned |

`src/__tests__/helpers/memoryStorage.js` simulates `localStorage`, including quota limits and blocked storage.

## End-to-end tests (`e2e/`, Playwright)

Run against the **production build** (service worker included), with Playwright's fake clock so a 25-minute block takes seconds.

| Spec | Scenario |
| --- | --- |
| `focus-cycle` | Start → focus mode (only timer + Give up, no pause) → forest grows, stepper advances → completion celebration → 5-min break with breathing guide → dashboard returns → persisted across reload; give-up confirmation sheet |
| `strict-and-reload` | 2 s away forgiven, 6 s away fails; block that ends while briefly away still completes; reload mid-focus fails, reload during break keeps it |
| `data` | Corrupt storage opens with warning + copy; legacy data migrated with backup; CSV export; JSON backup → wipe → restore (merge, idempotent); share card is a 1080×1350 PNG |
| `ux` | English switch persists; feedback prompt after 5 sessions, dismissable, never during focus; 375×667 phone has no horizontal overflow; reduced motion shows a still celebration |
| `screens` | First run: welcome → local profile (name + avatar) → focus choice, persisted, replayable; "sign in" restores a backup with its profile; editing the profile; picking the category from the summary card; tabs live in the URL (back button, reload); Stats empty state; My forest grown/withered counts, plant details, periods, locked collection; 10th session unlocks the birch (celebration + selectable) |
| `engage` | Theme follows the device, the header switch overrides it and survives a reload (no flash), Settings returns to System; a 50-minute block logs 50 minutes and a 10-minute break; daily goal set from the ring, goal reached and level-up shown in the celebration; a full friend challenge between two browser contexts (create → copy link → friend accepts → friend completes a session and replies → host's copy updates; own link ignored); a broken link is refused; year map day details; every screen fits a 375 px phone in light and dark |
| `update` | Against its own static server that swaps `sw.js` in memory: "Check for updates" says up to date; after a "deploy" the new worker installs and waits (the old one keeps control), the banner shows the version, one tap reloads under the new worker and confirms it, data intact; during a focus block the prompt stays hidden and appears afterwards |
| `rewards` | Rewards tab (level, XP sources, quests, shields, badge details earned and locked); a missed day covered by a shield; the focus note end to end (sheet → during the block → saved on the session → plant details → recent notes → clear); keyboard shortcuts (presets, note, help, Space starts, ignored while typing); the time-of-day card; a stored note is cleaned and capped |
| `quality` | **Accessibility**: axe (WCAG 2.1 A/AA) on all five screens, the badge and note sheets and focus mode, light and dark. **Offline**: once installed, network off → reload, every screen, a whole block. **Layout matrix**: 320×568, 360×740, 411×899, 768×1024, 1024×768, 1440×900 × five screens × two themes — no sideways scroll, Start on screen and above the dock (one scroll away below 600 px). **Keyboard only**: Tab reaches the menu and Start with a visible focus ring, Enter starts |
| `sound` | With `--autoplay-policy=user-gesture-required`: the Start tap leaves the AudioContext running, the end of the block plays the chime and vibrates; background sound loops during focus, can be switched mid-session, settings persist |

Projects: `desktop` (Chromium) and `mobile` (Chromium at 375×667, touch). Locally, `reuseExistingServer` lets you keep a preview running.

## Manual device checklist (before a release)

Automated tests run in Chromium. These need a real phone:

**Android (Chrome, installed PWA)**
- [ ] Install from the browser menu; the app opens standalone with the icon.
- [ ] Airplane mode → reopen → app loads and a full cycle works.
- [ ] Leave the phone on the table during focus: the screen stays on (wake lock).
- [ ] Switch to another app for ~2 s and come back: session continues. ~10 s: session fails.
- [ ] Lock the phone with the power button during focus: session fails on return (documented limitation).
- [ ] Share card: the native share sheet opens with the image.
- [ ] No background sound, screen on, phone on the table: at 25:00 the chime is clearly audible (media volume up) and the phone vibrates; a tap stops it.
- [ ] Background sound (rain) plays during focus and stops when the block ends.

**iOS (Safari 16.4+, Add to Home Screen)**
- [ ] Add to Home Screen; launches full screen; safe areas (notch, home bar) respected.
- [ ] Offline reopen works.
- [ ] Wake lock keeps the screen on (Safari 16.4+; support in home-screen mode has varied between iOS versions — where it's missing the app just skips it, so note the iOS version you tested).
- [ ] App switch > 5 s fails the session; < 5 s continues.
- [ ] Share card opens the share sheet (or downloads).
- [ ] CSV opens in Numbers with accents intact.
- [ ] Ring/silent switch **off**, no background sound: the chime is audible at 25:00. (With the switch on, iOS mutes web audio — expected.)
- [ ] Back button / swipe-back moves between screens instead of leaving the app.

**Android, Pixel-class phone with gesture navigation (1.4.0)**
- [ ] The dock floats just above the gesture pill, with the page colour around it; nothing is cut by the rounded display corners; with three-button navigation it sits above the buttons.
- [ ] Swipe up from the bottom edge (home) and from the side (back): neither triggers a tab by accident.
- [ ] Deploy a new version, bring the app back from the background: the "new version" banner appears; Update reloads and shows the version. Start a focus block first: no banner until it ends.

**Both platforms (1.2.0)**
- [ ] Light/dark: switch the phone's appearance while the app is open — the app follows (unless forced in Settings); no white flash when opening in dark mode.
- [ ] Challenge: create one, share the link with a second phone, accept there, complete a session, send the score back; the first phone shows it.

**Desktop**
- [ ] CSV opens in Hungarian Excel with columns split and accents intact.
- [ ] Two tabs: completing in one shows up in the other; no duplicates.
