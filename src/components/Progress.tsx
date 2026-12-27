import { useId, useRef, type CSSProperties } from 'react'
import { COLOURS } from '../colours'
import { displayName, store, type Project } from '../store'

/**
 * A small pie that fills up as the project's todos get done. It carries the
 * project's colour, so clicking it opens the colours to choose from.
 */
export function Progress({ project }: { project: Project }) {
  const { todos } = project
  const done = todos.filter((todo) => todo.status === 'done').length
  const button = useRef<HTMLButtonElement>(null)
  const id = useId()

  return (
    <>
      <button
        ref={button}
        type="button"
        className="progress"
        popoverTarget={id}
        title={`${done} of ${todos.length} done. Click to change the colour`}
        aria-label={`${done} of ${todos.length} done. Change the colour of ${displayName(project)}`}
        style={{ '--done': todos.length ? done / todos.length : 0 } as CSSProperties}
      />
      <div
        id={id}
        popover="auto"
        className="palette"
        onBeforeToggle={(event) => {
          if (event.newState !== 'open') return
          const palette = event.currentTarget
          const { left, bottom } = button.current!.getBoundingClientRect()
          palette.style.setProperty('--x', `${left}px`)
          palette.style.setProperty('--y', `${bottom}px`)
          // It would stay behind when the project scrolls away.
          document.addEventListener('scroll', () => palette.isConnected && palette.hidePopover(), {
            capture: true,
            once: true,
          })
        }}
      >
        <fieldset>
          <legend className="visually-hidden">Colour of {displayName(project)}</legend>
          {COLOURS.map(({ name, hue }) => (
            <label key={hue} className="swatch" title={name} style={{ '--hue': hue } as CSSProperties}>
              <input
                type="radio"
                name={`${id}-colour`}
                aria-label={name}
                checked={project.hue === hue}
                onChange={() => store.updateProject(project.id, { hue })}
              />
            </label>
          ))}
        </fieldset>
      </div>
    </>
  )
}
