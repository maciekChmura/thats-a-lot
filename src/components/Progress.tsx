import type { CSSProperties } from 'react'
import type { Project } from '../store'

/** A small pie that fills up as the project's todos get done. */
export function Progress({ project: { todos } }: { project: Project }) {
  const done = todos.filter((todo) => todo.status === 'done').length
  const label = `${done} of ${todos.length} done`
  return (
    <span
      className="progress"
      role="img"
      aria-label={label}
      title={label}
      style={{ '--done': todos.length ? done / todos.length : 0 } as CSSProperties}
    />
  )
}
