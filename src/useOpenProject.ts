import { useEffect, useState } from 'react'
import { flushSync } from 'react-dom'

const ROUTE = /^#\/p\/(.+)$/
const readRoute = () => ROUTE.exec(location.hash)?.[1] ?? null

export const projectHref = (id: string) => `#/p/${id}`
export const boardHref = '#/'

/** Zooms into a project, or out to the board. The URL hash is the source of truth. */
export function navigate(id: string | null) {
  location.hash = id ? projectHref(id) : boardHref
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * `openId` is the project filling the screen, or null on the board.
 * `morphId` is the project last zoomed into: its column and the full-screen
 * view share view-transition names, so one grows out of the other.
 */
export function useOpenProject() {
  const [openId, setOpenId] = useState(readRoute)
  const [morphId, setMorphId] = useState(openId)

  useEffect(() => {
    const onHashChange = () => {
      const next = readRoute()
      const swap = () => flushSync(() => setOpenId(next))
      // The old view must carry the right name before the browser captures it.
      if (next) flushSync(() => setMorphId(next))
      if (!document.startViewTransition || prefersReducedMotion()) return swap()
      const transition = document.startViewTransition(swap)
      // Rejects when a newer transition replaces this one; the swap still ran.
      transition.ready.catch(() => {})
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return { openId, morphId }
}
