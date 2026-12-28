import { useRef, type CSSProperties } from 'react'
import { displayName, type Project } from '../store'
import { pageHref, projectHref } from '../useRoute'
import { Progress } from './Progress'
import { TodoItem, useGlide } from './TodoList'

const doingIn = (project: Project) => project.todos.filter((todo) => todo.status === 'doing')

type Props = { projects: Project[]; morphId: string | null }

/** Everything in Doing, across the projects, and nothing else. */
export function DoingView({ projects, morphId }: Props) {
  const ref = useRef<HTMLElement>(null)
  useGlide(ref, projects, ':scope > [data-glide]')
  const busy = projects.filter((project) => doingIn(project).length > 0)

  return (
    <main ref={ref} className="doing-view">
      {busy.length === 0 && (
        <div className="empty">
          <h1>Nothing in progress</h1>
          <p>Move a todo up to Doing in any project and it shows up here.</p>
          <a className="button primary" href={pageHref.board}>
            Show all projects
          </a>
        </div>
      )}
      {busy.map((project) => (
        <DoingCard key={project.id} project={project} morph={project.id === morphId} />
      ))}
    </main>
  )
}

function DoingCard({ project, morph }: { project: Project; morph: boolean }) {
  const list = useRef<HTMLDivElement>(null)
  useGlide(list, project.todos)
  const name = displayName(project)

  return (
    <section
      className={morph ? 'column morph' : 'column'}
      data-glide={project.id}
      style={{ '--hue': project.hue } as CSSProperties}
      aria-label={name}
    >
      <header className="title">
        <Progress project={project} />
        <h2>
          <a href={projectHref(project.id)} title={`Zoom in on ${name}`}>
            {name}
          </a>
        </h2>
      </header>
      <div className="card">
        <div ref={list} className="todos">
          <ul>
            {doingIn(project).map((todo) => (
              <TodoItem key={todo.id} projectId={project.id} todo={todo} leaves />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
