import { useEffect, useRef } from 'react'

const typing = (el) => el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))
// A sheet that is animating out (data-state="closed") no longer counts.
const dialogOpen = () => Boolean(document.querySelector('[role="dialog"][aria-modal="true"]:not([data-state="closed"])'))

/**
 * Keyboard shortcuts for the desktop: a map of key → handler. Ignored while
 * typing, with a modifier held, or while a sheet or dialog is open, so they
 * never fire by accident. Handlers return false to let the key through.
 */
export function useShortcuts(map, enabled = true) {
  const ref = useRef(map)
  ref.current = map
  useEffect(() => {
    if (!enabled) return
    const onKey = (e) => {
      if (e.defaultPrevented || e.repeat || e.ctrlKey || e.metaKey || e.altKey || typing(e.target) || dialogOpen()) return
      const key = e.key === ' ' ? 'Space' : e.key.length === 1 ? e.key.toLowerCase() : e.key
      const handler = ref.current[key]
      if (handler && handler(e) !== false) e.preventDefault()
    }
    window.addEventListener('keydown', onKey)
    return () => window.removeEventListener('keydown', onKey)
  }, [enabled])
}
