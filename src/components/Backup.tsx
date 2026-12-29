import { store } from '../store'
import { ExportIcon, ImportIcon } from './icons'

function exportProjects() {
  const url = URL.createObjectURL(new Blob([store.exportText()], { type: 'application/json' }))
  const link = document.createElement('a')
  link.href = url
  // Swedish dates are written 2026-12-27, which sorts well in a folder.
  link.download = `thats-a-lot-${new Date().toLocaleDateString('sv')}.json`
  link.click()
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}

type Props = { menuId: string; onImport: () => void }

/** Saving every project to a file and loading them from one, for the dock's menu. */
export function Backup({ menuId, onImport }: Props) {
  const closes = { popoverTarget: menuId, popoverTargetAction: 'hide' } as const
  return (
    <div>
      <p>
        Your projects are saved only in this browser. Export them to keep a copy or to move them to
        another one.
      </p>
      <button type="button" {...closes} onClick={exportProjects}>
        <ExportIcon />
        Export to a file
      </button>
      <button type="button" {...closes} onClick={onImport}>
        <ImportIcon />
        Import from a file
      </button>
    </div>
  )
}
