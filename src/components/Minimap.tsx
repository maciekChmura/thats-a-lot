import {
  useLayoutEffect,
  useRef,
  useState,
  type CSSProperties,
  type PointerEvent,
  type RefObject,
} from 'react'

type Props = {
  /** How many projects there are. */
  count: number
  board: RefObject<HTMLElement | null>
  /** The chosen width, or null while it follows the window. */
  columnWidth: number | null
}

/**
 * The whole board in small, with a frame around the part on screen. Dragging it
 * moves the board; there is nothing to click. The board scrolls without it too,
 * so screen readers can do without it.
 */
export function Minimap({ count, board, columnWidth }: Props) {
  const track = useRef<HTMLDivElement>(null)
  const drag = useRef<{ x: number; scroll: number } | null>(null)
  // The part on screen, as fractions of the board. Null while all of it fits.
  const [frame, setFrame] = useState<{ from: number; size: number } | null>(null)

  useLayoutEffect(() => {
    const element = board.current!
    const update = () => {
      const { scrollLeft, scrollWidth, clientWidth } = element
      setFrame(
        scrollWidth > clientWidth
          ? { from: scrollLeft / scrollWidth, size: clientWidth / scrollWidth }
          : null,
      )
    }
    update()
    element.addEventListener('scroll', update, { passive: true })
    const observer = new ResizeObserver(update)
    observer.observe(element)
    return () => {
      element.removeEventListener('scroll', update)
      observer.disconnect()
    }
  }, [board, count, columnWidth])

  if (!frame) return null

  const onPointerDown = (event: PointerEvent<HTMLElement>) => {
    if (event.button !== 0) return
    event.currentTarget.setPointerCapture(event.pointerId)
    drag.current = { x: event.clientX, scroll: board.current!.scrollLeft }
  }

  const onPointerMove = (event: PointerEvent<HTMLElement>) => {
    if (!drag.current) return
    const { x, scroll } = drag.current
    const moved = (event.clientX - x) / track.current!.offsetWidth
    board.current!.scrollLeft = scroll + moved * board.current!.scrollWidth
  }

  const endDrag = () => {
    drag.current = null
  }

  return (
    <div
      className="minimap"
      aria-hidden="true"
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onLostPointerCapture={endDrag}
      // A double click would select the text beside it.
      onMouseDown={(event) => event.preventDefault()}
    >
      <div ref={track} className="minimap-track" style={{ '--count': count } as CSSProperties}>
        {Array.from({ length: count }, (_, index) => (
          <div key={index} className="tile" />
        ))}
        <div
          className="minimap-frame"
          style={{ '--from': frame.from, '--size': frame.size } as CSSProperties}
        />
      </div>
    </div>
  )
}
