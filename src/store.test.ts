import { expect, test, vi } from 'vitest'
import { COLOURS } from './colours'
import { DEFAULT_LOOK } from './look'
import { dayName, dayStart } from './days'
import {
  BACKUP_KEY,
  completedSince,
  createStore,
  focusQueue,
  LOOK_KEY,
  STORAGE_KEY,
} from './store'

function memoryStorage(initial: Record<string, string> = {}) {
  const data = new Map(Object.entries(initial))
  return {
    data,
    getItem: (key: string) => data.get(key) ?? null,
    setItem: (key: string, value: string) => void data.set(key, value),
  }
}

const texts = (store: ReturnType<typeof createStore>) =>
  store.getSnapshot().projects[0]!.todos.map((todo) => `${todo.status}:${todo.text}`)

test('projects survive a reload', () => {
  const storage = memoryStorage()
  const store = createStore(storage)
  const id = store.addProject()
  store.updateProject(id, { name: 'Zażółć', notes: 'gęślą jaźń', view: 'notes' })
  store.addTodo(id, 'one')

  expect(createStore(storage).getSnapshot().projects).toEqual(store.getSnapshot().projects)
})

test('every project gets its own hue, far from its neighbour', () => {
  const store = createStore(memoryStorage())
  for (let i = 0; i < 20; i++) store.addProject()
  store.removeProject(store.getSnapshot().projects[4]!.id)
  for (let i = 0; i < 20; i++) store.addProject()

  const hues = store.getSnapshot().projects.map((project) => project.hue)
  expect(new Set(hues).size).toBe(hues.length)
  hues.slice(-20).forEach((hue, i, added) => {
    if (i === 0) return
    const apart = Math.abs(hue - added[i - 1]!)
    expect(Math.min(apart, 360 - apart)).toBeGreaterThan(60)
  })
})

test('boards saved with repeating hues get a different one for each project', () => {
  const old = [250, 85, 10, 155, 300, 55, 200, 125, 250, 85].map((hue, i) => ({
    id: `p${i}`,
    name: `Project ${i}`,
    hue,
    view: 'todos',
    notes: '',
    todos: [],
  }))
  const storage = memoryStorage({ [STORAGE_KEY]: JSON.stringify({ projects: old }) })
  const { projects } = createStore(storage).getSnapshot()

  expect(projects.map((project) => project.name)).toEqual(old.map((project) => project.name))
  expect(projects.slice(0, 8).map((project) => project.hue)).toEqual(
    old.slice(0, 8).map((project) => project.hue),
  )
  expect(new Set(projects.map((project) => project.hue)).size).toBe(10)
})

test('a project can be moved to any place on the board', () => {
  const storage = memoryStorage()
  const store = createStore(storage)
  const [a, b, c] = ['a', 'b', 'c'].map((name) => {
    const id = store.addProject()
    store.updateProject(id, { name })
    return id
  }) as [string, string, string]
  const names = () => createStore(storage).getSnapshot().projects.map((project) => project.name)

  store.moveProject(a, 2)
  expect(names()).toEqual(['b', 'c', 'a'])
  store.moveProject(c, 0)
  expect(names()).toEqual(['c', 'b', 'a'])
  store.moveProject(b, 1)
  store.moveProject('gone', 0)
  expect(names()).toEqual(['c', 'b', 'a'])
})

test('moving a todo puts it at the end of its new section', () => {
  const store = createStore(memoryStorage())
  const id = store.addProject()
  ;['a', 'b', 'c'].forEach((text) => store.addTodo(id, text))
  const [a, b] = store.getSnapshot().projects[0]!.todos
  store.moveTodo(id, b!.id, 'doing')
  store.moveTodo(id, a!.id, 'doing')
  expect(texts(store)).toEqual(['todo:c', 'doing:b', 'doing:a'])
})

