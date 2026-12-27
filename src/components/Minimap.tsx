import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent as ReactPointerEvent,
} from 'react'
import { displayName, type Project } from '../store'
import { navigate, prefersReducedMotion } from '../useOpenProject'
import { findColumn } from './Board'

const DRAG_THRESHOLD = 4
const MAX_LINES = 7

/** One project's width on the board, and where the first project starts. */
function measure(board: HTMLElement) {
  const column = board.querySelector<HTMLElement>('[data-project]')
  if (!column) return null
  const gap = parseFloat(getComputedStyle(board).columnGap) || 0
  return { step: column.offsetWidth + gap, start: column.offsetLeft - gap / 2 }
}

type Frame = { from: number; to: number }
type Props = {
  projects: Project[]
  /** The scrolling board, or null while a single project fills the screen. */
  board: HTMLElement | null
  openId: string | null
}

export function Minimap({ projects, board, openId }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; scroll: number; grabbed: boolean; moved: boolean } | null>(null)
  const suppressClick = useRef(false)
  // The visible part of the board, as fractions of the whole row of projects.
  const [visible, setVisible] = useState<Frame | null>(null)
  const count = projects.length

  useLayoutEffect(() => {
    if (!board) return
    const update = () => {
      const size = measure(board)
      if (!size || board.scrollWidth <= board.clientWidth) return setVisible(null)
      const total = size.step * count
      const left = board.scrollLeft - size.start
      setVisible({
        from: Math.max(0, left / total),
        to: Math.min(1, (left + board.clientWidth) / total),
      })
    }
    update()
    board.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(board)
    return () => {
      board.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [board, count])

  if (count === 0) return <div />

  const openIndex = projects.findIndex((project) => project.id === openId)
  const frame = openId ? { from: openIndex / count, to: (openIndex + 1) / count } : visible

  /** Pointer position along the row of projects, from 0 to 1. */
  const fractionAt = (clientX: number) => {
    const box = track.current!.getBoundingClientRect()
    return (clientX - box.left) / box.width
  }

  const onPointerDown = (event: ReactPointerEvent) => {
    suppressClick.current = false
    if (!board || !visible || event.button !== 0) return
    const at = fractionAt(event.clientX)
    drag.current = {
      x: event.clientX,
      scroll: board.scrollLeft,
      grabbed: at >= visible.from && at <= visible.to,
      moved: false,
    }
  }

  const onPointerMove = (event: ReactPointerEvent) => {
    const current = drag.current
    const size = board && measure(board)
    if (!current || !size) return
    // The button was released somewhere else before the drag started.
    if (event.buttons === 0) return endDrag()
    if (!current.moved) {
      if (Math.abs(event.clientX - current.x) < DRAG_THRESHOLD) return
      current.moved = true
      track.current!.setPointerCapture(event.pointerId)
    }
    const total = size.step * count
    const fraction = fractionAt(event.clientX)
    board.scrollLeft = current.grabbed
      ? current.scroll + (fraction - fractionAt(current.x)) * total
      : fraction * total + size.start - board.clientWidth / 2
  }

  const endDrag = () => {
    suppressClick.current = drag.current?.moved ?? false
    drag.current = null
  }

  const goTo = (id: string) => {
    if (suppressClick.current) return
    if (!board) return navigate(id)
    const column = findColumn(board, id)
    const still = prefersReducedMotion()
    column?.scrollIntoView({
      inline: 'center',
      block: 'nearest',
      behavior: still ? 'auto' : 'smooth',
    })
    // Point out the column even when the board has nowhere left to scroll.
    column?.querySelector('.panel')?.animate(
      { outlineColor: ['var(--ink)', 'transparent'] },
      { duration: 900, easing: 'ease-in' },
    )
  }

  return (
    <nav className="minimap" aria-label="Projects">
      <div
        ref={track}
        className="minimap-track"
        style={{ '--count': count } as CSSProperties}
        onPointerDown={onPointerDown}
        onPointerMove={onPointerMove}
        onPointerUp={endDrag}
        onPointerCancel={endDrag}
      >
        {projects.map((project) => (
          <button
            key={project.id}
            type="button"
            className="tile"
            style={{ '--hue': project.hue } as CSSProperties}
            aria-current={project.id === openId || undefined}
            onClick={() => goTo(project.id)}
          >
            <span className="tile-map" aria-hidden="true">
              {[...project.todos]
                .filter((todo) => todo.status !== 'done')
                .sort((a, b) => a.status.localeCompare(b.status)) // doing before todo
                .slice(0, MAX_LINES)
                .map((todo) => (
                  <i key={todo.id} className="tile-line" data-status={todo.status} />
                ))}
            </span>
            <span className="tile-name">{displayName(project)}</span>
          </button>
        ))}
        {frame && (
          <div
            className="minimap-frame"
            style={{ left: `${frame.from * 100}%`, width: `${(frame.to - frame.from) * 100}%` }}
          />
        )}
      </div>
    </nav>
  )
}
