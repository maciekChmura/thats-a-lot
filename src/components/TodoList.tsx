import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { store, type Project, type Status, type Todo } from '../store'
import { prefersReducedMotion } from '../useRoute'
import { ArrowDownIcon, ArrowUpIcon, CrossIcon, EyeIcon, GripIcon, PlusIcon } from './icons'
import { useTodoDrag, type TodoDrag } from './useTodoDrag'

/** How long a ticked todo stays, crossed out, before it moves to Done. */
export const STRIKE_MS = 480

/** Slides the items of a list, marked with `data-glide`, to their new place whenever `data` changes. */
export function useGlide(
  list: RefObject<HTMLElement | null>,
  data: unknown,
  items = '[data-glide]',
) {
  const places = useRef(new Map<string, { x: number; y: number }>())
  const last = useRef(data)
  useLayoutEffect(() => {
    const next: typeof places.current = new Map()
    // Items also move when the text size or column width changes, but then at once.
    const still = last.current === data || prefersReducedMotion()
    last.current = data
    // Once the list scrolls, the add field is stuck to the bottom and must stay put.
    const scrolls = list.current && list.current.scrollHeight > list.current.clientHeight
    for (const item of list.current?.querySelectorAll<HTMLElement>(items) ?? []) {
      const key = item.dataset.glide!
      if (scrolls && item.matches('.add')) continue
      const from = places.current.get(key)
      const to = { x: item.offsetLeft, y: item.offsetTop }
      next.set(key, to)
      if (!from || (from.x === to.x && from.y === to.y) || still) continue
      // Only the slot a dragged todo will drop into, which should be there already.
      if (item.matches('[data-lifted]')) continue
      item.animate(
        { transform: [`translate(${from.x - to.x}px, ${from.y - to.y}px)`, 'none'] },
        { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    }
    places.current = next
  })
}

export function TodoList({ project }: { project: Project }) {
  const list = useRef<HTMLDivElement>(null)
  const { todos, drag } = useTodoDrag(list, project)
  useGlide(list, todos)
  const section = (status: Status) => todos.filter((todo) => todo.status === status)
  const doing = section('doing')
  const next = section('todo')
  const done = section('done')
  const id = useId()

  const items = (todos: Todo[]) => (
    <ul>
      {todos.map((todo) => (
        <TodoItem key={todo.id} projectId={project.id} todo={todo} drag={drag} />
      ))}
    </ul>
  )

  return (
    <div ref={list} className="todos">
      <section className="doing" aria-labelledby={`${id}-doing`}>
        <h3 id={`${id}-doing`}>Doing</h3>
        {doing.length > 0 ? items(doing) : <p className="hint">Nothing in progress</p>}
      </section>

      <section className="next" aria-labelledby={`${id}-next`}>
        <h3 id={`${id}-next`}>To do</h3>
        {items(next)}
        <AddTodo projectId={project.id} />
      </section>

      {done.length > 0 && (
        <details className="done">
          <summary>
            <span className="when-closed">Show</span>
            <span className="when-open">Hide</span> {done.length} done
          </summary>
          {items(done)}
        </details>
      )}
    </div>
  )
}

function AddTodo({ projectId }: { projectId: string }) {
  const [text, setText] = useState('')
  const ref = useRef<HTMLFormElement>(null)

  return (
    <form
      ref={ref}
      className="add"
      data-glide="add"
      onSubmit={(event) => {
        event.preventDefault()
        if (!text.trim()) return
        flushSync(() => store.addTodo(projectId, text.trim()))
        setText('')
        const list = ref.current!.previousElementSibling
        list?.lastElementChild?.scrollIntoView({ inline: 'nearest', block: 'nearest' })
      }}
    >
      <PlusIcon />
      <input
        value={text}
        placeholder="Add a todo"
        aria-label="Add a todo"
        autoComplete="off"
        enterKeyHint="done"
        onChange={(event) => setText(event.target.value)}
      />
    </form>
  )
}

type TodoItemProps = {
  projectId: string
  todo: Todo
  /** Once done it leaves this view, so ticking it offers Undo. */
  leaves?: boolean
  /** Left out where there is nothing to move it past. */
  drag?: TodoDrag
}

export function TodoItem({ projectId, todo, leaves = false, drag }: TodoItemProps) {
  // Set only while the text is being edited, so changes from another tab show up.
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? todo.text
  const move = (status: Status) => store.moveTodo(projectId, todo.id, status)
  const inFocus = todo.focus !== undefined

  const [ticked, setTicked] = useState(false)
  useEffect(() => {
    if (!ticked) return
    let saved = false
    const save = () => {
      if (saved) return
      saved = true
      if (leaves) store.finishTodo(projectId, todo.id)
      else store.moveTodo(projectId, todo.id, 'done')
    }
    const timer = setTimeout(save, prefersReducedMotion() ? 0 : STRIKE_MS)
    window.addEventListener('pagehide', save)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', save)
      save() // Zooming or switching to notes mid-strike must not lose the tick.
    }
  }, [ticked, projectId, todo.id, leaves])

  const commit = () => {
    if (draft === null) return
    setDraft(null)
    const next = draft.trim()
    if (!next) store.removeTodo(projectId, todo.id)
    else if (next !== todo.text) store.renameTodo(projectId, todo.id, next)
  }

  return (
    <li
      className="todo"
      data-status={ticked ? 'done' : todo.status}
      data-glide={todo.id}
      data-lifted={drag?.liftedId === todo.id || undefined}
    >
      <input
        type="checkbox"
        checked={ticked || todo.status === 'done'}
        aria-label={`Done: ${todo.text}`}
        onChange={() => (todo.status === 'done' ? move('todo') : setTicked(true))}
      />
      <div className="todo-text">
        {/* Same text underneath: the textarea grows with it, and it carries the strike. */}
        <div className="todo-mirror" aria-hidden="true">
          <span>{text}</span>{' '}
        </div>
        <textarea
          rows={1}
          value={text}
          aria-label="Todo text"
          onChange={(event) => setDraft(event.target.value.replace(/\s*\n\s*/g, ' '))}
          onBlur={commit}
          onKeyDown={(event) => {
            if (event.key !== 'Enter' || event.nativeEvent.isComposing) return
            event.preventDefault()
            event.currentTarget.blur()
          }}
        />
      </div>
      <div className="todo-actions">
        {todo.status === 'todo' && (
          <button
            type="button"
            title="Move to Doing"
            aria-label={`Move to Doing: ${todo.text}`}
            onClick={() => move('doing')}
          >
            <ArrowUpIcon />
          </button>
        )}
        {todo.status === 'doing' && (
          <button
            type="button"
            title="Move back to To do"
            aria-label={`Move back to To do: ${todo.text}`}
            onClick={() => move('todo')}
          >
            <ArrowDownIcon />
          </button>
        )}
        <button
          type="button"
          title="Delete"
          aria-label={`Delete: ${todo.text}`}
          onClick={() => store.removeTodo(projectId, todo.id)}
        >
          <CrossIcon />
        </button>
        {todo.status === 'doing' && (
          <button
            type="button"
            className="eye"
            title={inFocus ? 'Take out of Focus' : 'Put in Focus'}
            aria-label={`In Focus: ${todo.text}`}
            aria-pressed={inFocus}
            onClick={() =>
              inFocus
                ? store.unfocusTodo(projectId, todo.id)
                : store.focusTodo(projectId, todo.id)
            }
          >
            <EyeIcon />
          </button>
        )}
      </div>
      {drag && todo.status !== 'done' && (
        <button
          type="button"
          className="grip"
          title="Drag to move"
          aria-label={`Move with the up and down arrow keys: ${todo.text}`}
          onPointerDown={(event) => drag.grab(event, todo.id)}
          onKeyDown={(event) => {
            if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return
            event.preventDefault()
            drag.nudge(todo.id, event.key === 'ArrowUp' ? -1 : 1)
          }}
        >
          <GripIcon />
        </button>
      )}
    </li>
  )
}
