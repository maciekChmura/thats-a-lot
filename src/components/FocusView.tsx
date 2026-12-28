import { useId, useRef, type CSSProperties, type MouseEvent } from 'react'
import { flushSync } from 'react-dom'
import { displayName, store, type Project, type Todo } from '../store'
import { pageHref, prefersReducedMotion, projectHref } from '../useRoute'
import { CheckIcon, EyeIcon } from './icons'
import { Progress } from './Progress'
import { STRIKE_MS } from './TodoList'

/** How many cards the deck shows; more would not say more. */
const DECK = 3

/** Where a card goes when it leaves the top of the deck. */
const EXITS = {
  done: { transform: ['none', 'translateY(-40px)'], opacity: [1, 0] },
  later: { transform: ['none', 'translateX(55%) rotate(4deg)'], opacity: [1, 1, 0] },
  out: { transform: ['none', 'scale(0.94)'], opacity: [1, 0] },
}
type Exit = keyof typeof EXITS

type Props = { queue: { project: Project; todo: Todo }[]; morphId: string | null }

/** One todo at a time. The others in focus are blank cards underneath. */
export function FocusView({ queue, morphId }: Props) {
  const deck = useRef<HTMLDivElement>(null)
  const exits = useRef<HTMLDivElement>(null)
  const taskId = useId()

  /**
   * The change is saved at once and the next card is there right away. What
   * leaves is a copy of the card, so nothing is lost when the page goes away.
   */
  const leave = (event: MouseEvent<HTMLButtonElement>, exit: Exit, change: () => void) => {
    const held = document.activeElement === event.currentTarget
    const card = deck.current!.querySelector<HTMLElement>('[data-top]')!
    const copy = card.cloneNode(true) as HTMLElement
    copy.classList.remove('morph')
    copy.inert = true
    Object.assign(copy.style, {
      left: `${card.offsetLeft}px`,
      top: `${card.offsetTop}px`,
      width: `${card.offsetWidth}px`,
      height: `${card.offsetHeight}px`,
    })

    flushSync(change)
    if (held) {
      // The button went with its card, so the keyboard moves on to the next one.
      const next = deck.current?.querySelector<HTMLElement>(`[data-exit="${exit}"]`)
      ;(next ?? deck.current?.querySelector<HTMLElement>('[data-exit="done"]'))?.focus()
    }
    if (prefersReducedMotion()) return

    exits.current!.append(copy)
    copy.getBoundingClientRect() // Without this the strike would not animate.
    copy.dataset.exit = exit
    copy.animate(EXITS[exit], {
      duration: 320,
      delay: exit === 'done' ? STRIKE_MS : 0,
      easing: 'ease-in',
      fill: 'forwards',
    }).onfinish = () => copy.remove()
  }

  return (
    <main className="focus-view">
      {queue.length > 0 && (
        <div ref={deck} className="deck">
          {queue.slice(0, DECK).map(({ project, todo }, depth) => (
            <article
              key={`${project.id}/${todo.id}`}
              className={depth === 0 && project.id === morphId ? 'focus-card morph' : 'focus-card'}
              data-top={depth === 0 || undefined}
              aria-hidden={depth > 0 || undefined}
              style={{ '--hue': project.hue, '--depth': depth } as CSSProperties}
            >
              <div className="card">
                {depth === 0 && (
                  <>
                    <header className="title">
                      <Progress project={project} />
                      <h2>
                        <a
                          href={projectHref(project.id)}
                          title={`Zoom in on ${displayName(project)}`}
                        >
                          {displayName(project)}
                        </a>
                      </h2>
                      <button
                        type="button"
                        className="eye"
                        data-exit="out"
                        title="Take out of Focus"
                        aria-label="In Focus"
                        aria-pressed
                        onClick={(event) =>
                          leave(event, 'out', () => store.unfocusTodo(project.id, todo.id))
                        }
                      >
                        <EyeIcon />
                      </button>
                    </header>
                    <h1 id={taskId} data-long={todo.text.length > 80 || undefined}>
                      <span>{todo.text}</span>
                    </h1>
                    {/* A key held down must not run through the whole deck. */}
                    <div
                      className="focus-actions"
                      onKeyDown={(event) => event.repeat && event.preventDefault()}
                    >
                      <button
                        type="button"
                        className="button finish"
                        data-exit="done"
                        aria-describedby={taskId}
                        onClick={(event) => {
                          // The second half of a double click would finish the next one too.
                          if (event.detail > 1) return
                          leave(event, 'done', () => store.finishTodo(project.id, todo.id))
                        }}
                      >
                        <CheckIcon />
                        Done
                      </button>
                      {queue.length > 1 && (
                        <button
                          type="button"
                          className="button quiet"
                          data-exit="later"
                          title="Put it under the others"
                          onClick={(event) =>
                            leave(event, 'later', () => store.focusTodo(project.id, todo.id))
                          }
                        >
                          Later
                        </button>
                      )}
                    </div>
                  </>
                )}
              </div>
            </article>
          ))}
        </div>
      )}
      {/* Filled by hand in `leave`, so React must find nothing of its own here. */}
      <div ref={exits} className="exits" />
      {queue.length === 0 && (
        <div className="empty">
          <h1>Nothing in focus</h1>
          <p>Pick what you're doing now with the eye beside it. It shows up here, one todo at a time.</p>
          <a className="button primary" href={pageHref.doing}>
            Go to Doing
          </a>
        </div>
      )}
    </main>
  )
}
