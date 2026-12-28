import type { CSSProperties } from 'react'
import { pageHref, type Page } from '../useRoute'

const PAGES: { page: Page; label: string }[] = [
  { page: 'board', label: 'All' },
  { page: 'doing', label: 'Doing' },
  { page: 'focus', label: 'Focus' },
]

type Props = {
  page: Page
  /** How many todos each page has, or null to keep the numbers out of sight. */
  counts: Record<Page, number> | null
}

/** The dock's switch between the board and the two pages that show less of it. */
export function Views({ page, counts }: Props) {
  const chosen = PAGES.findIndex((item) => item.page === page)
  return (
    <nav
      className={counts ? 'toggle views' : 'toggle views faded'}
      aria-label="Views"
      style={{ '--options': PAGES.length, '--chosen': chosen } as CSSProperties}
    >
      {PAGES.map((item) => (
        <a
          key={item.page}
          href={pageHref[item.page]}
          aria-current={item.page === page ? 'page' : undefined}
        >
          {item.label}
          {counts && counts[item.page] > 0 && (
            <>
              {' '}
              <span className="count">{counts[item.page]}</span>
            </>
          )}
        </a>
      ))}
    </nav>
  )
}
