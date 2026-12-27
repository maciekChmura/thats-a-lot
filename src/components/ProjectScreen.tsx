import type { CSSProperties } from 'react'
import type { Project } from '../store'
import { boardHref } from '../useOpenProject'
import { DeleteProject } from './DeleteProject'
import { NameInput } from './NameInput'
import { Notes } from './Notes'
import { Progress } from './Progress'
import { TodoList } from './TodoList'

type Props = { project: Project; naming: boolean; onNamed: () => void }

export function ProjectScreen({ project, naming, onNamed }: Props) {
  return (
    <main className="screen morph" style={{ '--hue': project.hue } as CSSProperties}>
      <div className="card">
        <header className="screen-header">
          <div className="title">
            <Progress project={project} />
            <h1>
              <NameInput project={project} autoFocus={naming} onDone={onNamed} />
            </h1>
          </div>
          <DeleteProject project={project} />
          <a className="button" href={boardHref} title="Zoom out (Esc)">
            Zoom out
          </a>
        </header>
        <TodoList project={project} />
        <Notes project={project} />
      </div>
    </main>
  )
}
