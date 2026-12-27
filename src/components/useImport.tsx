import { useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { displayName, store, type Project } from '../store'
import { Dialog } from './Dialog'

type Contents = { added: Project[]; changed: Project[] }

/**
 * Importing projects from a file. `pickFile` asks for the file, and
 * `importUi` has to be on the page for it to work.
 */
export function useImport(onImported: (firstId: string) => void) {
  const input = useRef<HTMLInputElement>(null)
  const dialog = useRef<HTMLDialogElement>(null)
  /** What the dialog is about: null is a file that could not be read. */
  const [contents, setContents] = useState<Contents | null>(null)

  const pickFile = () => input.current?.click()

  const add = (projects: Project[]) => {
    flushSync(() => store.importProjects(projects))
    onImported(projects[0]!.id)
  }

  const open = async (file: File) => {
    let found: Contents | null = null
    try {
      found = store.readExport(await file.text())
    } catch {
      // Explained in the dialog.
    }
    if (found && found.added.length > 0 && found.changed.length === 0) return add(found.added)
    flushSync(() => setContents(found))
    dialog.current?.showModal()
  }

  const importUi = (
    <>
      <input
        ref={input}
        type="file"
        accept=".json,application/json"
        hidden
        onChange={(event) => {
          const file = event.target.files?.[0]
          if (file) void open(file)
          event.target.value = '' // So the same file can be picked again.
        }}
      />
      <Dialog ref={dialog} {...describe(contents)}>
        {contents?.changed.length ? (
          <>
            <button className="button quiet">Cancel</button>
            {contents.added.length > 0 && (
              <button className="button" onClick={() => add(contents.added)}>
                Keep mine
              </button>
            )}
            <button
              className="button danger"
              onClick={() => add([...contents.changed, ...contents.added])}
            >
              Replace mine
            </button>
          </>
        ) : (
          <>
            <button className="button quiet">Close</button>
            <button className="button" onClick={pickFile}>
              Choose another file
            </button>
          </>
        )}
      </Dialog>
    </>
  )

  return { pickFile, importUi }
}

function describe(contents: Contents | null) {
  if (!contents) {
    return {
      title: "This file can't be imported",
      text: "It's damaged, or it isn't an export from this app. Nothing on your board has changed.",
    }
  }
  const { added, changed } = contents
  if (changed.length === 0) {
    return { title: 'Nothing new here', text: 'Every project in this file is already on your board.' }
  }
  const one = changed.length === 1
  const extra = added.length === 1 ? 'The new project is' : `The ${added.length} new projects are`
  return {
    title: one
      ? `You already have “${displayName(changed[0]!)}”`
      : `You already have ${changed.length} of these projects`,
    text:
      `The file has ${one ? 'a different version of it' : 'different versions of them'}.` +
      (added.length ? ` ${extra} added either way.` : ''),
  }
}
