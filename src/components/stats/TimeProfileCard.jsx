import { memo, useMemo, useState } from 'react'
import { timeProfile } from '../../lib/insights'
import { getLocale, t } from '../../lib/strings'
import { formatMinutes } from '../../lib/time'
import { useAppStore } from '../../store/AppStore'
import Card from '../ui/Card'
import Icon from '../ui/Icon'

// 1 Jan 2024 was a Monday.
const weekdayName = (i, style) => new Date(2024, 0, 1 + i).toLocaleDateString(getLocale(), { weekday: style }).replace('.', '')
const range = (p) => `${p.from}–${p.to}`
const pct = (rate) => Math.round(rate * 100)

/**
 * "When are you at your best?": completed focus minutes by part of the day (one
 * hue, magnitude only), with the success rate under each column, then the week.
 */
function TimeProfileCard({ className = '' }) {
  const { sessions } = useAppStore().state
  const profile = useMemo(() => timeProfile(sessions), [sessions])
  const [hover, setHover] = useState(null)
  const max = Math.max(...profile.parts.map((p) => p.minutes))
  const weekMax = Math.max(...profile.weekdays.map((d) => d.minutes))
  const { best, steadiest, bestDay } = profile
  const shown = hover ?? profile.parts.indexOf(best)

  return (
    <Card title={t.timeProfile.title} icon={<Icon name="clock" size={14} />} className={className}>
      {!best ? (
        <p className="text-sm text-zinc-400">{t.timeProfile.empty}</p>
      ) : (
        <>
          <ul className="flex flex-col gap-1 text-sm leading-relaxed text-zinc-300">
            <li className="flex gap-2">
              <Icon name="sparkle" size={15} className="mt-[3px] shrink-0 text-sand" />
              {t.timeProfile.best(t.timeProfile.parts[profile.parts.indexOf(best)], range(best))}
            </li>
            {steadiest && (
              <li className="flex gap-2">
                <Icon name="target" size={15} className="mt-[3px] shrink-0 text-sand" />
                {t.timeProfile.steadiest(t.timeProfile.parts[profile.parts.indexOf(steadiest)], pct(steadiest.rate))}
              </li>
            )}
          </ul>

          {/* The columns; the list underneath is the same data for screen readers. */}
          <div className="mt-5" aria-hidden="true" onMouseLeave={() => setHover(null)}>
            <div className="mb-2 flex h-5 items-baseline justify-between gap-2 text-xs">
              {shown >= 0 && (
                <>
                  <span className="font-bold text-zinc-200">
                    {t.timeProfile.parts[shown]} <span className="num font-semibold text-zinc-500">{range(profile.parts[shown])}</span>
                  </span>
                  <span className="num shrink-0 text-zinc-400">
                    {formatMinutes(Math.round(profile.parts[shown].minutes))}
                    {profile.parts[shown].rate !== null && ` · ${pct(profile.parts[shown].rate)}% ${t.timeProfile.rate}`}
                  </span>
                </>
              )}
            </div>
            <div className="grid h-28 grid-cols-7 items-end gap-[2px] border-b border-zinc-800">
              {profile.parts.map((p, i) => (
                <div
                  key={p.from}
                  onMouseEnter={() => setHover(i)}
                  onClick={() => setHover(i)}
                  className="group flex h-full cursor-default items-end px-[3px] sm:px-1.5"
                >
                  <div
                    className={`w-full rounded-t-[4px] transition-[height,opacity] duration-700 ease-out ${p === best ? 'bar-fill' : 'bg-olive-400'} ${
                      shown === i ? 'opacity-100' : 'opacity-60 group-hover:opacity-90'
                    }`}
                    style={{ height: `${max ? Math.max(p.minutes ? 4 : 0, (p.minutes / max) * 100) : 0}%` }}
                  />
                </div>
              ))}
            </div>
            <div className="mt-1.5 grid grid-cols-7 gap-[2px] text-center">
              {profile.parts.map((p) => (
                <span key={p.from} className="num text-[10px] font-semibold text-zinc-500">
                  {p.from}
                </span>
              ))}
            </div>
          </div>
          <ul className="sr-only">
            {profile.parts.map((p, i) => (
              <li key={p.from}>
                {t.timeProfile.parts[i]} ({range(p)}): {formatMinutes(Math.round(p.minutes))}
                {p.rate !== null && `, ${pct(p.rate)}% ${t.timeProfile.rate}`}
              </li>
            ))}
          </ul>

          <h3 className="eyebrow mt-6">{t.timeProfile.weekdays}</h3>
          <ol className="mt-3 grid grid-cols-7 gap-1.5">
            {profile.weekdays.map((d) => (
              <li key={d.day} className="flex flex-col items-center gap-1.5" title={`${weekdayName(d.day, 'long')}: ${formatMinutes(Math.round(d.minutes))}`}>
                <span className="flex h-12 w-full items-end overflow-hidden rounded-lg bg-zinc-800/70">
                  <span
                    className={`block w-full rounded-t-[4px] transition-[height] duration-700 ease-out ${d === bestDay ? 'bar-fill' : 'bg-olive-400/70'}`}
                    style={{ height: `${weekMax ? (d.minutes / weekMax) * 100 : 0}%` }}
                  />
                </span>
                <span className={`text-[10px] font-bold uppercase ${d === bestDay ? 'text-sand' : 'text-zinc-500'}`}>
                  {weekdayName(d.day, 'short')}
                  <span className="sr-only">: {formatMinutes(Math.round(d.minutes))}</span>
                </span>
              </li>
            ))}
          </ol>
          {bestDay && <p className="mt-3 text-xs text-zinc-400">{t.timeProfile.bestDay(weekdayName(bestDay.day, 'long'))}</p>}
        </>
      )}
    </Card>
  )
}

export default memo(TimeProfileCard)
