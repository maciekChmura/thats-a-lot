import { expect, test } from 'vitest'
import { BACKUP_KEY, STORAGE_KEY, createStore } from './store'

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

test('moving a todo puts it at the end of its new section', () => {
  const store = createStore(memoryStorage())
  const id = store.addProject()
  ;['a', 'b', 'c'].forEach((text) => store.addTodo(id, text))
  const [a, b] = store.getSnapshot().projects[0]!.todos
  store.moveTodo(id, b!.id, 'doing')
  store.moveTodo(id, a!.id, 'doing')
  expect(texts(store)).toEqual(['todo:c', 'doing:b', 'doing:a'])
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
