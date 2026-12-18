import { useMemo, useState } from 'react'
import { useCountUp } from '../../hooks/useCountUp'
import { useProgress } from '../../hooks/useProgress'
import { BADGE_GROUPS, tierOf } from '../../lib/badges'
import { FREEZE_EVERY, MAX_FREEZES } from '../../lib/stats'
import { getLocale, t } from '../../lib/strings'
import { parseDayKey } from '../../lib/time'
import Card from '../ui/Card'
import Icon from '../ui/Icon'
import Ring from '../ui/Ring'
import SectionTitle from '../ui/SectionTitle'
import Sheet, { useRetained } from '../ui/Sheet'
import Medal from './Medal'
import QuestsCard from './QuestsCard'

const longDate = (key) => parseDayKey(key).toLocaleDateString(getLocale(), { year: 'numeric', month: 'long', day: 'numeric' })

/** Level, and where the XP came from. */
function LevelCard() {
  const { level, title, rewards } = useProgress()
  const into = Math.round(useCountUp(level.xp - level.floor, { duration: 1200 }))
  const sources = [
    ['clock', t.rewards.fromFocus, rewards.minutesXp],
    ['target', t.rewards.fromQuests, rewards.questXp],
    ['trophy', t.rewards.fromBadges, rewards.badgeXp],
  ]
  return (
    <section className="pale-card animate-fade-up p-5">
      <span aria-hidden="true" className="absolute -right-10 -top-14 -z-10 h-36 w-44 rounded-[48%_52%_40%_60%/55%_45%_55%_45%] bg-white/45 dark:bg-white/5" />
      <div className="flex items-center gap-4">
        <Ring value={level.progress} size={84} stroke={7} gradient={['#f2a541', '#d64545']} track="rgb(var(--pale-ink) / 0.1)" glow>
          <span className="flex flex-col items-center leading-none">
            <span className="num font-display text-3xl font-bold">{level.level}</span>
            <span className="mt-0.5 text-[10px] font-bold uppercase tracking-[0.12em] opacity-60">{t.level.unit}</span>
          </span>
        </Ring>
        <div className="min-w-0 flex-1">
          <p className="truncate font-display text-2xl font-bold leading-tight">{title}</p>
          <div className="mt-2 h-2 overflow-hidden rounded-full bg-black/10 dark:bg-white/10">
            <div className="bar-fill h-full rounded-full transition-[width] duration-1000 ease-out" style={{ width: `${Math.max(3, level.progress * 100)}%` }} />
          </div>
          <p className="num mt-1.5 text-xs font-semibold opacity-75">
            {t.level.xp(into, level.next - level.floor)} · {t.level.toNext(level.next - level.xp)}
          </p>
        </div>
      </div>
      <dl aria-label={t.rewards.xpSources} className="mt-4 grid grid-cols-3 divide-x divide-black/10 rounded-2xl bg-white/50 py-2.5 ring-1 ring-black/5 dark:divide-white/10 dark:bg-white/5 dark:ring-white/10">
        {sources.map(([icon, label, xp]) => (
          <div key={label} className="flex flex-col items-center gap-0.5 px-1 text-center">
            <dd className="num flex items-center gap-1 font-display text-lg font-bold leading-tight">
              <Icon name={icon} size={14} className="opacity-60" />
              {xp}
            </dd>
            <dt className="text-[11px] font-semibold leading-tight opacity-70">{label}</dt>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Streak shields: how many are held, and how far the next one is. */
function ShieldCard() {
  const { streak } = useProgress()
  const toNext = FREEZE_EVERY - (streak.current % FREEZE_EVERY)
  return (
    <Card title={t.rewards.shield} icon={<Icon name="shield" size={14} />}>
      <div className="flex items-center gap-4">
        <div className="flex gap-2" aria-label={t.rewards.shieldsHeld(streak.freezes)} role="img">
          {Array.from({ length: MAX_FREEZES }, (_, i) => (
            <span
              key={i}
              className={`grid size-14 place-items-center rounded-2xl transition-colors ${i < streak.freezes ? 'bg-[linear-gradient(180deg,#7cc4e4,#3d8db5)] text-white shadow-[0_8px_18px_-10px_rgb(61_141_181/0.9)]' : 'bg-zinc-800 text-zinc-600'}`}
            >
              <Icon name="shield" size={26} strokeWidth={2} className={i < streak.freezes ? 'animate-pop-in' : ''} />
            </span>
          ))}
        </div>
        <div className="min-w-0">
          <p className="num font-display text-xl font-bold text-zinc-50">{t.rewards.shieldsHeld(streak.freezes)}</p>
          <p className="text-xs font-semibold text-zinc-500">{streak.freezes >= MAX_FREEZES ? t.rewards.shieldFull : t.rewards.shieldNext(toNext)}</p>
        </div>
      </div>
      <p className="hint mt-4">{t.rewards.shieldHint}</p>
    </Card>
  )
}

/** All badges by group; tap one for the details. */
function BadgesSection() {
  const { rewards } = useProgress()
  const [open, setOpen] = useState(null)
  const shown = useRetained(open)
  const groups = useMemo(() => BADGE_GROUPS.map((g) => [g, rewards.badges.filter((b) => b.group === g)]), [rewards.badges])
  const earned = rewards.badges.filter((b) => b.done).length

  return (
    <section className="flex flex-col gap-3">
      <SectionTitle>
        {t.rewards.badges} <span className="num ml-1 text-base text-zinc-500">{earned}/{rewards.badges.length}</span>
      </SectionTitle>
      <p className="-mt-2 px-1 text-sm text-zinc-500">{t.rewards.badgesHint}</p>
      <div className="grid gap-3 md:grid-cols-2">
        {groups.map(([group, list], gi) => (
          <Card key={group} title={t.rewards.groups[group]} className="animate-fade-up" style={{ animationDelay: `${gi * 50}ms` }}>
            <ul className="grid grid-cols-3 gap-x-2 gap-y-4 sm:grid-cols-4 md:grid-cols-3 xl:grid-cols-4">
              {list.map((b) => {
                const text = t.badges[b.id]
                return (
                  <li key={b.id}>
                    <button
                      type="button"
                      onClick={() => setOpen(b)}
                      aria-label={`${t.rewards.open(text.name)}: ${b.done ? t.rewards.earned(longDate(b.earnedOn)) : `${b.value}/${b.target}`}`}
                      className="press group flex w-full flex-col items-center gap-1.5 text-center"
                    >
                      <Medal badge={b} size={60} className="transition-transform duration-300 ease-spring group-hover:-rotate-6 group-hover:scale-105" />
                      <span className={`line-clamp-2 text-xs font-bold leading-tight ${b.done ? 'text-zinc-100' : 'text-zinc-500'}`}>{text.name}</span>
                      {!b.done && (
                        <span className="num text-[10px] font-semibold text-zinc-500">
                          {b.value}/{b.target}
                        </span>
                      )}
                    </button>
                  </li>
                )
              })}
            </ul>
          </Card>
        ))}
      </div>
      <Sheet open={open !== null} onClose={() => setOpen(null)} title={shown ? t.badges[shown.id].name : ''}>
        {shown && <BadgeDetails badge={shown} />}
      </Sheet>
    </section>
  )
}

function BadgeDetails({ badge }) {
  const text = t.badges[badge.id]
  return (
    <div className="flex flex-col items-center gap-4 text-center">
      <Medal badge={badge} size={112} className="animate-pop-in" />
      <p className="text-base font-semibold text-zinc-200">{text.desc}</p>
      <div className="flex flex-wrap justify-center gap-2">
        <span className="chip bg-zinc-800 px-3 py-1.5 text-zinc-300">{t.rewards.tiers[tierOf(badge)]}</span>
        <span className="chip bg-sand/15 px-3 py-1.5 text-sand">{t.rewards.xp(badge.xp)}</span>
        <span className="chip bg-zinc-800 px-3 py-1.5 text-zinc-300">{t.rewards.groups[badge.group]}</span>
      </div>
      {badge.done ? (
        <p className="chip bg-olive-900 px-3 py-1.5 text-olive-300">
          <Icon name="check" size={13} strokeWidth={3} /> {t.rewards.earned(longDate(badge.earnedOn))}
        </p>
      ) : (
        <div className="w-full max-w-xs">
          <div className="h-2.5 overflow-hidden rounded-full bg-zinc-800">
            <div className="bar-fill h-full rounded-full" style={{ width: `${Math.max(3, (badge.value / badge.target) * 100)}%` }} />
          </div>
          <p className="num mt-1.5 text-sm font-semibold text-zinc-400">
            {badge.value} / {badge.target} · {t.rewards.locked}
          </p>
        </div>
      )}
    </div>
  )
}

/** The Rewards screen: level and XP sources, today's quests, streak shields, badges. */
export default function RewardsView() {
  return (
    <div className="flex flex-col gap-6">
      <div className="grid items-start gap-4 md:grid-cols-2">
        <div className="flex flex-col gap-4">
          <LevelCard />
          <div className="animate-fade-up [animation-delay:60ms]">
            <ShieldCard />
          </div>
        </div>
        <div className="animate-fade-up [animation-delay:90ms] md:mt-0">
          <QuestsCard />
        </div>
      </div>
      <BadgesSection />
    </div>
  )
}
