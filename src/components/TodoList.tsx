import { useEffect, useId, useLayoutEffect, useRef, useState, type RefObject } from 'react'
import { flushSync } from 'react-dom'
import { store, type Project, type Status, type Todo } from '../store'
import { prefersReducedMotion } from '../useOpenProject'
import { ArrowDownIcon, ArrowUpIcon, CrossIcon, PlusIcon } from './icons'

/** How long a ticked todo stays, crossed out, before it moves to Done. */
const STRIKE_MS = 480

/** Slides rows to their new place whenever the todos change. */
function useGlide(list: RefObject<HTMLElement | null>, todos: Todo[]) {
  const tops = useRef(new Map<string, number>())
  const last = useRef(todos)
  useLayoutEffect(() => {
    const next = new Map<string, number>()
    // Rows also move when the text size or column width changes, but then at once.
    const still = last.current === todos || prefersReducedMotion()
    last.current = todos
    // Once the list scrolls, the add field is stuck to the bottom and must stay put.
    const scrolls = list.current!.scrollHeight > list.current!.clientHeight
    for (const row of list.current!.querySelectorAll<HTMLElement>('[data-glide]')) {
      const key = row.dataset.glide!
      if (scrolls && row.matches('.add')) continue
      const from = tops.current.get(key)
      next.set(key, row.offsetTop)
      if (from === undefined || from === row.offsetTop || still) continue
      row.animate(
        { transform: [`translateY(${from - row.offsetTop}px)`, 'none'] },
        { duration: 420, easing: 'cubic-bezier(0.22, 1, 0.36, 1)' },
      )
    }
    tops.current = next
  })
}

export function TodoList({ project }: { project: Project }) {
  const section = (status: Status) => project.todos.filter((todo) => todo.status === status)
  const doing = section('doing')
  const next = section('todo')
  const done = section('done')
  const id = useId()
  const list = useRef<HTMLDivElement>(null)
  useGlide(list, project.todos)

  const items = (todos: Todo[]) => (
    <ul>
      {todos.map((todo) => (
        <TodoItem key={todo.id} projectId={project.id} todo={todo} />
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

function TodoItem({ projectId, todo }: { projectId: string; todo: Todo }) {
  // Set only while the text is being edited, so changes from another tab show up.
  const [draft, setDraft] = useState<string | null>(null)
  const text = draft ?? todo.text
  const move = (status: Status) => store.moveTodo(projectId, todo.id, status)

  const [ticked, setTicked] = useState(false)
  useEffect(() => {
    if (!ticked) return
    let saved = false
    const save = () => {
      if (!saved) store.moveTodo(projectId, todo.id, 'done')
      saved = true
    }
    const timer = setTimeout(save, prefersReducedMotion() ? 0 : STRIKE_MS)
    window.addEventListener('pagehide', save)
    return () => {
      clearTimeout(timer)
      window.removeEventListener('pagehide', save)
      save() // Zooming or switching to notes mid-strike must not lose the tick.
    }
  }, [ticked, projectId, todo.id])

  const commit = () => {
    if (draft === null) return
    setDraft(null)
    const next = draft.trim()
    if (!next) store.removeTodo(projectId, todo.id)
    else if (next !== todo.text) store.renameTodo(projectId, todo.id, next)
  }

  return (
    <li className="todo" data-status={ticked ? 'done' : todo.status} data-glide={todo.id}>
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
      </div>
    </li>
  )
}
