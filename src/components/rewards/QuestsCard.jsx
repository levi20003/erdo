import { memo, useEffect, useState } from 'react'
import { useProgress } from '../../hooks/useProgress'
import { ALL_QUESTS_BONUS, QUEST_XP } from '../../lib/quests'
import { t } from '../../lib/strings'
import { formatMinutes } from '../../lib/time'
import Card from '../ui/Card'
import Icon from '../ui/Icon'

const TIER_TONE = ['bg-olive-900 text-olive-300', 'bg-sand/15 text-sand', 'bg-[#f2a541]/15 text-[#dd7a33]']

function minutesToMidnight() {
  const now = new Date()
  const midnight = new Date(now)
  midnight.setHours(24, 0, 0, 0)
  return Math.max(1, Math.ceil((midnight - now) / 60000))
}

/** Minutes until local midnight, ticking once a minute (only while shown). */
function useMinutesToMidnight() {
  const [value, setValue] = useState(minutesToMidnight)
  useEffect(() => {
    const id = setInterval(() => setValue(minutesToMidnight()), 60000)
    return () => clearInterval(id)
  }, [])
  return value
}

/** Today's three quests with progress; `compact` for the Focus screen. */
function QuestsCard({ compact = false, className = '' }) {
  const { quests } = useProgress()
  const minutesLeft = useMinutesToMidnight()
  const doneCount = quests.filter((q) => q.done).length
  const all = doneCount === quests.length

  return (
    <Card
      title={t.rewards.quests}
      icon={<Icon name="target" size={14} />}
      className={className}
      action={
        <span className={`chip num ${all ? 'bg-olive-400 text-white' : 'bg-zinc-800 text-zinc-300'}`} aria-label={`${doneCount} / ${quests.length}`}>
          {doneCount}/{quests.length}
        </span>
      }
    >
      <ul className="flex flex-col gap-3">
        {quests.map((q) => (
          <li key={q.id} className="flex items-center gap-3">
            <span className={`grid size-9 shrink-0 place-items-center rounded-xl transition-colors duration-500 ${q.done ? 'bg-olive-400 text-white' : TIER_TONE[q.tier]}`}>
              {q.done ? <Icon name="check" size={17} strokeWidth={3} className="animate-pop-in" /> : <span className="num text-xs font-bold">{q.tier + 1}</span>}
            </span>
            <div className="min-w-0 flex-1">
              <div className="flex items-baseline justify-between gap-2">
                <p className={`truncate text-sm font-bold ${q.done ? 'text-zinc-500 line-through decoration-2' : 'text-zinc-100'}`}>{t.quests[q.id]}</p>
                <span className={`num shrink-0 text-xs font-bold ${q.done ? 'text-olive-300' : 'text-zinc-500'}`}>+{QUEST_XP} XP</span>
              </div>
              <div className="mt-1.5 flex items-center gap-2">
                <div className="h-1.5 flex-1 overflow-hidden rounded-full bg-zinc-800">
                  <div className="bar-fill h-full rounded-full transition-[width] duration-700 ease-out" style={{ width: `${(q.value / q.target) * 100}%` }} />
                </div>
                <span className="num w-14 shrink-0 text-right text-[11px] font-semibold text-zinc-500">
                  {q.id.startsWith('min') ? `${formatMinutes(q.value)}` : `${q.value}/${q.target}`}
                </span>
              </div>
            </div>
          </li>
        ))}
      </ul>
      <p className={`mt-4 flex items-center gap-1.5 text-xs font-semibold ${all ? 'text-olive-300' : 'text-zinc-500'}`}>
        <Icon name={all ? 'sparkle' : 'clock'} size={13} />
        {all ? t.rewards.allDone : compact ? t.rewards.resetIn(formatMinutes(minutesLeft)) : `${t.rewards.questsHint} ${t.rewards.resetIn(formatMinutes(minutesLeft))}.`}
      </p>
      {!all && compact && <span className="sr-only">{t.rewards.questsHint} +{ALL_QUESTS_BONUS} XP</span>}
    </Card>
  )
}

export default memo(QuestsCard)