test('a todo can be moved to any place in its section or in the other one', () => {
  const store = createStore(memoryStorage())
  const id = store.addProject()
  ;['a', 'b', 'c', 'd'].forEach((text) => store.addTodo(id, text))
  const [a, b, c, d] = store.getSnapshot().projects[0]!.todos.map((todo) => todo.id)
  const shown = () =>
    ['doing', 'todo'].map((status) =>
      texts(store)
        .filter((text) => text.startsWith(status))
        .map((text) => text.split(':')[1])
        .join(''),
    )

  store.moveTodo(id, d!, 'todo', 0)
  expect(shown()).toEqual(['', 'dabc'])
  store.moveTodo(id, d!, 'todo', 2)
  expect(shown()).toEqual(['', 'abdc'])
  store.moveTodo(id, b!, 'doing', 0)
  store.moveTodo(id, c!, 'doing', 0)
  store.moveTodo(id, a!, 'doing', 1)
  expect(shown()).toEqual(['cab', 'd'])
  store.moveTodo(id, a!, 'todo', 1)
  expect(shown()).toEqual(['cb', 'da'])

  // Reordering within Doing keeps it in focus.
  store.focusTodo(id, b!)
  store.moveTodo(id, b!, 'doing', 0)
  expect(store.getSnapshot().projects[0]!.todos.find((todo) => todo.id === b)!.focus).toBe(1)
})

test('undo puts a deleted todo and a deleted project back in place', () => {
  const store = createStore(memoryStorage())
  const id = store.addProject()
  store.addProject()
  ;['a', 'b', 'c'].forEach((text) => store.addTodo(id, text))

  store.removeTodo(id, store.getSnapshot().projects[0]!.todos[1]!.id)
  expect(texts(store)).toEqual(['todo:a', 'todo:c'])
  store.getSnapshot().undo!.restore()
  expect(texts(store)).toEqual(['todo:a', 'todo:b', 'todo:c'])

  store.removeProject(id)
  expect(store.getSnapshot().projects).toHaveLength(1)
  store.getSnapshot().undo!.restore()
  expect(store.getSnapshot().projects[0]!.id).toBe(id)
  expect(store.getSnapshot().undo).toBeNull()
})

test('unreadable saved data is backed up before it is replaced', () => {
  const storage = memoryStorage({ [STORAGE_KEY]: '{not json' })
  const store = createStore(storage)
  expect(store.getSnapshot().projects).toEqual([])
  store.addProject()
  expect(storage.data.get(BACKUP_KEY)).toBe('{not json')
})

test('a failed save is reported and the change stays on screen', () => {
  const store = createStore({
    getItem: () => null,
    setItem: () => {
      throw new Error('QuotaExceededError')
    },
  })
  store.addProject()
  expect(store.getSnapshot()).toMatchObject({ saveFailed: true, projects: [{ name: '' }] })
})

function boardWith(...names: string[]) {
  const store = createStore(memoryStorage())
  const ids = names.map((name) => {
    const id = store.addProject()
    store.updateProject(id, { name })
    store.addTodo(id, `${name} todo`)
    return id
  })
  return { store, ids, names: () => store.getSnapshot().projects.map((project) => project.name) }
}

test('an exported board can be imported into an empty one', () => {
  const { store } = boardWith('Łazienka', 'Garden')
  const other = createStore(memoryStorage())
  const { added, changed } = other.readExport(store.exportText())
  expect(changed).toEqual([])

  other.importProjects(added)
  expect(other.getSnapshot().projects).toEqual(store.getSnapshot().projects)
  expect(other.readExport(store.exportText())).toEqual({ added: [], changed: [] })
})

test('import keeps every other project, and undo reverts only the import', () => {
  const { store, ids, names } = boardWith('a', 'b', 'c')
  const file = store.exportText()
  store.updateProject(ids[0]!, { name: 'a, newer' })
  store.removeProject(ids[1]!)
  store.updateProject(ids[2]!, { view: 'notes' }) // Not worth asking about.

  const { added, changed } = store.readExport(file)
  expect(added.map((project) => project.name)).toEqual(['b'])
  expect(changed.map((project) => project.name)).toEqual(['a'])

  store.importProjects(added)
  expect(names()).toEqual(['a, newer', 'c', 'b'])
  store.getSnapshot().undo!.restore()
  expect(names()).toEqual(['a, newer', 'c'])

  store.importProjects([...changed, ...added])
  expect(names()).toEqual(['a', 'c', 'b'])
  store.updateProject(ids[2]!, { name: 'c, edited since' })
  store.getSnapshot().undo!.restore()
  expect(names()).toEqual(['a, newer', 'c, edited since'])
})

