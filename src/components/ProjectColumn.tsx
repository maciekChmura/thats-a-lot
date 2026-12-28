import { useRef, type CSSProperties, type PointerEvent } from 'react'
import { flushSync } from 'react-dom'
import { displayName, store, type Project, type View } from '../store'
import { projectHref } from '../useOpenProject'
import { GripIcon } from './icons'
import { NameInput } from './NameInput'
import { Notes } from './Notes'
import { Progress } from './Progress'
import { TodoList } from './TodoList'

const VIEWS: { view: View; label: string }[] = [
  { view: 'todos', label: 'Todos' },
  { view: 'notes', label: 'Notes' },
]

type Props = {
  project: Project
  morph: boolean
  naming: boolean
  onNamed: () => void
  place: { index: number; count: number }
  onGrab: (event: PointerEvent<HTMLElement>, id: string) => void
  onNudge: (handle: HTMLElement, id: string, by: -1 | 1) => void
}

export function ProjectColumn(props: Props) {
  const { project, morph, naming, onNamed, place, onGrab, onNudge } = props
  const ref = useRef<HTMLElement>(null)
  const name = displayName(project)

  // Ready to type at the end of the note, with the whole column in view.
  const writeNote = () => {
    const column = ref.current!
    const notes = column.querySelector<HTMLTextAreaElement>('.notes')!
    notes.focus({ preventScroll: true })
    notes.setSelectionRange(notes.value.length, notes.value.length)
    notes.scrollTop = notes.scrollHeight
    column.scrollIntoView({ inline: 'nearest', block: 'nearest' })
  }

  return (
    <section
      ref={ref}
      className={morph ? 'column morph' : 'column'}
      data-project={project.id}
      style={{ '--hue': project.hue } as CSSProperties}
      aria-label={name}
    >
      <header className="title">
        <Progress project={project} />
        <h2>
          {naming ? (
            <NameInput
              project={project}
              autoFocus
              onDone={(key) => {
                onNamed()
                if (key === 'Enter') {
                  // The board already scrolled the whole column into view.
                  const add = ref.current?.querySelector<HTMLElement>('.add input')
                  add?.focus({ preventScroll: true })
                }
                if (key === 'Escape' && !project.name) {
                  store.removeProject(project.id)
                  store.dismissUndo()
                }
              }}
            />
          ) : (
            <a href={projectHref(project.id)} title={`Zoom in on ${name}`}>
              {name}
            </a>
          )}
        </h2>
        {place.count > 1 && (
          <button
            type="button"
            className="handle"
            title="Drag to move"
            aria-label={`Move ${name} with the left and right arrow keys, now ${place.index + 1} of ${place.count}`}
            onPointerDown={(event) => onGrab(event, project.id)}
            onKeyDown={(event) => {
              if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
              event.preventDefault()
              onNudge(event.currentTarget, project.id, event.key === 'ArrowLeft' ? -1 : 1)
            }}
          >
            <GripIcon />
          </button>
        )}
      </header>

      <div className="card">
        <fieldset className="toggle">
          <legend className="visually-hidden">Show in {name}</legend>
          {VIEWS.map(({ view, label }) => (
            <label key={view}>
              <input
                type="radio"
                name={`view-${project.id}`}
                checked={project.view === view}
                onChange={() => {
                  flushSync(() => store.updateProject(project.id, { view }))
                  if (view === 'notes') writeNote()
                }}
                // Choosing "Notes" while it is already showing changes nothing, but still means writing.
                onClick={() => project.view === 'notes' && view === 'notes' && writeNote()}
              />
              <span>{label}</span>
            </label>
          ))}
        </fieldset>
        {project.view === 'todos' ? <TodoList project={project} /> : <Notes project={project} />}
      </div>
    </section>
  )
}
