import { useRef, type CSSProperties } from 'react'
import { displayName, store, type Project, type View } from '../store'
import { projectHref } from '../useOpenProject'
import { NameInput } from './NameInput'
import { Notes } from './Notes'
import { Progress } from './Progress'
import { TodoList } from './TodoList'

const VIEWS: { view: View; label: string }[] = [
  { view: 'todos', label: 'Todos' },
  { view: 'notes', label: 'Notes' },
]

type Props = { project: Project; morph: boolean; naming: boolean; onNamed: () => void }

export function ProjectColumn({ project, morph, naming, onNamed }: Props) {
  const ref = useRef<HTMLElement>(null)
  const name = displayName(project)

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
                onChange={() => store.updateProject(project.id, { view })}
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
