import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Board } from './components/Board'
import { findColumn } from './components/columns'
import { CompletedView } from './components/CompletedView'
import { DoingView } from './components/DoingView'
import { FocusView } from './components/FocusView'
import { PlusIcon } from './components/icons'
import { Minimap } from './components/Minimap'
import { MoreMenu } from './components/MoreMenu'
import { ProjectScreen } from './components/ProjectScreen'
import { Toast } from './components/Toast'
import { useImport } from './components/useImport'
import { Views } from './components/Views'
import { dayStart, useToday } from './days'
import { completedSince, displayName, focusQueue, store, useStore } from './store'
import { navigate, pageHref, prefersReducedMotion, projectHref, useRoute } from './useRoute'

export function App() {
  const { projects, undo, saveFailed, look } = useStore()
  const route = useRoute()
  const { openId, morphId } = route
  const [namingId, setNamingId] = useState<string | null>(null)
  const board = useRef<HTMLElement>(null)
  const boardScroll = useRef(0)

  const open = projects.find((project) => project.id === openId)
  const page = projects.length > 0 ? route.page : 'board'
  const focus = focusQueue(projects)
  const today = useToday()
  const completed = completedSince(projects, dayStart(today, 30))
  const undone = projects.flatMap((p) => p.todos).filter((todo) => todo.status !== 'done')
  const counts = {
    board: undone.length,
    doing: undone.filter((todo) => todo.status === 'doing').length,
    focus: focus.length,
  }

  // Nothing but the todo itself, and the way out.
  const focusing = page === 'focus' && !open

  const createProject = () => {
    const id = store.addProject()
    setNamingId(id)
    if (open) navigate(projectHref(id))
  }
  const finishNaming = useCallback(() => setNamingId(null), [])
  const { pickFile, importUi } = useImport((firstId) => {
    if (!board.current) return
    findColumn(board.current, firstId)?.scrollIntoView({
      inline: 'start',
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  })

  const heading = open ? displayName(open) : page === 'focus' && focus[0]?.todo.text
  useEffect(() => {
    document.title = heading ? `${heading} – That's a lot` : "That's a lot"
  }, [heading])

  // The first project has to be made on the board.
  const nowhere = projects.length === 0 && route.page !== 'board' && !openId
  useEffect(() => {
    if (nowhere) navigate(pageHref.board)
  }, [nowhere])

  // One step back towards the board.
  const back = open ? page : page === 'focus' ? route.previous : page === 'board' ? null : 'board'
  useEffect(() => {
    if (!back) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      // Escape closes an open dialog or menu by itself.
      if (document.querySelector('dialog[open], :popover-open')) return
      const target = event.target as HTMLElement
      // The first Escape leaves the field being edited, the next one leaves the view.
      if (target.matches('textarea, input:not([type=checkbox])')) target.blur()
      else navigate(pageHref[back])
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [back])

  return (
    <div
      className="app"
      style={
        {
          '--u': `${look.text / 16}px`,
          '--width': look.width === null ? undefined : `${look.width}px`,
        } as CSSProperties
      }
    >
      {open ? (
        <ProjectScreen
          key={open.id}
          project={open}
          naming={open.id === namingId}
          onNamed={finishNaming}
          backHref={pageHref[page]}
        />
      ) : page === 'doing' ? (
        <DoingView projects={projects} morphId={morphId} />
      ) : page === 'focus' ? (
        <FocusView queue={focus} morphId={morphId} />
      ) : page === 'completed' ? (
        <CompletedView completed={completed} today={today} />
      ) : (
        <Board
          element={board}
          projects={projects}
          morphId={morphId}
          namingId={namingId}
          onNamed={finishNaming}
          onCreate={createProject}
          onImport={pickFile}
          savedScroll={boardScroll}
          columnWidth={look.width}
        />
      )}

      <footer className="dock">
        <div className="dock-start">
          {projects.length > 0 && (
            <>
              <Views page={page} counts={focusing ? null : counts} />
              {!focusing && <MoreMenu look={look} onImport={pickFile} />}
            </>
          )}
        </div>
        {projects.length > 0 && !open && page === 'board' && (
          <Minimap count={projects.length} board={board} columnWidth={look.width} />
        )}
        {projects.length > 0 && (open || page === 'board') && (
          <button type="button" className="button primary" onClick={createProject}>
            <PlusIcon />
            <span>New project</span>
          </button>
        )}
      </footer>

      {importUi}
      <Toast undo={undo} saveFailed={saveFailed} />
    </div>
  )
}
