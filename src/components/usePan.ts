import { useEffect, useRef, type PointerEvent, type RefObject } from 'react'

/** How far the mouse moves before a press stops being a click, in px. */
const THRESHOLD = 5

type Field = HTMLTextAreaElement | HTMLInputElement
const FIELD = 'textarea, input:not([type="checkbox"], [type="radio"])'

/** The place in a field's text under a point on the screen. */
function caretAt(field: Field, x: number, y: number) {
  const caret = document.caretPositionFromPoint?.(x, y)
  return caret?.offsetNode === field ? caret.offset : field.value.length
}

/**
 * Drags the board sideways with the mouse, from anywhere that has no dragging of
 * its own. Touch screens already scroll that way.
 */
export function usePan(ref: RefObject<HTMLElement | null>) {
  const stop = useRef<(() => void) | null>(null)
  useEffect(() => () => stop.current?.(), [])

  return (event: PointerEvent<HTMLElement>) => {
    const board = ref.current!
    const target = event.target as Element
    if (event.pointerType !== 'mouse' || event.button !== 0 || event.ctrlKey) return
    if (board.scrollWidth <= board.clientWidth || target.closest('.handle, .grip, [popover]')) return
    const onScrollbar = event.nativeEvent.offsetX >= target.clientWidth
    if (target.matches('.todos, .notes') && onScrollbar) return
    const field = target.closest<Field>(FIELD)
    // Dragging over text that is being edited selects it.
    if (field && field === document.activeElement) return

    stop.current?.()
    const { pointerId, clientX: pressX, clientY: pressY } = event
    const caret = field && caretAt(field, pressX, pressY)
    let from: { x: number; scroll: number } | null = null

    const move = (now: globalThis.PointerEvent) => {
      if (now.buttons === 0) return end() // Released where the page could not see it.
      if (!from) {
        const across = now.clientX - pressX
        if (Math.abs(across) < THRESHOLD) return
        // Not from where the mouse is now: a quick one is already well past the threshold.
        from = { x: pressX + Math.sign(across) * THRESHOLD, scroll: board.scrollLeft }
        board.setPointerCapture(pointerId)
        board.dataset.panning = ''
      }
      board.scrollLeft = from.scroll + from.x - now.clientX
    }

    const end = () => {
      listeners.abort()
      stop.current = null
      delete board.dataset.panning
    }

    const release = () => {
      end()
      if (from) {
        // Letting go must not click what is under the mouse.
        const swallow = (click: MouseEvent) => {
          click.preventDefault()
          click.stopPropagation()
        }
        window.addEventListener('click', swallow, { capture: true })
        setTimeout(() => window.removeEventListener('click', swallow, { capture: true }))
      } else if (field) {
        field.focus({ preventScroll: true })
        field.setSelectionRange(caret, caret)
      }
    }

    // Left alone, the browser would select text along the way, and scroll the board
    // itself once the mouse leaves the window. Editing waits for the release.
    const hold = (press: MouseEvent) => {
      press.preventDefault()
      getSelection()?.removeAllRanges()
      if (document.activeElement instanceof HTMLElement) document.activeElement.blur()
    }

    const listeners = new AbortController()
    const { signal } = listeners
    window.addEventListener('mousedown', hold, { signal })
    window.addEventListener('pointermove', move, { signal })
    window.addEventListener('pointerup', release, { signal })
    window.addEventListener('pointercancel', end, { signal })
    // The browser would drag the link of a project's name.
    window.addEventListener('dragstart', (drag) => drag.preventDefault(), { signal })
    stop.current = end
  }
}
