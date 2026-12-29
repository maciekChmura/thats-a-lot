import { useId } from 'react'
import type { Look } from '../look'
import { Backup } from './Backup'
import { DotsIcon } from './icons'
import { LookSettings } from './LookSettings'

/** The dock's menu for what is seldom needed: the look and the backup. */
export function MoreMenu({ look, onImport }: { look: Look; onImport: () => void }) {
  const id = useId()
  return (
    <>
      <button
        type="button"
        className="button quiet more"
        popoverTarget={id}
        title="Text size, column width and backup"
        aria-label="Text size, column width and backup"
      >
        <DotsIcon />
      </button>
      <div id={id} popover="auto" className="menu">
        <LookSettings look={look} />
        <Backup menuId={id} onImport={onImport} />
      </div>
    </>
  )
}
