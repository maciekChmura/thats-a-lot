export const findColumn = (board: HTMLElement, id: string) =>
  board.querySelector<HTMLElement>(`[data-project="${CSS.escape(id)}"]`)

/** The distance from one project to the next on the board, or 0 when it has none. */
export function stepOf(board: HTMLElement) {
  const column = board.querySelector<HTMLElement>('[data-project]')
  if (!column) return 0
  return column.offsetWidth + (parseFloat(getComputedStyle(board).columnGap) || 0)
}
