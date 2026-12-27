import { useId } from 'react'
import { store } from '../store'
import { BoxIcon, ExportIcon, ImportIcon } from './icons'

function exportProjects() {
  const url = URL.createObjectURL(new Blob([store.exportText()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  // Swedish dates are written 2026-12-27, which sorts well in a folder.
  link.download = `thats-a-lot-${new Date().toLocaleDateString('sv')}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

/** The menu for saving every project to a file and loading them from one. */
export function Backup({ onImport }: { onImport: () => void }) {
  const id = useId()
  return (
    <>
      <button type="button" className="button quiet backup" popoverTarget={id}>
        <BoxIcon />
        <span>Backup</span>
      </button>
      <div id={id} popover="auto" className="menu">
        <p>
          Your projects are saved only in this browser. Export them to keep a copy or to move them to
          another one.
        </p>
        <button
          type="button"
          popoverTarget={id}
          popoverTargetAction="hide"
          onClick={exportProjects}
        >
          <ExportIcon />
          Export to a file
        </button>
        <button type="button" popoverTarget={id} popoverTargetAction="hide" onClick={onImport}>
          <ImportIcon />
          Import from a file
        </button>
      </div>
    </>
  )
}
