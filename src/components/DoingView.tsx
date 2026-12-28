import { useRef, type CSSProperties } from 'react'
import { displayName, type Project, type Todo } from '../store'
import { pageHref, projectHref } from '../useRoute'
import { Progress } from './Progress'
import { TodoItem, useGlide } from './TodoList'
import { useTodoDrag } from './useTodoDrag'

const doingIn = (todos: Todo[]) => todos.filter((todo) => todo.status === 'doing')

type Props = { projects: Project[]; morphId: string | null }

/** Everything in Doing, across the projects, and nothing else. */
export function DoingView({ projects, morphId }: Props) {
  const ref = useRef<HTMLElement>(null)
  useGlide(ref, projects, ':scope > [data-glide]')
  const busy = projects.filter((project) => doingIn(project.todos).length > 0)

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
  const { todos, drag } = useTodoDrag(list, project)
  useGlide(list, todos)
  const doing = doingIn(todos)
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
            {doing.map((todo) => (
              <TodoItem
                key={todo.id}
                projectId={project.id}
                todo={todo}
                leaves
                drag={doing.length > 1 ? drag : undefined}
              />
            ))}
          </ul>
        </div>
      </div>
    </section>
  )
}
