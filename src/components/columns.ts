export const findColumn = (board: HTMLElement, id: string) =>
  board.querySelector<HTMLElement>(`[data-project="${CSS.escape(id)}"]`)

/** One project's width on the board, and where the first project starts. */
export function measure(board: HTMLElement) {
  const column = board.querySelector<HTMLElement>('[data-project]')
  if (!column) return null
  const gap = parseFloat(getComputedStyle(board).columnGap) || 0
  return { step: column.offsetWidth + gap, start: column.offsetLeft - gap / 2 }
}
