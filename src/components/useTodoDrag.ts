import { useEffect, useMemo, useRef, useState, type PointerEvent, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { placeTodo, store, type Project, type Status } from '../store'
import { prefersReducedMotion } from '../useRoute'

/** How close to the edge of a scrolling list a dragged todo makes it scroll, in px. */
const EDGE = 56
/** Scrolling speed right at the edge, in px per ms. */
const MAX_SPEED = 0.8

type Place = { status: Status; index: number }

const clamp = (value: number, min: number, max: number) => Math.max(min, Math.min(max, value))

const findRow = (list: HTMLElement, id: string) =>
  list.querySelector<HTMLElement>(`[data-glide="${CSS.escape(id)}"]`)

/** Where a row belongs on the screen, whatever animation it is in the middle of. */
const topOf = (list: HTMLElement, row: HTMLElement) =>
  list.getBoundingClientRect().top + row.offsetTop - list.scrollTop

function findScroller(list: HTMLElement) {
  for (let el: HTMLElement | null = list; el; el = el.parentElement) {
    const scrolls = /auto|scroll/.test(getComputedStyle(el).overflowY)
    if (scrolls && el.scrollHeight > el.clientHeight + 1) return el
  }
  return null
}

/**
 * The place where a dragged todo would sit closest to a height on the screen.
 * It counts from the list without that todo, so where it is now makes no difference.
 */
function closestPlace(list: HTMLElement, own: HTMLElement, y: number): Place {
  const sections: [Status, HTMLElement | null][] = [
    ['doing', list.querySelector<HTMLElement>('.doing') ?? list],
    ['todo', list.querySelector<HTMLElement>('.next')],
  ]
  let closest: Place = { status: 'doing', index: 0 }
  let distance = Infinity
  /** How far the todo itself pushes down the sections after its own. */
  let push = 0

  for (const [status, section] of sections) {
    const start = section?.querySelector<HTMLElement>(':scope > :is(ul, .hint)')
    if (!section || !start) continue
    const rows = [...section.querySelectorAll<HTMLElement>(':scope > ul > .todo')]
    const others = rows.filter((row) => row !== own)

    let top = topOf(list, start) - push
    for (let index = 0; index <= others.length; index++) {
      const away = Math.abs(top + own.offsetHeight / 2 - y)
      if (away < distance) {
        distance = away
        closest = { status, index }
      }
      top += others[index]?.offsetHeight ?? 0
    }

    if (rows.length > others.length) {
      // Without it, an empty Doing shows a hint as tall as a todo of one line.
      const line = parseFloat(getComputedStyle(own).lineHeight)
      const oneLine = own.offsetHeight - own.querySelector<HTMLElement>('.todo-text')!.offsetHeight + line
      push = own.offsetHeight - (others.length === 0 ? oneLine : 0)
    }
  }
  return closest
}

/**
 * Moves todos within a list and between its sections. While one is dragged, a
 * copy follows the pointer and `todos` already has the row in its new place;
 * the store changes once, when the todo is dropped.
 */
export function useTodoDrag(ref: RefObject<HTMLElement | null>, project: Project) {
  const [lifted, setLifted] = useState<(Place & { id: string }) | null>(null)
  const cancel = useRef<(() => void) | null>(null)
  const todos = useMemo(
    () =>
      lifted ? placeTodo(project.todos, lifted.id, lifted.status, lifted.index) : project.todos,
    [project.todos, lifted],
  )

  useEffect(() => () => cancel.current?.(), [])

  const grab = (event: PointerEvent<HTMLElement>, id: string) => {
    const list = ref.current!
    if (event.button !== 0 || cancel.current) return
    // Saves the text being edited, which may be this todo's.
    flushSync(() => (document.activeElement as HTMLElement | null)?.blur())
    const row = findRow(list, id)
    if (!row) return

    const box = row.getBoundingClientRect()
    const start = closestPlace(list, row, box.top + box.height / 2)
    const startY = event.clientY
    let place = start
    let y = startY
    let time = performance.now()

    const copy = row.cloneNode(true) as HTMLElement
    copy.classList.add('todo-copy')
    copy.inert = true
    delete copy.dataset.glide
    Object.assign(copy.style, {
      left: `${box.left}px`,
      top: `${box.top}px`,
      width: `${box.width}px`,
    })
    list.closest('.card')!.append(copy)

    const scroller = findScroller(list)
    const follow = (now: number) => {
      const { top, bottom } = (scroller ?? list).getBoundingClientRect()
      if (scroller) {
        // Only when heading for that edge: the todo may already have been near it.
        let pull = 0
        if (y > startY + 8) pull = clamp((y - (bottom - EDGE)) / EDGE, 0, 1)
        if (y < startY - 8) pull = -clamp((top + EDGE - y) / EDGE, 0, 1)
        if (pull) scroller.scrollTop += pull * MAX_SPEED * Math.min(now - time, 50)
      }
      time = now

      const at = clamp(box.top + y - startY, top - box.height / 3, bottom - (box.height * 2) / 3)
      copy.style.translate = `0 ${at - box.top}px`
      const own = findRow(list, id)
      const next = own ? closestPlace(list, own, at + box.height / 2) : place
      if (next.status !== place.status || next.index !== place.index) {
        place = next
        flushSync(() => setLifted({ id, ...next }))
      }
      frame = requestAnimationFrame(follow)
    }

    const end = (drop: boolean) => {
      cancelAnimationFrame(frame)
      listeners.abort()
      cancel.current = null
      delete list.dataset.dragging
      const from = copy.getBoundingClientRect().top
      const { boxShadow, backgroundColor } = getComputedStyle(copy)
      copy.remove()
      const moved = place.status !== start.status || place.index !== start.index
      flushSync(() => {
        setLifted(null)
        if (drop && moved) store.moveTodo(project.id, id, place.status, place.index)
      })

      const landed = findRow(list, id)
      if (!landed || prefersReducedMotion()) return
      landed.getAnimations().forEach((running) => running.cancel())
      landed.animate(
        {
          translate: [`0 ${from - topOf(list, landed)}px`, '0 0'],
          boxShadow: [boxShadow, '0 0 0 0 transparent'],
          backgroundColor: [backgroundColor, getComputedStyle(landed).backgroundColor],
          zIndex: [2, 2],
        },
        { duration: 300, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    }

    // On the list, because the row is replaced when it moves to another section.
    list.setPointerCapture(event.pointerId)
    const listeners = new AbortController()
    const { signal } = listeners
    list.addEventListener('pointermove', (move) => void (y = move.clientY), { signal })
    list.addEventListener('pointerup', () => end(true), { signal })
    list.addEventListener('pointercancel', () => end(false), { signal })
    window.addEventListener(
      'keydown',
      (key) => {
        if (key.key !== 'Escape') return
        key.stopPropagation() // It would also leave the view.
        end(false)
      },
      { signal, capture: true },
    )

    cancel.current = () => end(false)
    list.dataset.dragging = ''
    flushSync(() => setLifted({ id, ...start }))
    let frame = requestAnimationFrame(follow)
  }

  /** Moves a todo one place, for the keyboard. */
  const nudge = (id: string, by: -1 | 1) => {
    const list = ref.current!
    const todo = project.todos.find((item) => item.id === id)
    if (cancel.current || !todo) return
    const peers = project.todos.filter((item) => item.status === todo.status)
    let status = todo.status
    let index = peers.indexOf(todo) + by
    if (index < 0 || index >= peers.length) {
      // Past the end of its section: on to the other one, if the list has it.
      status = by < 0 ? 'doing' : 'todo'
      if (status === todo.status || !list.querySelector('.next')) return
      index = by < 0 ? Infinity : 0
    }
    flushSync(() => store.moveTodo(project.id, id, status, index))
    const row = findRow(list, id)
    row?.querySelector<HTMLElement>('.grip')?.focus({ preventScroll: true })
    row?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }

  return { todos, drag: { liftedId: lifted?.id ?? null, grab, nudge } }
}

export type TodoDrag = ReturnType<typeof useTodoDrag>['drag']
