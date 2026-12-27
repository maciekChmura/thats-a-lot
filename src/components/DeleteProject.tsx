import { useId, useRef } from 'react'
import { displayName, store, type Project } from '../store'
import { navigate } from '../useOpenProject'

/** What disappears along with the project, so nobody deletes more than they meant to. */
function contents({ todos, notes }: Project) {
  const parts = []
  if (todos.length) parts.push(todos.length === 1 ? '1 todo' : `${todos.length} todos`)
  if (notes.trim()) parts.push('notes')
  return parts.length ? `This also deletes its ${parts.join(' and ')}.` : 'It has no todos or notes.'
}

/** The delete button and the dialog that confirms it. */
export function DeleteProject({ project }: { project: Project }) {
  const dialog = useRef<HTMLDialogElement>(null)
  const id = useId()

  return (
    <>
      <button type="button" className="button quiet" onClick={() => dialog.current?.showModal()}>
        Delete project
      </button>
      <dialog
        ref={dialog}
        className="dialog"
        aria-labelledby={`${id}-title`}
        aria-describedby={`${id}-text`}
        onClick={(event) => {
          // The form covers the whole dialog, so this is a click on the backdrop.
          if (event.target === event.currentTarget) event.currentTarget.close()
        }}
      >
        <form method="dialog">
          <h2 id={`${id}-title`}>Delete “{displayName(project)}”?</h2>
          <p id={`${id}-text`}>{contents(project)}</p>
          <div className="dialog-actions">
            <button className="button">Cancel</button>
            <button
              type="button"
              className="button danger"
              onClick={() => {
                store.removeProject(project.id)
                navigate(null)
              }}
            >
              Delete project
            </button>
          </div>
        </form>
      </dialog>
    </>
  )
}
