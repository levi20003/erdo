import { Suspense, useCallback, useDeferredValue, useEffect, useMemo, useState } from 'react'
import Banners from './components/Banners'
import SessionCelebration from './components/celebration/SessionCelebration'
import ChallengeSheet from './components/challenge/ChallengeSheet'
import InviteSheet from './components/challenge/InviteSheet'
import { useChallengeInbox } from './components/challenge/useChallengeInbox'
import FocusSide from './components/focus/FocusSide'
import GoalSheet from './components/focus/GoalSheet'
import CategorySheet from './components/focus/CategorySheet'
import NoteSheet from './components/focus/NoteSheet'
import SummaryCard from './components/focus/SummaryCard'
import Hero from './components/layout/Hero'
import ShortcutsSheet from './components/settings/ShortcutsSheet'
import { useTheme } from './components/ThemeRoot'
import { BottomNav } from './components/layout/Nav'
import { AmbientPicker } from './components/sound/SoundControls'
import SessionToasts from './components/toast/SessionToasts'
import FocusView from './components/timer/FocusView'
import TimerCard from './components/timer/TimerCard'
import Sheet, { useRetained } from './components/ui/Sheet'
import { useFullscreen } from './hooks/useFullscreen'
import { usePomodoro } from './hooks/usePomodoro'
import { useShortcuts } from './hooks/useShortcuts'
import { useTab } from './hooks/useTab'
import { HERO_COLOR, PAGE_COLOR, useThemeColor } from './hooks/useThemeColor'
import { useToday } from './hooks/useToday'
import { computeInsights } from './lib/insights'
import { lazyScreen } from './lib/lazy'
import { PRESET_IDS } from './lib/config'
import { unlockAudio } from './lib/sound'
import { completed, computeStreak, totalMinutes } from './lib/stats'
import { t } from './lib/strings'
import { useAppStore } from './store/AppStore'

// Everything but the Focus screen loads on demand (the service worker still precaches it for offline use)…
const SCREENS = {
  share: () => import('./components/share/SharePanel'),
  forest: () => import('./components/forest/ForestView'),
  stats: () => import('./components/stats/StatsView'),
  rewards: () => import('./components/rewards/RewardsView'),
  settings: () => import('./components/settings/SettingsView'),
  onboarding: () => import('./components/onboarding/Onboarding'),
}
const SharePanel = lazyScreen(SCREENS.share)
const ForestView = lazyScreen(SCREENS.forest)
const StatsView = lazyScreen(SCREENS.stats)
const RewardsView = lazyScreen(SCREENS.rewards)
const SettingsView = lazyScreen(SCREENS.settings)
const Onboarding = lazyScreen(SCREENS.onboarding)
// …and is fetched in the background once the app is idle, so switching tabs is instant.
const preloadScreens = () => Object.values(SCREENS).forEach((load) => load().catch(() => {}))
const sheetFallback = <div className="h-40 animate-pulse rounded-3xl bg-zinc-800/40" />

/*
 * Five screens — Focus, My forest, Stats, Rewards, Profile — behind a floating
 * tab bar on phones and header tabs on larger screens. During a focus block
 * everything but the timer steps away (no header, no tabs).
 */
