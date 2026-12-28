import type { CSSProperties } from 'react'
import type { Project } from '../store'
import { DeleteProject } from './DeleteProject'
import { NameInput } from './NameInput'
import { Notes } from './Notes'
import { Progress } from './Progress'
import { TodoList } from './TodoList'

type Props = {
  project: Project
  naming: boolean
  onNamed: () => void
  /** The page the project was opened from. */
  backHref: string
}

export function ProjectScreen({ project, naming, onNamed, backHref }: Props) {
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
          <a className="button" href={backHref} title="Zoom out (Esc)">
            Zoom out
          </a>
        </header>
        <TodoList project={project} />
        <Notes project={project} />
        <DeleteProject project={project} backHref={backHref} />
      </div>
    </main>
  )
}
