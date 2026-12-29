import { useId, type CSSProperties, type ReactNode } from 'react'
import { dayName, dayStart } from '../days'
import { displayName, type Item } from '../store'
import { pageHref, projectHref } from '../useRoute'

const dayOf = ({ todo }: Item) => dayStart(todo.doneAt!)

type Props = {
  /** The todos of the last 30 days and today, the latest first. */
  completed: Item[]
  today: number
}

/**
 * What got done, across the projects: today's on top, then the 30 days before.
 * Only to look back at; a todo is unticked in its project.
 */
export function CompletedView({ completed, today }: Props) {
  const fresh = completed.filter(({ todo }) => todo.doneAt! >= today)
  const older = completed.slice(fresh.length)
  const days = [...new Set(older.map(dayOf))]

  if (completed.length === 0) {
    return (
      <main className="completed-view">
        <div className="empty">
          <h1>Nothing completed yet</h1>
          <p>Tick off a todo in any project and it stays here for 30 days.</p>
          <a className="button primary" href={pageHref.board}>
            Show all projects
          </a>
        </div>
      </main>
    )
  }

  return (
    <main className="completed-view">
      <Period name="Today" count={fresh.length}>
        {fresh.length > 0 ? <Rows items={fresh} /> : <p className="hint">Nothing completed yet</p>}
      </Period>
      {older.length > 0 && (
        <Period name="Last 30 days" count={older.length}>
          {days.map((day) => (
            <section key={day}>
              <h3>{dayName(day, today)}</h3>
              <Rows items={older.filter((item) => dayOf(item) === day)} />
            </section>
          ))}
        </Period>
      )}
    </main>
  )
}

function Period({ name, count, children }: { name: string; count: number; children: ReactNode }) {
  const id = useId()
  return (
    <section aria-labelledby={id}>
      <header className="title">
        <h2 id={id}>
          {name} {count > 0 && <span className="count">{count}</span>}
        </h2>
      </header>
      <div className="card">{children}</div>
    </section>
  )
}

const Rows = ({ items }: { items: Item[] }) => (
  <ul>
    {items.map(({ project, todo }) => {
      const name = displayName(project)
      return (
        <li
          key={`${project.id}/${todo.id}`}
          className="completed"
          style={{ '--hue': project.hue } as CSSProperties}
        >
          <span>{todo.text}</span>
          <a href={projectHref(project.id)} title={`Zoom in on ${name}`}>
            {name}
          </a>
        </li>
      )
    })}
  </ul>
)
