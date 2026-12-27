import type { CSSProperties } from 'react'
import { store, type Project } from '../store'
import { boardHref, navigate } from '../useOpenProject'
import { ZoomOutIcon } from './icons'
import { NameInput } from './NameInput'
import { Notes } from './Notes'
import { TodoList } from './TodoList'

type Props = { project: Project; naming: boolean; onNamed: () => void }

export function ProjectScreen({ project, naming, onNamed }: Props) {
  return (
    <main className="screen morph" style={{ '--hue': project.hue } as CSSProperties}>
      <header className="screen-header">
        <h1 className="screen-name">
          <NameInput project={project} autoFocus={naming} onDone={onNamed} />
        </h1>
        <button
          type="button"
          className="button button-quiet"
          onClick={() => {
            store.removeProject(project.id)
            navigate(null)
          }}
        >
          Delete project
        </button>
        <a className="button" href={boardHref} title="Zoom out (Esc)">
          <ZoomOutIcon />
          Zoom out
        </a>
      </header>
      <div className="panel panel-split">
        <TodoList project={project} />
        <Notes project={project} />
      </div>
    </main>
  )
}
