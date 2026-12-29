import { useSyncExternalStore } from 'react'
import { parseLook, type Look } from './look'

export type Status = 'doing' | 'todo' | 'done'
export type Todo = {
  id: string
  text: string
  status: Status
  /** Its place in the Focus queue, lowest first. Only a todo in Doing can have one. */
  focus?: number
  /** When it was finished, in ms since 1970. Every todo in Done has it, and no other. */
  doneAt?: number
}
export type View = 'todos' | 'notes'
export type Project = {
  id: string
  name: string
  hue: number
  /** Which side the project's column shows on the board. */
  view: View
  notes: string
  todos: Todo[]
}

type Snapshot = {
  projects: Project[]
  /** The last deletion or import, while it can still be undone. Never persisted. */
  undo: { message: string; restore: () => void } | null
  saveFailed: boolean
  look: Look
}

type StorageLike = Pick<Storage, 'getItem' | 'setItem'>

export const STORAGE_KEY = 'thats-a-lot:v1'
export const LOOK_KEY = 'thats-a-lot:look'
export const BACKUP_KEY = 'thats-a-lot:unreadable'

// Close to the golden angle, so neighbours contrast. It shares no factor with
// 360, so stepping by it visits every hue before any comes up again.
const HUE_STEP = 137

function nextHue(projects: Project[]) {
  const used = new Set(projects.map((project) => project.hue))
  let hue = ((projects.at(-1)?.hue ?? 230 - HUE_STEP) + HUE_STEP) % 360
  for (let tries = 0; used.has(hue) && tries < 360; tries++) hue = (hue + HUE_STEP) % 360
  return hue
}

const newId = () => Math.random().toString(36).slice(2, 12)

export const displayName = (project: Project) => project.name.trim() || 'Untitled project'

/** A todo on a page that shows more than one project. */
export type Item = { project: Project; todo: Todo }

const allItems = (projects: Project[]): Item[] =>
  projects.flatMap((project) => project.todos.map((todo) => ({ project, todo })))

/** The todos picked with the eye, in the order Focus shows them. */
export const focusQueue = (projects: Project[]) =>
  allItems(projects)
    .filter(({ todo }) => todo.status === 'doing' && todo.focus !== undefined)
    .sort((a, b) => a.todo.focus! - b.todo.focus!)

/** The todos finished since a moment, the latest first. */
export const completedSince = (projects: Project[], since: number) =>
  allItems(projects)
    .filter(({ todo }) => todo.status === 'done' && todo.doneAt! >= since)
    .sort((a, b) => b.todo.doneAt! - a.todo.doneAt!)

// The app was a day old when it started to keep the time a todo was finished, so
// the ones from before then are from about this day.
const FIRST_DAY = new Date(2026, 11, 27, 12).getTime()

const withDoneAt = (projects: Project[]) =>
  projects.map((project) => ({
    ...project,
    todos: project.todos.map((todo) =>
      todo.status === 'done' ? { ...todo, doneAt: todo.doneAt ?? FIRST_DAY } : todo,
    ),
  }))

function parse(raw: string): Project[] {
  const data = JSON.parse(raw)
  if (!Array.isArray(data?.projects)) throw new Error('Unexpected saved data')
  // Before version 2, hues repeated every eight projects by accident. Since
  // then a hue is only shared when somebody chose the same colour twice.
  return withDoneAt(data.version === undefined ? withOwnHues(data.projects) : data.projects)
}

const serialize = (projects: Project[], indent?: number) =>
  JSON.stringify({ version: 2, projects }, null, indent)

function withOwnHues(list: Project[]) {
  const projects: Project[] = []
  for (const project of list) {
    const taken = projects.some(({ hue }) => hue === project.hue)
    projects.push(taken ? { ...project, hue: nextHue(projects) } : project)
  }
  return projects
}

// A file can hold anything, and one bad project would break the board on every
// visit, so imported projects are checked down to each todo.
const haveOwnIds = (items: { id: unknown }[]) =>
  items.every(({ id }) => typeof id === 'string' && /^[\w-]+$/.test(id)) &&
  new Set(items.map(({ id }) => id)).size === items.length

const isTodo = (todo: Todo) =>
  typeof todo.text === 'string' &&
  ['doing', 'todo', 'done'].includes(todo.status) &&
  [todo.focus, todo.doneAt].every((value) => value === undefined || Number.isFinite(value))

const isProject = (project: Project) =>
  typeof project.name === 'string' &&
  typeof project.notes === 'string' &&
  Number.isFinite(project.hue) &&
  ['todos', 'notes'].includes(project.view) &&
  Array.isArray(project.todos) &&
  project.todos.every(isTodo) &&
  haveOwnIds(project.todos)

