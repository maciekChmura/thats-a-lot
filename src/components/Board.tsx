import { useLayoutEffect, useRef, type RefObject } from 'react'
import type { Project } from '../store'
import { PlusIcon } from './icons'
import { ProjectColumn } from './ProjectColumn'

type Props = {
  projects: Project[]
  morphId: string | null
  namingId: string | null
  onNamed: () => void
  onCreate: () => void
  onElement: (element: HTMLElement | null) => void
  /** Where the board was scrolled to when it was last on screen. */
  savedScroll: RefObject<number>
}

export const findColumn = (board: HTMLElement, id: string) =>
  board.querySelector<HTMLElement>(`[data-project="${CSS.escape(id)}"]`)

export function Board(props: Props) {
  const { projects, morphId, namingId, onNamed, onCreate, onElement, savedScroll } = props
  const ref = useRef<HTMLElement>(null)

  // Coming back from a project: land where the board was, with that project in view.
  useLayoutEffect(() => {
    const board = ref.current!
    board.scrollLeft = savedScroll.current
    if (morphId) findColumn(board, morphId)?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
    onElement(board)
    return () => onElement(null)
    // Only on mount: later scrolling belongs to the user.
  }, [])

  useLayoutEffect(() => {
    if (!namingId) return
    // Instant, because typing the name would interrupt a smooth scroll halfway.
    findColumn(ref.current!, namingId)?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }, [namingId])

  return (
    <main
      ref={ref}
      className="board"
      onScroll={(event) => {
        if (event.target === ref.current) savedScroll.current = ref.current!.scrollLeft
      }}
      onWheel={(event) => {
        // A plain mouse wheel moves along the projects, unless it is over a list that scrolls.
        if (Math.abs(event.deltaX) >= Math.abs(event.deltaY) || event.ctrlKey) return
        const list = (event.target as Element).closest('.todos, .notes')
        if (!list || list.scrollHeight <= list.clientHeight + 1) {
          ref.current!.scrollLeft += event.deltaY
        }
      }}
    >
      {projects.length === 0 && (
        <div className="empty">
          <h1>Nothing on your plate</h1>
          <p>Create a project, then list what you're doing now and what comes next.</p>
          <button type="button" className="button primary" onClick={onCreate}>
            <PlusIcon />
            New project
          </button>
        </div>
      )}
      {projects.map((project) => (
        <ProjectColumn
          key={project.id}
          project={project}
          morph={project.id === morphId}
          naming={project.id === namingId}
          onNamed={onNamed}
        />
      ))}
    </main>
  )
}