test('two projects can have the same chosen colour, also after a reload or an import', () => {
  const storage = memoryStorage()
  const store = createStore(storage)
  const ids = [store.addProject(), store.addProject(), store.addProject()]
  for (const id of ids) store.updateProject(id, { hue: 144 })
  const hues = (from: ReturnType<typeof createStore>) =>
    from.getSnapshot().projects.map((project) => project.hue)

  expect(hues(createStore(storage))).toEqual([144, 144, 144])

  const other = createStore(memoryStorage())
  other.importProjects(other.readExport(store.exportText()).added)
  expect(hues(other)).toEqual([144, 144, 144])

  other.updateProject(ids[0]!, { hue: 7 })
  expect(other.readExport(store.exportText()).changed).toHaveLength(1)
})

test('the first eight projects get the colours there are to choose from', () => {
  const store = createStore(memoryStorage())
  for (let i = 0; i < 8; i++) store.addProject()
  const hues = store.getSnapshot().projects.map((project) => project.hue)
  expect(hues.sort((a, b) => a - b)).toEqual(COLOURS.map((colour) => colour.hue))
})

test('files that are not a sound export are rejected', () => {
  const { store } = boardWith('a')
  const good = JSON.parse(store.exportText()).projects[0]
  const file = (...projects: unknown[]) => JSON.stringify({ projects })
  expect(() => store.readExport(file(good))).not.toThrow()

  const bad = [
    '',
    'not json',
    'null',
    '[]',
    '{"projects":{}}',
    file(),
    file(null),
    file({ ...good, todos: undefined }),
    file({ ...good, notes: 5 }),
    file({ ...good, hue: 'red' }),
    file({ ...good, view: 'calendar' }),
    file({ ...good, id: 'a b' }),
    file({ ...good, todos: [null] }),
    file({ ...good, todos: [{ id: 'x', text: 'x', status: 'later' }] }),
    file({ ...good, todos: [good.todos[0], good.todos[0]] }),
    file(good, good),
  ]
  for (const raw of bad) expect(() => store.readExport(raw), raw).toThrow()
})

test('the look survives a reload and stays out of exports', () => {
  const storage = memoryStorage()
  const store = createStore(storage)
  store.addProject()
  const file = store.exportText()
  store.setLook({ text: 19 })
  store.setLook({ width: 560 })

  expect(createStore(storage).getSnapshot().look).toEqual({ text: 19, width: 560 })
  expect(store.exportText()).toBe(file)
})

test('an unusable look falls back to the default', () => {
  for (const raw of ['', 'null', '7', '{"text":"big","width":9000}', '{"text":0}']) {
    const store = createStore(memoryStorage({ [LOOK_KEY]: raw }))
    expect(store.getSnapshot().look, raw).toEqual(DEFAULT_LOOK)
  }
})

/** A project with the todos a, b and c, all in Doing. */
function threeDoing(storage = memoryStorage()) {
  const store = createStore(storage)
  const id = store.addProject()
  ;['a', 'b', 'c'].forEach((text) => store.addTodo(id, text))
  const [a, b, c] = store.getSnapshot().projects[0]!.todos.map((todo) => todo.id)
  ;[a!, b!, c!].forEach((todo) => store.moveTodo(id, todo, 'doing'))
  return { store, id, a: a!, b: b!, c: c! }
}
const queue = (store: ReturnType<typeof createStore>) =>
  focusQueue(store.getSnapshot().projects).map(({ todo }) => todo.text)

test('todos come into focus in the order they were picked, and "Later" is the end of the queue', () => {
  const { store, id, a, b, c } = threeDoing()
  expect(queue(store)).toEqual([])
  ;[c, a, b].forEach((todo) => store.focusTodo(id, todo))
  expect(queue(store)).toEqual(['c', 'a', 'b'])
  store.focusTodo(id, c)
  expect(queue(store)).toEqual(['a', 'b', 'c'])
  store.unfocusTodo(id, b)
  expect(queue(store)).toEqual(['a', 'c'])
  expect(texts(store)).toEqual(['doing:a', 'doing:b', 'doing:c'])
})

test('the focus queue survives a reload, an export and an import', () => {
  const storage = memoryStorage()
  const { store, id, a, b } = threeDoing(storage)
  ;[b, a].forEach((todo) => store.focusTodo(id, todo))
  expect(queue(createStore(storage))).toEqual(['b', 'a'])

  const other = createStore(memoryStorage())
  other.importProjects(other.readExport(store.exportText()).added)
  expect(queue(other)).toEqual(['b', 'a'])
})

