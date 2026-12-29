import type { CSSProperties } from 'react'
import { pageHref, type Page } from '../useRoute'
import { CompletedIcon } from './icons'

type Option = Exclude<Page, 'completed'>
const OPTIONS: { page: Option; label: string }[] = [
  { page: 'board', label: 'All' },
  { page: 'doing', label: 'Doing' },
  { page: 'focus', label: 'Focus' },
]

type Props = {
  page: Page
  /** How many todos each page has, or null to keep the numbers out of sight. */
  counts: Record<Option, number> | null
}

/**
 * The dock's switch between the board and the two pages that show less of it.
 * What is completed is no such page, so it has a button of its own beside it.
 */
export function Views({ page, counts }: Props) {
  const chosen = OPTIONS.findIndex((item) => item.page === page)
  return (
    <nav className="pages" aria-label="Views">
      <div
        className={counts ? 'toggle views' : 'toggle views faded'}
        style={{ '--options': OPTIONS.length, '--chosen': chosen } as CSSProperties}
      >
        {OPTIONS.map((item) => (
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
      </div>
      {counts && (
        <a
          className="button quiet"
          href={pageHref.completed}
          title="Completed"
          aria-label="Completed"
          aria-current={page === 'completed' ? 'page' : undefined}
        >
          <CompletedIcon />
        </a>
      )}
    </nav>
  )
}
