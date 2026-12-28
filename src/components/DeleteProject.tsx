import { useRef } from 'react'
import { displayName, store, type Project } from '../store'
import { navigate } from '../useRoute'
import { Dialog } from './Dialog'
import { TrashIcon } from './icons'

/** What disappears along with the project, so nobody deletes more than they meant to. */
function contents({ todos, notes }: Project) {
  const parts = []
  if (todos.length) parts.push(todos.length === 1 ? '1 todo' : `${todos.length} todos`)
  if (notes.trim()) parts.push('notes')
  return parts.length ? `This also deletes its ${parts.join(' and ')}.` : 'It has no todos or notes.'
}

type Props = { project: Project; backHref: string }

/** The delete button and the dialog that confirms it. */
export function DeleteProject({ project, backHref }: Props) {
  const dialog = useRef<HTMLDialogElement>(null)

  return (
    <>
      <button
        type="button"
        className="button quiet delete"
        onClick={() => dialog.current?.showModal()}
      >
        <TrashIcon />
        Delete project
      </button>
      <Dialog ref={dialog} title={`Delete “${displayName(project)}”?`} text={contents(project)}>
        <button className="button">Cancel</button>
        <button
          type="button"
          className="button danger"
          onClick={() => {
            store.removeProject(project.id)
            navigate(backHref)
          }}
        >
          Delete project
        </button>
      </Dialog>
    </>
  )
}
