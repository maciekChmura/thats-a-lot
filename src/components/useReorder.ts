import { useLayoutEffect, useRef, type PointerEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { store, type Project } from '../store'
import { prefersReducedMotion } from '../useOpenProject'
import { findColumn, measure } from './columns'

/** How close to the board's edge a dragged project makes it scroll, in px. */
const EDGE = 100
/** Scrolling speed right at the edge, in px per ms. */
const MAX_SPEED = 1.5

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

const allColumns = (board: HTMLElement) => [
  ...board.querySelectorAll<HTMLElement>('[data-project]'),
]

/** Applies a change to the board, then slides every column from where it was to its new place. */
function glide(board: HTMLElement, moved: HTMLElement, change: () => void) {
  const before = new Map(allColumns(board).map((column) => [column, column.getBoundingClientRect()]))
  const card = moved.querySelector<HTMLElement>('.card')!
  const boxShadow = getComputedStyle(card).boxShadow
  // Lists that are moved in the document lose their scroll position.
  const lists = [...board.querySelectorAll('.todos, .notes')].map((el) => [el, el.scrollTop] as const)

  for (const column of before.keys()) column.getAnimations().forEach((running) => running.cancel())
  change()
  for (const [list, top] of lists) list.scrollTop = top

  if (prefersReducedMotion()) return
  const timing = { duration: 380, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' }
  for (const column of allColumns(board)) {
    const from = before.get(column)
    if (!from) continue
    const to = column.getBoundingClientRect()
    const translate = [`${from.left - to.left}px ${from.top - to.top}px`, '0px 0px']
    if (column === moved) column.animate({ translate, zIndex: [1, 1] }, timing)
    else if (Math.abs(from.left - to.left) >= 1) column.animate({ translate }, timing)
  }
  card.animate([{ boxShadow }, {}], timing)
}

/**
 * Moves projects along the board. While one is dragged, columns only shift
 * with `translate`; the store changes once, when the project is dropped.
 */
export function useReorder(ref: RefObject<HTMLElement | null>, projects: Project[]) {
  const cancel = useRef<(() => void) | null>(null)
  const order = projects.map((project) => project.id).join()

  // Another tab changed the row, or the board is going away.
  useLayoutEffect(() => () => cancel.current?.(), [order])

  const grab = (event: PointerEvent<HTMLElement>, id: string) => {
    const board = ref.current!
    const column = findColumn(board, id)
    const size = measure(board)
    if (event.button !== 0 || cancel.current || !column || !size) return

    const { step } = size
    const columns = allColumns(board)
    const from = columns.indexOf(column)
    const startX = event.clientX
    const startScroll = board.scrollLeft
    let x = startX
    let to = from
    let time = performance.now()

    const follow = (now: number) => {
      const { left, right } = board.getBoundingClientRect()
      // Only when heading for that edge: the handle may already have been near it.
      let pull = 0
      if (x > startX + 8) pull = clamp((x - (right - EDGE)) / EDGE, 0, 1)
      if (x < startX - 8) pull = -clamp((left + EDGE - x) / EDGE, 0, 1)
      if (pull) board.scrollLeft += pull * MAX_SPEED * Math.min(now - time, 50)
      time = now

      const by = clamp(
        x - startX + board.scrollLeft - startScroll,
        -from * step,
        (columns.length - 1 - from) * step,
      )
      column.style.translate = `${by}px -3px`
      const next = from + Math.round(by / step)
      if (next !== to) {
        to = next
        columns.forEach((other, i) => {
          if (other === column) return
          const shift = i > from && i <= to ? -step : i < from && i >= to ? step : 0
          other.style.translate = shift ? `${shift}px` : ''
        })
      }
      frame = requestAnimationFrame(follow)
    }

    const end = (drop: boolean) => {
      cancelAnimationFrame(frame)
      listeners.abort()
      cancel.current = null
      glide(board, column, () => {
        delete board.dataset.dragging
        delete column.dataset.lifted
        for (const each of columns) each.style.translate = ''
        if (drop && to !== from) flushSync(() => store.moveProject(id, to))
      })
    }

    const handle: HTMLElement = event.currentTarget
    const listeners = new AbortController()
    const { signal } = listeners
    handle.setPointerCapture(event.pointerId)
    handle.addEventListener('pointermove', (move) => void (x = move.clientX), { signal })
    handle.addEventListener('pointerup', () => end(true), { signal })
    handle.addEventListener('pointercancel', () => end(false), { signal })
    window.addEventListener('keydown', (key) => key.key === 'Escape' && end(false), { signal })

    cancel.current = () => end(false)
    board.dataset.dragging = ''
    column.dataset.lifted = ''
    let frame = requestAnimationFrame(follow)
  }

  /** Moves a project one place, for the keyboard. */
  const nudge = (handle: HTMLElement, id: string, by: -1 | 1) => {
    const board = ref.current!
    const column = findColumn(board, id)
    const to = projects.findIndex((project) => project.id === id) + by
    if (cancel.current || !column || to < 0 || to >= projects.length) return
    glide(board, column, () => {
      flushSync(() => store.moveProject(id, to))
      handle.focus({ preventScroll: true })
      column.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    })
  }

  return { grab, nudge }
}
