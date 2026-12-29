// Holds the one life being played. Every action goes through `act`, which autosaves.
import { useSyncExternalStore } from 'react'
import { newLife, step, type Action, type Life, type Setup } from '../engine'
import { clearCurrent, loadCurrent, loadPast, saveCurrent, savePast } from '../save/db'
import { toPast, unpack, type PastLife } from '../save/format'

export type Tab = 'life' | 'assets' | 'people' | 'you'
export type PageId = 'actions' | 'school' | 'colleges' | 'work' | 'jobs' | 'careers' | 'shopping' | 'dealers' | 'dealer' | 'listing' | 'agents' | 'agent' | 'homelisting' | 'sell' | 'money' | 'home' | 'mind' | 'give' | 'car' | 'house'
export interface Page { id: PageId; arg?: string }
export type Route = 'loading' | 'title' | 'setup' | 'play' | 'past'
interface State { route: Route; tab: Tab; stack: Page[]; life: Life | null; past: PastLife[]; viewing: PastLife | null; toast: string | null; fresh: number; storage: boolean }

let state: State = { route: 'loading', tab: 'life', stack: [], life: null, past: [], viewing: null, toast: null, fresh: 0, storage: true }
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach(f => f())
}
export const useGame = () => useSyncExternalStore(f => (listeners.add(f), () => listeners.delete(f)), () => state)

// Saves run one after another so a slow one never lands on top of a newer one
let saving: Promise<unknown> = Promise.resolve()
const queue = (work: () => Promise<unknown>) => {
  saving = saving.then(work).then(() => { if (!state.storage) set({ storage: true }) }, () => { if (state.storage) set({ storage: false }) })
  return saving
}

export async function boot() {
  let life: Life | null = null
  let past: PastLife[] = []
  let problem: string | null = null
  try {
    life = await loadCurrent()
    past = await loadPast()
  } catch (e) {
    problem = e instanceof Error ? e.message : 'Your saves could not be opened.'
  }
  set({ route: 'title', life, past, storage: !problem })
  if (problem) toast(problem)
  navigator.storage?.persist?.().catch(() => {})
}

let toastTimer = 0
export function toast(text: string) {
  set({ toast: text })
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => set({ toast: null }), 3600)
}

/** The next tap clears the message, so it never sits on top of a button you want. */
export const hush = () => set({ toast: null })

export function act(action: Action): boolean {
  if (!state.life) return false
  const before = state.life.log.length
  const r = step(state.life, action)
  if (r.error) {
    toast(r.error)
    return false
  }
  const life = r.state
  set({ life, fresh: action.t === 'age' ? before : state.fresh, ...(action.t === 'age' || life.dead ? { tab: 'life' as Tab, stack: [] } : {}) })
  queue(() => saveCurrent(life))
  if (life.dead) {
    const done = toPast(life)
    set({ past: [...state.past.filter(p => p.id !== done.id), done] })
    queue(() => savePast(done))
  }
  return true
}

/** Shows what just went in the life log, for choices whose result you want to see right away. */
export function sayLast(kind?: string) {
  const log = state.life?.log ?? []
  const last = kind ? [...log].reverse().find(e => e.kind === kind) : log[log.length - 1]
  if (last) toast(last.text)
}
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
export function begin(setup: Setup, seed = newSeed()) {
  const life = newLife(setup, seed)
  set({ life, route: 'play', tab: 'life', stack: [], fresh: 0 })
  queue(() => saveCurrent(life))
}
export const go = (route: Route) => set({ route })
export const showTab = (tab: Tab) => set({ tab, stack: [] })
/** Open a page on top of the current one. Opening the Actions menu always starts from the top. */
export const open = (id: PageId, arg?: string) => set({ stack: id === 'actions' ? [{ id }] : [...state.stack, { id, arg }] })
export const back = () => set({ stack: state.stack.slice(0, -1) })
export const viewPast = (viewing: PastLife | null) => set({ viewing, route: viewing ? 'past' : 'title' })
export function abandon() {
  set({ life: null, route: 'title', tab: 'life', stack: [] })
  queue(() => clearCurrent())
}
export function importLife(text: string) {
  try {
    const life = unpack(text)
    set({ life, route: 'play', tab: 'life', stack: [], fresh: life.log.length })
    queue(() => saveCurrent(life))
    toast(`Loaded ${life.first} ${life.last}, ${life.age}.`)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'That file could not be read.')
  }
}