export default function App() {
  const { state, actions } = useAppStore()
  const { sessions } = state
  const pomodoro = usePomodoro() // single timer instance shared by the card and Focus View
  const focusView = useFullscreen()
  const today = useToday()
  const [tab, setTab] = useTab()
  const [share, setShare] = useState(null) // null | { scope }
  const [soundOpen, setSoundOpen] = useState(false)
  const [goalOpen, setGoalOpen] = useState(false)
  const [categoriesOpen, setCategoriesOpen] = useState(false)
  const [noteOpen, setNoteOpen] = useState(false)
  const [shortcutsOpen, setShortcutsOpen] = useState(false)
  const [challenge, setChallenge] = useState(undefined) // undefined: closed · null: new · object: send score
  const shownShare = useRetained(share)
  const shownChallenge = useRetained(challenge === undefined ? undefined : { c: challenge })
  const { invite, closeInvite } = useChallengeInbox()

  useEffect(() => {
    const idle = window.requestIdleCallback ?? ((fn) => setTimeout(fn, 1200))
    const cancel = window.cancelIdleCallback ?? clearTimeout
    const id = idle(preloadScreens)
    return () => cancel(id)
  }, [])

  const focusMode = pomodoro.timer?.phase === 'focus'
  const onboarding = !state.prefs.onboarded && !focusMode
  // The menu reacts at once; the screen itself swaps as soon as it is ready (no loading flash in between).
  const shownTab = useDeferredValue(tab)
  const screen = focusMode ? 'focus' : shownTab
  const navTab = focusMode ? 'focus' : tab

  // Keyboard (desktop). Starting is a key press, so it also unlocks audio for the end-of-block chime.
  const idleOnFocus = !pomodoro.timer && screen === 'focus' && !onboarding && Boolean(state.selectedCategoryId)
  const start = () => {
    if (!idleOnFocus) return false
    unlockAudio()
    actions.startFocus()
  }
  useShortcuts(
    {
      Space: start,
      s: start,
      n: () => (idleOnFocus ? setNoteOpen(true) : false),
      f: () => (screen === 'focus' && !focusView.open ? focusView.enter() : false),
      m: () => (screen === 'focus' ? setSoundOpen(true) : false),
      '?': () => setShortcutsOpen(true),
      ...Object.fromEntries(PRESET_IDS.map((id, i) => [String(i + 1), () => (idleOnFocus ? actions.setPref('preset', id) : false)])),
    },
    !onboarding,
  )
  const theme = useTheme()
  // The status bar matches what is under it: the green header, or the plain page in focus mode. (The introduction sets its own.)
  useThemeColor(onboarding ? null : focusMode || focusView.open ? PAGE_COLOR[theme] : HERO_COLOR[theme])
  const goFocus = useCallback(() => setTab('focus'), [setTab])
  const openShareAll = useCallback(() => setShare({ scope: null }), [])
  const openShare = useCallback((scope) => setShare({ scope }), [])
  const openGoal = useCallback(() => setGoalOpen(true), [])
  const openCategories = useCallback(() => setCategoriesOpen(true), [])
  const openNote = useCallback(() => setNoteOpen(true), [])
  const openShortcuts = useCallback(() => setShortcutsOpen(true), [])
  const openChallenge = useCallback((c) => setChallenge(c), [])

  const stats = useMemo(() => {
    const done = completed(sessions).length
    return {
      streak: computeStreak(sessions),
      totalMin: totalMinutes(sessions),
      completedCount: done,
      failedCount: sessions.length - done,
      insights: computeInsights(sessions),
    }
  }, [sessions, today]) // eslint-disable-line react-hooks/exhaustive-deps -- `today` re-derives the streak at midnight

  return (
    <>
      {/* Inert behind Focus View and the introduction: no focus, clicks or screen-reader access. */}
      <div inert={focusView.open || onboarding ? '' : undefined} className="min-h-dvh overflow-x-clip">
        {!focusMode && <Hero screen={screen} tab={navTab} onTab={setTab} />}
        <div
          className={`relative mx-auto flex w-full max-w-6xl flex-col gap-4 px-3 min-[400px]:px-4 sm:px-6 ${
            focusMode ? 'min-h-dvh pb-[max(1rem,env(safe-area-inset-bottom))] pt-[max(0.75rem,env(safe-area-inset-top))]' : '-mt-12 pb-[calc(7rem+env(safe-area-inset-bottom))] md:pb-10'
          }`}
        >
          {!focusMode && <Banners />}

          <main key={screen} className={focusMode ? 'mx-auto flex w-full max-w-xl flex-1 flex-col justify-center' : 'min-w-0 animate-fade-up'}>
            {screen === 'focus' && (
              // Phones and tablets: summary, timer, then the rest. Desktop: the timer on the left, right under
              // the header (so Start is on screen), with the summary heading the column beside it.
              <div
                className={
                  focusMode
                    ? 'mx-auto flex w-full max-w-xl flex-1 flex-col justify-center'
                    : 'mx-auto grid w-full max-w-xl gap-4 lg:max-w-5xl lg:grid-cols-[minmax(0,1fr)_20rem] lg:grid-rows-[auto_1fr] lg:items-start'
                }
              >
                {!focusMode && <SummaryCard onCategories={openCategories} onGoal={openGoal} className="min-w-0 lg:col-start-2 lg:row-start-1" />}
                <TimerCard
                  pomodoro={pomodoro}
                  onFullscreen={focusView.enter}
                  onSound={() => setSoundOpen(true)}
                  onNote={openNote}
                  className={focusMode ? 'min-h-[min(46rem,calc(100dvh-2rem))] justify-center' : 'lg:col-start-1 lg:row-span-2 lg:row-start-1'}
                />
                {!focusMode && <FocusSide onOpen={setTab} onChallenge={openChallenge} className="lg:col-start-2 lg:row-start-2" />}
              </div>
            )}
            <Suspense fallback={sheetFallback}>
              {screen === 'forest' && <ForestView onStartFocus={goFocus} onShare={openShare} />}
              {screen === 'rewards' && <RewardsView />}
              {screen === 'stats' && <StatsView stats={stats} onShare={openShareAll} onStartFocus={goFocus} onChallenge={openChallenge} quiet={pomodoro.celebrating} />}
              {screen === 'settings' && (
                <>
                  <SettingsView onGoal={openGoal} onShortcuts={openShortcuts} />
                  <p className="mt-6 text-center text-xs text-zinc-500">{t.footer}</p>
                </>
              )}
            </Suspense>
          </main>
        </div>
      </div>

      {!focusMode && !onboarding && <BottomNav tab={navTab} onChange={setTab} />}
      {focusView.open && <FocusView pomodoro={pomodoro} onExit={focusView.exit} />}
      <SessionCelebration celebrating={pomodoro.celebrating} />
      <Sheet open={soundOpen} onClose={() => setSoundOpen(false)} title={t.sound.title}>
        <AmbientPicker />
      </Sheet>
      <GoalSheet open={goalOpen} onClose={() => setGoalOpen(false)} />
      <CategorySheet open={categoriesOpen} onClose={() => setCategoriesOpen(false)} />
      <NoteSheet open={noteOpen} onClose={() => setNoteOpen(false)} />
      <ShortcutsSheet open={shortcutsOpen} onClose={() => setShortcutsOpen(false)} />
      <ChallengeSheet open={challenge !== undefined} onClose={() => setChallenge(undefined)} challenge={shownChallenge?.c ?? null} />
      <InviteSheet invite={onboarding ? null : invite} onClose={closeInvite} onAccepted={() => setTab('stats')} />
      <Sheet open={share !== null} onClose={() => setShare(null)} title={t.share.title}>
        <Suspense fallback={sheetFallback}>{shownShare && <SharePanel scope={shownShare.scope} />}</Suspense>
      </Sheet>
      {onboarding && (
        <Suspense fallback={<div className="fixed inset-0 z-[70] bg-zinc-950" />}>
          <Onboarding onDone={goFocus} />
        </Suspense>
      )}
      <SessionToasts />
    </>
  )
}
