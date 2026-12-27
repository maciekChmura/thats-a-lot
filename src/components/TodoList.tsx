import { useId, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { store, type Project, type Status, type Todo } from '../store'
import { CloseIcon, DownIcon, PlusIcon, UpIcon } from './icons'

export function TodoList({ project }: { project: Project }) {
  const section = (status: Status) => project.todos.filter((todo) => todo.status === status)
  const doing = section('doing')
  const next = section('todo')
  const done = section('done')
  const id = useId()

  const items = (todos: Todo[]) => (
    <ul>
      {todos.map((todo) => (
        <TodoItem key={todo.id} projectId={project.id} todo={todo} />
      ))}
    </ul>
  )

  return (
    <div className="todos">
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
          <summary>Done ({done.length})</summary>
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

  const commit = () => {
    if (draft === null) return
    setDraft(null)
    const next = draft.trim()
    if (!next) store.removeTodo(projectId, todo.id)
    else if (next !== todo.text) store.renameTodo(projectId, todo.id, next)
  }

  return (
    <li className="todo">
      <input
        type="checkbox"
        checked={todo.status === 'done'}
        aria-label={`Done: ${todo.text}`}
        onChange={(event) => move(event.target.checked ? 'done' : 'todo')}
      />
      {/* The wrapper mirrors the text in CSS so the textarea grows with it. */}
      <div className="todo-text" data-text={text}>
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
          <button type="button" title="Move to Doing" onClick={() => move('doing')}>
            <UpIcon />
            <span className="visually-hidden">Move to Doing: {todo.text}</span>
          </button>
        )}
        {todo.status === 'doing' && (
          <button type="button" title="Move back to To do" onClick={() => move('todo')}>
            <DownIcon />
            <span className="visually-hidden">Move back to To do: {todo.text}</span>
          </button>
        )}
        <button type="button" title="Delete" onClick={() => store.removeTodo(projectId, todo.id)}>
          <CloseIcon />
          <span className="visually-hidden">Delete: {todo.text}</span>
        </button>
      </div>
    </li>
  )
}