test('a todo that leaves Doing leaves the focus queue for good', () => {
  const { store, id, a, b } = threeDoing()
  ;[a, b].forEach((todo) => store.focusTodo(id, todo))
  store.moveTodo(id, a, 'todo')
  store.moveTodo(id, b, 'done')
  ;[a, b].forEach((todo) => store.moveTodo(id, todo, 'doing'))
  expect(queue(store)).toEqual([])
})

test('undo puts a finished todo back in its place and in focus', () => {
  const { store, id, a, b } = threeDoing()
  ;[b, a].forEach((todo) => store.focusTodo(id, todo))
  store.finishTodo(id, b)
  expect(texts(store)).toEqual(['doing:a', 'doing:c', 'done:b'])
  expect(queue(store)).toEqual(['a'])
  store.renameTodo(id, b, 'B')
  store.getSnapshot().undo!.restore()
  expect(texts(store)).toEqual(['doing:a', 'doing:B', 'doing:c'])
  expect(queue(store)).toEqual(['B', 'a'])
  expect(store.getSnapshot().undo).toBeNull()
})

test('a file with an unusable place in the focus queue is rejected', () => {
  const { store, id, a } = threeDoing()
  store.focusTodo(id, a)
  const text = store.exportText()
  expect(text).toContain('"focus": 1')
  expect(() => store.readExport(text.replace('"focus": 1', '"focus": "1"'))).toThrow()
  expect(() => store.readExport(text)).not.toThrow()
})

const at = (day: number, hour = 12) => new Date(2027, 2, day, hour).getTime()
const finished = (store: ReturnType<typeof createStore>, since = 0) =>
  completedSince(store.getSnapshot().projects, since).map(({ todo }) => todo.text)

test('completed todos are kept with the time they were finished, the latest first', () => {
  vi.useFakeTimers()
  try {
    const storage = memoryStorage()
    const { store, id, a, b, c } = threeDoing(storage)
    vi.setSystemTime(at(1))
    store.moveTodo(id, b, 'done')
    vi.setSystemTime(at(2))
    store.finishTodo(id, c)
    vi.setSystemTime(at(3))
    store.finishTodo(id, a)
    store.getSnapshot().undo!.restore()
    expect(finished(store)).toEqual(['c', 'b'])
    store.moveTodo(id, a, 'done')
    expect(finished(store)).toEqual(['a', 'c', 'b'])
    expect(finished(createStore(storage), at(2, 0))).toEqual(['a', 'c'])

    // Moving it within Done is not finishing it again; finishing it again is.
    store.moveTodo(id, b, 'done')
    expect(finished(store)).toEqual(['a', 'c', 'b'])
    store.moveTodo(id, b, 'todo')
    expect(finished(store)).toEqual(['a', 'c'])
    expect(store.exportText().match(/doneAt/g)).toHaveLength(2)
    vi.setSystemTime(at(4))
    store.moveTodo(id, b, 'done')
    expect(finished(store)[0]).toBe('b')
  } finally {
    vi.useRealTimers()
  }
})

test('todos finished before the time was kept count as finished on the first day', () => {
  const todos = [
    { id: 'x', text: 'x', status: 'done' },
    { id: 'y', text: 'y', status: 'doing' },
  ]
  const old = { id: 'p', name: 'Old', hue: 7, view: 'todos', notes: '', todos }
  const raw = JSON.stringify({ version: 2, projects: [old] })
  const store = createStore(memoryStorage({ [STORAGE_KEY]: raw }))
  const [x, y] = store.getSnapshot().projects[0]!.todos
  expect(new Date(x!.doneAt!).toDateString()).toBe('Sun Dec 27 2026')
  expect(y).toEqual(todos[1])

  const other = createStore(memoryStorage())
  other.importProjects(other.readExport(raw).added)
  expect(finished(other)).toEqual(['x'])
  const text = other.exportText()
  expect(() => other.readExport(text.replace(/"doneAt": \d+/, '"doneAt": "now"'))).toThrow()
})

test('a day starts at midnight, also across a change of the clocks', () => {
  const noon = new Date(2027, 3, 10, 12).getTime()
  const today = dayStart(noon)
  expect(new Date(today).getHours()).toBe(0)
  expect(new Date(dayStart(noon, 30))).toEqual(new Date(2027, 2, 11))
  expect(dayName(dayStart(noon, 1), today)).toBe('Yesterday')
  expect(dayName(dayStart(noon, 2), today)).toBe('Thursday 8 April')
})
