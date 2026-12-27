import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react'
import { Backup } from './components/Backup'
import { Board } from './components/Board'
import { findColumn } from './components/columns'
import { PlusIcon } from './components/icons'
import { LookMenu } from './components/LookMenu'
import { Minimap } from './components/Minimap'
import { ProjectScreen } from './components/ProjectScreen'
import { Toast } from './components/Toast'
import { useImport } from './components/useImport'
import { displayName, store, useStore } from './store'
import { navigate, prefersReducedMotion, useOpenProject } from './useOpenProject'

export function App() {
  const { projects, undo, saveFailed, look } = useStore()
  const { openId, morphId } = useOpenProject()
  const [namingId, setNamingId] = useState<string | null>(null)
  const [board, setBoard] = useState<HTMLElement | null>(null)
  const boardScroll = useRef(0)

  const open = projects.find((project) => project.id === openId)
  const openTodos = projects.flatMap((p) => p.todos).filter((todo) => todo.status !== 'done').length

  const createProject = () => {
    const id = store.addProject()
    setNamingId(id)
    if (open) navigate(id)
  }
  const finishNaming = useCallback(() => setNamingId(null), [])
  const { pickFile, importUi } = useImport((firstId) => {
    if (!board) return
    findColumn(board, firstId)?.scrollIntoView({
      inline: 'start',
      block: 'nearest',
      behavior: prefersReducedMotion() ? 'auto' : 'smooth',
    })
  })

  useEffect(() => {
    document.title = open ? `${displayName(open)} – That's a lot` : "That's a lot"
  }, [open])

  useEffect(() => {
    if (!open) return
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || event.isComposing) return
      // Escape closes an open dialog or menu by itself.
      if (document.querySelector('dialog[open], :popover-open')) return
      const target = event.target as HTMLElement
      // The first Escape leaves the field being edited, the next one zooms out.
      if (target.matches('textarea, input:not([type=checkbox])')) target.blur()
      else navigate(null)
    }
    document.addEventListener('keydown', onKeyDown)
    return () => document.removeEventListener('keydown', onKeyDown)
  }, [open])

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
        />
      ) : (
        <Board
          projects={projects}
          morphId={morphId}
          namingId={namingId}
          onNamed={finishNaming}
          onCreate={createProject}
          onImport={pickFile}
          onElement={setBoard}
          savedScroll={boardScroll}
          columnWidth={look.width}
        />
      )}

      <footer className="dock">
        <div className="dock-start">
          {projects.length > 0 && (
            <>
              <p className="tally">
                {openTodos} open in {projects.length}{' '}
                {projects.length === 1 ? 'project' : 'projects'}
              </p>
              <LookMenu look={look} />
              <Backup onImport={pickFile} />
            </>
          )}
        </div>
        <Minimap projects={projects} board={board} openId={open?.id ?? null} columnWidth={look.width} />
        {projects.length > 0 && (
          <button type="button" className="button primary" onClick={createProject}>
            <PlusIcon />
            New project
          </button>
        )}
      </footer>

      {importUi}
      <Toast undo={undo} saveFailed={saveFailed} />
    </div>
  )
}
