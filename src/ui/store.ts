// Holds the one life being played. Every action goes through `act`, which autosaves.
import { useSyncExternalStore } from 'react'
import { newLife, step, type Action, type Life, type Setup } from '../engine'
import { clearCurrent, loadCurrent, loadPast, saveCurrent, savePast } from '../save/db'
import { toPast, unpack, type PastLife } from '../save/format'

export type Tab = 'life' | 'money' | 'career' | 'garage' | 'you'
export type Route = 'loading' | 'title' | 'setup-grad' | 'setup-eighteen' | 'play' | 'past'
interface State { route: Route; tab: Tab; life: Life | null; past: PastLife[]; viewing: PastLife | null; toast: string | null; fresh: number; storage: boolean }

let state: State = { route: 'loading', tab: 'life', life: null, past: [], viewing: null, toast: null, fresh: 0, storage: true }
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

export function act(action: Action): boolean {
  if (!state.life) return false
  const before = state.life.log.length
  const r = step(state.life, action)
  if (r.error) {
    toast(r.error)
    return false
  }
  const life = r.state
  set({ life, fresh: action.t === 'age' ? before : state.fresh, tab: action.t === 'age' || life.dead ? 'life' : state.tab })
  queue(() => saveCurrent(life))
  if (life.dead) {
    const done = toPast(life)
    set({ past: [...state.past.filter(p => p.id !== done.id), done] })
    queue(() => savePast(done))
  }
  return true
}

export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
export function begin(setup: Setup, seed = newSeed()) {
  const life = newLife(setup, seed)
  set({ life, route: 'play', tab: 'life', fresh: 0 })
  queue(() => saveCurrent(life))
}
export const go = (route: Route) => set({ route })
export const showTab = (tab: Tab) => set({ tab })
export const viewPast = (viewing: PastLife | null) => set({ viewing, route: viewing ? 'past' : 'title' })
export function abandon() {
  set({ life: null, route: 'title', tab: 'life' })
  queue(() => clearCurrent())
}
export function importLife(text: string) {
  try {
    const life = unpack(text)
    set({ life, route: 'play', tab: 'life', fresh: life.log.length })
    queue(() => saveCurrent(life))
    toast(`Loaded ${life.first} ${life.last}, ${life.age}.`)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'That file could not be read.')
  }
}
