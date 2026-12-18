import { useMemo, useState } from 'react'
import { MAX_NOTE } from '../../lib/config'
import { t } from '../../lib/strings'
import { useAppStore } from '../../store/AppStore'
import Icon from '../ui/Icon'
import Sheet from '../ui/Sheet'

const RECENT = 6

/** "What are you focusing on?": one line for the next blocks, with recent ones a tap away. */
export default function NoteSheet({ open, onClose }) {
  return (
    <Sheet open={open} onClose={onClose} title={t.note.title} description={t.note.hint}>
      {open && <NoteForm onDone={onClose} />}
    </Sheet>
  )
}

function NoteForm({ onDone }) {
  const { state, actions } = useAppStore()
  const [text, setText] = useState(state.draftNote)
  // The latest distinct notes, newest first.
  const recent = useMemo(() => {
    const seen = new Set()
    const out = []
    for (let i = state.sessions.length - 1; i >= 0 && out.length < RECENT; i--) {
      const note = state.sessions[i].note
      if (note && !seen.has(note.toLowerCase())) {
        seen.add(note.toLowerCase())
        out.push(note)
      }
    }
    return out
  }, [state.sessions])
  const save = (value) => {
    actions.setDraftNote(value)
    onDone()
  }

  return (
    <form
      className="flex flex-col gap-4"
      onSubmit={(e) => {
        e.preventDefault()
        save(text)
      }}
    >
      <label className="flex flex-col gap-2">
        <span className="sr-only">{t.note.title}</span>
        <input
          value={text}
          maxLength={MAX_NOTE}
          onChange={(e) => setText(e.target.value)}
          placeholder={t.note.placeholder}
          enterKeyHint="done"
          className="input"
          data-autofocus
        />
      </label>
      {recent.length > 0 && (
        <div className="flex flex-col gap-2">
          <span className="eyebrow">{t.note.recent}</span>
          <div className="flex flex-wrap gap-2">
            {recent.map((note) => (
              <button key={note} type="button" onClick={() => save(note)} className="press max-w-full truncate rounded-full border border-zinc-700 bg-zinc-900 px-3.5 py-2 text-sm font-semibold text-zinc-300 hover:border-zinc-600 hover:text-zinc-100">
                {note}
              </button>
            ))}
          </div>
        </div>
      )}
      <div className="flex gap-2">
        {state.draftNote && (
          <button type="button" onClick={() => save('')} className="btn-ghost min-h-12 flex-1">
            <Icon name="close" size={15} /> {t.note.clear}
          </button>
        )}
        <button type="submit" className="btn-primary min-h-12 flex-[2]">
          {t.note.save}
        </button>
      </div>
    </form>
  )
}
