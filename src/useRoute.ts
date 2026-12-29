import { useEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'

/** What fills the app while no project is zoomed in. */
export type Page = 'board' | 'doing' | 'focus' | 'completed'

export const pageHref: Record<Page, string> = {
  board: '#/',
  doing: '#/doing',
  focus: '#/focus',
  completed: '#/completed',
}
export const projectHref = (id: string) => `#/p/${id}`

type Route = {
  /** The project filling the screen, or null. */
  openId: string | null
  /** The page on screen, or the one the open project was zoomed into from. */
  page: Page
  /** The page that was on screen before this one. */
  previous: Page
}

/** Where the URL leads from a route. */
function follow(route: Route): Route {
  const openId = /^#\/p\/(.+)$/.exec(location.hash)?.[1]
  if (openId) return { ...route, openId }
  const pages: Page[] = ['doing', 'focus', 'completed']
  const page = pages.find((name) => location.hash === pageHref[name]) ?? 'board'
  if (page === route.page) return { ...route, openId: null }
  return { openId: null, page, previous: route.page }
}

/** Goes to a page or zooms into a project. The URL hash is the source of truth. */
export function navigate(href: string) {
  location.hash = href
}

export const prefersReducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

/**
 * `morphId` is the project last zoomed into: its card on the page and the
 * full-screen view share view-transition names, so one grows out of the other.
 */
export function useRoute() {
  const [route, setRoute] = useState(() =>
    follow({ openId: null, page: 'board', previous: 'board' }),
  )
  const [morphId, setMorphId] = useState(route.openId)
  const latest = useRef(route)

  useEffect(() => {
    const onHashChange = () => {
      const from = latest.current
      const next = follow(from)
      latest.current = next
      const swap = () => flushSync(() => setRoute(next))
      // The old view must carry the right name before the browser captures it.
      // Between two pages nothing grows: one fades into the other.
      if (next.openId || !from.openId) flushSync(() => setMorphId(next.openId))
      if (!document.startViewTransition || prefersReducedMotion()) return swap()
      const transition = document.startViewTransition(swap)
      // Rejects when a newer transition replaces this one; the swap still ran.
      transition.ready.catch(() => {})
    }
    window.addEventListener('hashchange', onHashChange)
    return () => window.removeEventListener('hashchange', onHashChange)
  }, [])

  return { ...route, morphId }
}
