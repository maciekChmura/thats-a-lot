import { useEffect } from 'react'
import { store } from '../store'

type Props = { undo: { message: string; restore: () => void } | null; saveFailed: boolean }

export function Toast({ undo, saveFailed }: Props) {
  useEffect(() => {
    if (!undo) return
    const timer = setTimeout(store.dismissUndo, 7000)
    return () => clearTimeout(timer)
  }, [undo])

  return (
    <div className="toasts" role="status">
      {saveFailed && (
        <p className="toast">
          Not saved: this browser's storage is full or blocked. Closing the tab loses your changes.
        </p>
      )}
      {undo && (
        <p className="toast">
          <span>{undo.message}</span>
          <button type="button" onClick={undo.restore}>
            Undo
          </button>
        </p>
      )}
    </div>
  )
}