const content = ({ name, hue, notes, todos }: Project) =>
  JSON.stringify([name, hue, notes, todos.map(({ id, text, status }) => [id, text, status])])

const insertAt = <T,>(list: T[], index: number, item: T) => [
  ...list.slice(0, index),
  item,
  ...list.slice(index),
]

/** The todos with one of them moved to a place in a section, or to its end. */
export function placeTodo(todos: Todo[], id: string, status: Status, index = Infinity): Todo[] {
  const todo = todos.find((item) => item.id === id)
  if (!todo) return todos
  const others = todos.filter((item) => item !== todo)
  const after = others.filter((item) => item.status === status)[index]
  // Leaving Doing takes it out of Focus.
  const focus = status === 'doing' ? todo.focus : undefined
  const doneAt = status === 'done' ? (todo.doneAt ?? Date.now()) : undefined
  const moved = { ...todo, status, focus, doneAt }
  return insertAt(others, after ? others.indexOf(after) : others.length, moved)
}

export function createStore(storage: StorageLike | null) {
  let snapshot: Snapshot = {
    projects: [],
    undo: null,
    saveFailed: storage === null,
    look: parseLook(null),
  }
  const listeners = new Set<() => void>()

  const emit = (patch: Partial<Snapshot>) => {
    snapshot = { ...snapshot, ...patch }
    listeners.forEach((listener) => listener())
  }

  const save = (projects: Project[], patch: Partial<Snapshot> = {}) => {
    let saveFailed = false
    try {
      if (!storage) throw new Error('No storage')
      storage.setItem(STORAGE_KEY, serialize(projects))
    } catch {
      saveFailed = true
    }
    emit({ projects, saveFailed, ...patch })
  }

  const editProject = (id: string, edit: (project: Project) => Project) =>
    snapshot.projects.map((project) => (project.id === id ? edit(project) : project))

  const editTodo = (projectId: string, todoId: string, patch: Partial<Todo>) =>
    editProject(projectId, (project) => ({
      ...project,
      todos: project.todos.map((todo) => (todo.id === todoId ? { ...todo, ...patch } : todo)),
    }))

  const withMoved = (projectId: string, todoId: string, status: Status, index?: number) =>
    editProject(projectId, (project) => ({
      ...project,
      todos: placeTodo(project.todos, todoId, status, index),
    }))

  const load = (raw: string | null) => {
    if (raw === null) return emit({ projects: [], undo: null })
    try {
      emit({ projects: parse(raw), undo: null })
    } catch {
      // Keep the unreadable data: the next save overwrites the main key.
      try {
        storage?.setItem(BACKUP_KEY, raw)
      } catch {
        emit({ saveFailed: true })
      }
    }
  }

  try {
    load(storage?.getItem(STORAGE_KEY) ?? null)
    emit({ look: parseLook(storage?.getItem(LOOK_KEY) ?? null) })
  } catch {
    emit({ saveFailed: true })
  }

  return {
    getSnapshot: () => snapshot,
    subscribe(listener: () => void) {
      listeners.add(listener)
      return () => void listeners.delete(listener)
    },
    /** Takes over what another tab just saved. */
    load,
    loadLook: (raw: string | null) => emit({ look: parseLook(raw) }),

    setLook(patch: Partial<Look>) {
      const look = { ...snapshot.look, ...patch }
      try {
        storage?.setItem(LOOK_KEY, JSON.stringify(look))
      } catch {
        // Only lost on the next visit, unlike a project.
      }
      emit({ look })
    },

    addProject() {
      const hue = nextHue(snapshot.projects)
      const project: Project = { id: newId(), name: '', hue, view: 'todos', notes: '', todos: [] }
      save([...snapshot.projects, project])
      return project.id
    },
    updateProject(id: string, patch: Partial<Pick<Project, 'name' | 'hue' | 'notes' | 'view'>>) {
      save(editProject(id, (project) => ({ ...project, ...patch })))
    },
    /** Moves a project to another place on the board. */
    moveProject(id: string, to: number) {
      const project = snapshot.projects.find((item) => item.id === id)
      if (!project) return
      save(insertAt(snapshot.projects.filter((item) => item !== project), to, project))
    },
    removeProject(id: string) {
      const index = snapshot.projects.findIndex((project) => project.id === id)
      const project = snapshot.projects[index]
      if (!project) return
      save(snapshot.projects.toSpliced(index, 1), {
        undo: {
          message: `Deleted ${displayName(project)}`,
          restore: () => save(insertAt(snapshot.projects, index, project), { undo: null }),
        },
      })
    },

    /** Every project as the text of a file, in the same shape as the saved data. */
    exportText: () => serialize(snapshot.projects, 2),
    /**
     * Reads an exported file without changing anything: which of its projects
     * are new, and which are here with other content. Throws on any other file.
     */
    readExport(raw: string) {
      const projects = parse(raw)
      if (projects.length === 0 || !projects.every(isProject) || !haveOwnIds(projects)) {
        throw new Error('Not an exported file')
      }
      const mine = new Map(snapshot.projects.map((project) => [project.id, project]))
      return {
        added: projects.filter(({ id }) => !mine.has(id)),
        changed: projects.filter((project) => {
          const own = mine.get(project.id)
          return own && content(own) !== content(project)
        }),
      }
    },
    /** Puts projects at the end of the board, or in place of the ones with the same id. */
    importProjects(incoming: Project[]) {
      const before = new Map(snapshot.projects.map((project) => [project.id, project]))
      const imported = new Map(incoming.map((project) => [project.id, project]))
      const kept = snapshot.projects.map((project) => imported.get(project.id) ?? project)
      const added = incoming.filter(({ id }) => !before.has(id))
      save([...kept, ...added], {
        undo: {
          message: `Imported ${incoming.length} ${incoming.length === 1 ? 'project' : 'projects'}`,
          // Only what the import touched, so changes made since then stay.
          restore: () =>
            save(
              snapshot.projects
                .filter(({ id }) => !imported.has(id) || before.has(id))
                .map((project) => (imported.has(project.id) ? before.get(project.id)! : project)),
              { undo: null },
            ),
        },
      })
    },

    addTodo(projectId: string, text: string) {
      const todo: Todo = { id: newId(), text, status: 'todo' }
      save(editProject(projectId, (project) => ({ ...project, todos: [...project.todos, todo] })))
    },
    renameTodo(projectId: string, todoId: string, text: string) {
      save(editTodo(projectId, todoId, { text }))
    },
    /** Moves a todo to a place in a section, or to its end. */
    moveTodo(projectId: string, todoId: string, status: Status, index?: number) {
      save(withMoved(projectId, todoId, status, index))
    },
    /** Moves a todo to Done from a view that only shows Doing, where it can't be unticked. */
    finishTodo(projectId: string, todoId: string) {
      const project = snapshot.projects.find((item) => item.id === projectId)
      const index = project?.todos.findIndex((todo) => todo.id === todoId) ?? -1
      const before = project?.todos[index]
      if (!before) return
      save(withMoved(projectId, todoId, 'done'), {
        undo: {
          message: 'Finished 1 todo',
          restore: () =>
            save(
              editProject(projectId, (item) => {
                const todo = item.todos.find(({ id }) => id === todoId)
                if (!todo) return item
                const others = item.todos.filter((other) => other !== todo)
                const { status, focus, doneAt } = before
                return { ...item, todos: insertAt(others, index, { ...todo, status, focus, doneAt }) }
              }),
              { undo: null },
            ),
        },
      })
    },
    /** Puts a todo at the end of the Focus queue, also when it is already in it. */
    focusTodo(projectId: string, todoId: string) {
      const last = focusQueue(snapshot.projects).at(-1)?.todo.focus ?? 0
      save(editTodo(projectId, todoId, { focus: last + 1 }))
    },
    unfocusTodo(projectId: string, todoId: string) {
      save(editTodo(projectId, todoId, { focus: undefined }))
    },
    removeTodo(projectId: string, todoId: string) {
      const project = snapshot.projects.find((item) => item.id === projectId)
      const index = project?.todos.findIndex((todo) => todo.id === todoId) ?? -1
      const todo = project?.todos[index]
      if (!todo) return
      save(
        editProject(projectId, (item) => ({ ...item, todos: item.todos.toSpliced(index, 1) })),
        {
          undo: {
            message: 'Deleted 1 todo',
            restore: () =>
              save(
                editProject(projectId, (item) => ({
                  ...item,
                  todos: insertAt(item.todos, index, todo),
                })),
                { undo: null },
              ),
          },
        },
      )
    },

    dismissUndo() {
      emit({ undo: null })
    },
  }
}

function browserStorage(): Storage | null {
  try {
    return globalThis.localStorage ?? null
  } catch {
    return null // Blocked by the browser's privacy settings.
  }
}

export const store = createStore(browserStorage())

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (event) => {
    if (event.key === STORAGE_KEY || event.key === null) store.load(event.newValue)
    if (event.key === LOOK_KEY || event.key === null) store.loadLook(event.newValue)
  })
}

export const useStore = () => useSyncExternalStore(store.subscribe, store.getSnapshot)
