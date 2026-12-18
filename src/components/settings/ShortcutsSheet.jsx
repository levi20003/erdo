import { t } from '../../lib/strings'
import Sheet from '../ui/Sheet'

export const SHORTCUTS = [
  [['Space', 'S'], 'start'],
  [['N'], 'note'],
  [['1', '2', '3'], 'presets'],
  [['M'], 'sound'],
  [['F'], 'fullscreen'],
  [['?'], 'help'],
]

const Key = ({ children }) => (
  <kbd className="num inline-grid min-w-8 place-items-center rounded-lg border border-b-[3px] border-zinc-700 bg-zinc-950 px-2 py-1 text-xs font-bold text-zinc-200">{children}</kbd>
)

/** The keyboard shortcuts, listed. */
export default function ShortcutsSheet({ open, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title={t.shortcuts.title} description={t.shortcuts.hint}>
      <dl className="flex flex-col divide-y divide-zinc-800">
        {SHORTCUTS.map(([keys, id]) => (
          <div key={id} className="flex min-h-12 items-center justify-between gap-4 py-2">
            <dt className="text-sm font-semibold text-zinc-200">{t.shortcuts[id]}</dt>
            <dd className="flex shrink-0 gap-1.5">
              {keys.map((k) => (
                <Key key={k}>{k === 'Space' ? '␣' : k}</Key>
              ))}
            </dd>
          </div>
        ))}
      </dl>
    </Sheet>
  )
}
