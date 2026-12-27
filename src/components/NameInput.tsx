import { useEffect, useRef } from 'react'
import { store, type Project } from '../store'

type Props = {
  project: Project
  autoFocus: boolean
  /** Called with the key that ended the edit, if a key did. */
  onDone: (key?: 'Enter' | 'Escape') => void
}

export function NameInput({ project, autoFocus, onDone }: Props) {
  const ref = useRef<HTMLInputElement>(null)

  useEffect(() => {
    // The board scrolls the whole new column into view, not just this field.
    if (autoFocus) ref.current?.focus({ preventScroll: true })
  }, [autoFocus])

  return (
    <input
      ref={ref}
      className="name-input"
      value={project.name}
      placeholder="Name this project"
      aria-label="Project name"
      autoComplete="off"
      onChange={(event) => store.updateProject(project.id, { name: event.target.value })}
      onBlur={() => onDone()}
      onKeyDown={(event) => {
        if (event.nativeEvent.isComposing) return
        if (event.key !== 'Enter' && event.key !== 'Escape') return
        event.currentTarget.blur()
        onDone(event.key)
      }}
    />
  )
}
