// Holds the one life being played. Every action goes through `act`, which autosaves.
import { firstPerson, headline } from '../engine/voice'
import { useSyncExternalStore } from 'react'
import { newLife, step, type Action, type Big, type LogEntry, type Life, type Setup } from '../engine'
import { clearCurrent, loadCurrent, loadPast, saveCurrent, savePast } from '../save/db'
import { toPast, unpack, type PastLife, renamed } from '../save/format'

/** The four lists behind the bottom row, plus Profile behind your name. */
export type TabId = 'career' | 'assets' | 'people' | 'activities' | 'profile'
export type PageId = TabId | 'economy' | 'school' | 'education' | 'colleges' | 'work' | 'jobs' | 'ladders' | 'ladder' | 'parttime' | 'gigs' | 'recruiter' | 'military' | 'business' | 'special' | 'garage' | 'homes' | 'networth' | 'bank' | 'invest' | 'loans' | 'goals' | 'shopping' | 'dealers' | 'dealer' | 'listing' | 'agents' | 'agent' | 'homelisting' | 'sell' | 'home' | 'mind' | 'fun' | 'give' | 'car' | 'house' | 'person' | 'dating' | 'wedding' | 'children'
export interface Page { id: PageId; arg?: string }
export type Route = 'loading' | 'title' | 'setup' | 'play' | 'past' | 'art'
interface State { route: Route; stack: Page[]; life: Life | null; past: PastLife[]; viewing: PastLife | null; toast: string | null; fresh: number; storage: boolean; pops: Big[]; result: LogEntry | null }

let state: State = { route: 'loading', stack: [], life: null, past: [], viewing: null, toast: null, fresh: 0, storage: true, pops: [], result: null }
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
    past = renamed(await loadPast())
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

const SOCIAL = new Set<Action['t']>(['with', 'askOut', 'matchmaker', 'moveIn', 'propose', 'prenup', 'breakUp', 'divorce', 'clinic', 'adopt', 'hopes', 'fund'])
export function act(action: Action): boolean {
  if (!state.life) return false
  const before = state.life.log.length
  const r = step(state.life, action)
  if (r.error) {
    toast(r.error)
    return false
  }
  const life = r.state
  const pops = life.dead ? [] : life.log.slice(before).flatMap(e => (e.big ? [e.big] : []))
  const result = action.t === 'choose' && !life.dead ? life.log.slice(before).find(e => e.pick) ?? null : null
  set({ life, result, pops: [...state.pops, ...pops].slice(-3), fresh: action.t === 'age' ? before : state.fresh, ...(action.t === 'age' || life.dead ? { stack: [] } : {}) })
  // With people you want to hear what happened, not just see a bar move
  const said = SOCIAL.has(action.t) && !pops.length ? life.log.slice(before) : []
  if (said.length) toast(said.map(e => firstPerson(e.text)).join(' '))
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
  if (last) toast(headline(firstPerson(last.text))[0])
}
export const newSeed = () => crypto.getRandomValues(new Uint32Array(1))[0]
/** The homes agents have shown on this phone lately. It outlives any one life, so the next one starts with different houses. */
const SEEN = 'odometer-homes'
function homesSeen(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(SEEN) ?? '[]')
    return Array.isArray(list) ? list.filter(k => typeof k === 'string') : []
  } catch { return [] }
}
export function sawHomes(keys: string[]) {
  try { localStorage.setItem(SEEN, JSON.stringify([...homesSeen().filter(k => !keys.includes(k)), ...keys].slice(-400))) } catch { /* Private browsing. The next life may repeat a house. */ }
}
/** What happened in the last life or two, for the same reason. */
const TOLD = 'odometer-events'
function eventsSeen(): string[] {
  try {
    const list = JSON.parse(localStorage.getItem(TOLD) ?? '[]')
    return Array.isArray(list) ? list.filter(k => typeof k === 'string') : []
  } catch { return [] }
}
function sawEvents(life: Life | null) {
  if (!life) return
  const now = Object.keys(life.memory.seen)
  try { localStorage.setItem(TOLD, JSON.stringify([...eventsSeen().filter(k => !now.includes(k)), ...now].slice(-160))) } catch { /* Same as above. */ }
}
export function begin(setup: Setup, seed = newSeed()) {
  sawEvents(state.life)
  const life = newLife({ ...setup, homesSeen: homesSeen(), eventsSeen: eventsSeen() }, seed)
  set({ life, route: 'play', stack: [], fresh: 0, pops: [], result: null })
  queue(() => saveCurrent(life))
}
export const go = (route: Route) => set({ route })
/** Open a page on top of whatever is showing. */
export const open = (id: PageId, arg?: string) => set({ stack: [...state.stack, { id, arg }] })
/** Done reading what came of a choice. */
export const read = () => set({ result: null })
/** On to the next big moment, or back to the year. */
export const popped = () => set({ pops: state.pops.slice(1) })
export const back = () => set({ stack: state.stack.slice(0, -1) })
/** The X on every page: straight back to the main screen. */
export const close = () => set({ stack: [] })
export const viewPast = (viewing: PastLife | null) => set({ viewing, route: viewing ? 'past' : 'title' })
export function abandon() {
  sawEvents(state.life)
  set({ life: null, route: 'title', stack: [] })
  queue(() => clearCurrent())
}
export function importLife(text: string) {
  try {
    const life = unpack(text)
    set({ life, route: 'play', stack: [], fresh: life.log.length, pops: [], result: null })
    queue(() => saveCurrent(life))
    toast(`Loaded ${life.first} ${life.last}, ${life.age}.`)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'That file could not be read.')
  }
}
