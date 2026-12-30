// Holds the one life being played. Every action goes through `act`, which autosaves.
import { addSeen } from '../engine/seen'
import { useSyncExternalStore } from 'react'
import { newLife, step, type Action, type Big, type Life, type Setup } from '../engine'
import { refusal, resultOf, settingLine, type Result } from '../engine/result'
import { findListing } from '../engine/systems/dealers'
import { findHome } from '../engine/systems/homes'
import { addKept, clearCurrent, deletePast as dropPast, dropKept, keepCurrent, loadCurrent, loadKept, loadPast, saveCurrent, savePast, type Kept } from '../save/db'
import { TIPS, choiceTip, loadTips, pointsAt, saveTips, tipFor, type Tips } from './tips'
import { packAll, toPast, unpackAll, upgrade, whoIs, type PastLife } from '../save/format'
import { cardOf, sayAction, sayError, sayPage, type Crash } from './broken'
import { keepPlates } from './Plates'
import { ALL, type Filter, type SortKey } from './records'

/** The four lists behind the bottom row, plus Profile behind your name. */
export type TabId = 'career' | 'assets' | 'people' | 'activities' | 'profile'
export type PageId = TabId | 'partners' | 'fund' | 'deal' | 'plates' | 'economy' | 'school' | 'social' | 'team' | 'recruit' | 'pro' | 'aero' | 'aerojobs' | 'coach' | 'road' | 'education' | 'colleges' | 'work' | 'resume' | 'interns' | 'track' | 'jobs' | 'ladders' | 'ladder' | 'parttime' | 'gigs' | 'recruiter' | 'military' | 'business' | 'firm' | 'holding' | 'bizform' | 'crew' | 'staffplace' | 'staffer' | 'contacts' | 'contact' | 'books' | 'sellfirm' | 'special' | 'garage' | 'homes' | 'networth' | 'bank' | 'invest' | 'loans' | 'goals' | 'shopping' | 'dealers' | 'dealer' | 'listing' | 'agents' | 'agent' | 'homelisting' | 'sell' | 'home' | 'rent' | 'hood' | 'mind' | 'fun' | 'give' | 'car' | 'house' | 'person' | 'dating' | 'wedding' | 'children'
export interface Page { id: PageId; arg?: string }
/** The pages off the title screen. Leaving one goes back to where you were */
export type Side = 'about' | 'settings' | 'plates' | 'lives'
export type Route = 'loading' | 'title' | 'setup' | 'play' | 'past' | 'art' | Side
interface State { route: Route; behind: Route[]; stack: Page[]; life: Life | null; past: PastLife[]; viewing: PastLife | null; toast: string | null; storage: boolean; pop: Big | null; result: Result | null
  tips: Tips
  /** How the record book is sorted, so it is the way you left it when you come back from a life */
  lives: { by: SortKey; up: boolean; only: Filter }
  /** The line in the log a card is open for. It waits for a tap */
  news: number | null
  /** Lines worth stopping for that have not had their turn. Tapping ahead never skips one */
  due: number[]
  /** You followed a pop-up to a page. This many questions wait until you are done there */
  held: number
  /** The first log line you have not watched arrive yet */
  from: number
  /** The year is being told one line at a time */
  telling: boolean
  /** Counts up whenever the log should move to its newest line */
  beat: number
  /** Something broke, and the card about it is showing */
  crash: Crash | null
  /** Lives that would not open, kept as they were found, and finished ones that are damaged */
  kept: Kept[]; badPast: unknown[]
}

let state: State = { route: 'loading', crash: null, kept: [], badPast: [], behind: [], stack: [], life: null, past: [], viewing: null, toast: null, storage: true, tips: { on: false, seen: [], last: null }, lives: { by: 'score', up: false, only: ALL }, pop: null, result: null, news: null, due: [], held: 0, from: 0, telling: false, beat: 0 }
const listeners = new Set<() => void>()
const set = (patch: Partial<State>) => {
  state = { ...state, ...patch }
  listeners.forEach(f => f())
}
/** What is showing right now, without watching it. */
export const peek = () => state
export const useGame = () => useSyncExternalStore(f => (listeners.add(f), () => listeners.delete(f)), () => state, () => state)

// Saves run one after another so a slow one never lands on top of a newer one
let saving: Promise<unknown> = Promise.resolve()
const queue = (work: () => Promise<unknown>) => {
  saving = saving.then(work).then(() => { if (!state.storage) set({ storage: true }) }, () => { if (state.storage) set({ storage: false }) })
  return saving
}

/** Resolves once the last tap is on the phone */
export const saved = () => saving
/** A refresh for a new version comes back to the life you were in, not to the title */
const BACK = 'odometer-back'
export function leaveAt() { try { if (state.route === 'play' && state.life && !state.life.dead) sessionStorage.setItem(BACK, '1') } catch { /* Private browsing. It opens on the title. */ } }
function cameBack() { try { const yes = sessionStorage.getItem(BACK) === '1'; sessionStorage.removeItem(BACK); return yes } catch { return false } }

export async function boot() {
  let life: Life | null = null
  let past: PastLife[] = []
  let badPast: unknown[] = []
  let kept: Kept[] = []
  let problem: string | null = null
  // One at a time, so a life that will not open never hides the ones that do
  const attempt = async (work: () => Promise<void>) => { try { await work() } catch (e) { problem ??= e instanceof Error ? e.message : 'Your saves could not be opened.' } }
  await attempt(async () => { life = await loadCurrent() })
  await attempt(async () => { ({ past, bad: badPast } = await loadPast()) })
  await attempt(async () => { kept = await loadKept() })
  const mine = life as Life | null
  const tips = loadTips(!mine && !past.length && !kept.length && !problem)
  saveTips(tips)
  // The art page has no button. It opens from the address, for checking drawings
  set({ route: location.hash === '#art' ? 'art' : cameBack() && mine ? 'play' : 'title', life, past, badPast, kept, tips, storage: !problem, from: mine?.log.length ?? 0 })
  if (problem) toast(problem)
  navigator.storage?.persist?.().catch(() => {})
}

// ---- Lives that would not open ----
const lookKept = () => loadKept().then(kept => set({ kept }))
/** The main screen broke while this life was open, so it is kept if another one takes its place */
const SHAKY = 'odometer-shaky'
const shaky = () => { try { return localStorage.getItem(SHAKY) } catch { return null } }
const setShaky = (id: string | null) => { try { if (id) localStorage.setItem(SHAKY, id); else localStorage.removeItem(SHAKY) } catch { /* Private browsing. Nothing is being kept anyway. */ } }
/** Puts a life in the one slot. A life that has been breaking the game is copied to the side first. */
function settleIn(life: Life) {
  const old = state.life
  const keep = old && !old.dead && shaky() === old.id
  setShaky(null)
  queue(() => (keep ? keepCurrent('It kept breaking the main screen.', life).then(lookKept) : saveCurrent(life)))
}
/** It opens again, usually after an update. A life in progress trades places with it, so neither one is lost. */
export function reopen(k: Kept) {
  let life: Life
  try { life = upgrade(structuredClone(k.raw)) } catch (e) { return toast(e instanceof Error ? e.message : 'It still does not open.') }
  const busy = !!state.life && !state.life.dead
  set({ life, route: 'play', behind: [], stack: [], pop: null, result: null, news: null, due: [], held: 0, from: life.log.length, telling: false, beat: state.beat + 1 })
  setShaky(null)
  queue(() => (busy ? keepCurrent(SWAPPED, life) : saveCurrent(life)).then(() => dropKept(k.key)).then(lookKept))
}
const SWAPPED = 'You opened another life in its place.'
export function forget(k: Kept) {
  queue(() => dropKept(k.key).then(lookKept))
  toast(`${whoIs(k.raw)} is deleted.`)
}

let toastTimer = 0
export function toast(text: string) {
  set({ toast: text })
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => set({ toast: null }), 3600)
}

// ---- Tips ----
const keepTips = (tips: Tips) => { saveTips(tips); set({ tips }) }
/** Read. The next one waits until next year. */
export const gotTip = (id: string) => keepTips({ ...state.tips, seen: [...new Set([...state.tips.seen, id])], last: id === 'choice' ? state.tips.last : state.life?.age ?? null })
/** Turning them on after the last one starts them over, or the switch would do nothing. */
export const switchTips = (on: boolean) => keepTips({ on, seen: on && !tipsLeft() ? [] : state.tips.seen, last: null })
export const tipsAgain = () => { keepTips({ on: true, seen: [], last: null }); toast('Tips are back. They show up as you play.') }
const tipsLeft = () => TIPS.some(t => !state.tips.seen.includes(t.id))
/** The tip on the main screen right now. Nothing shows while the year is being told or something else is open. */
export function tipNow() {
  const { life, tips, telling, result, pop, news } = state
  return !life || telling || result || pop || news !== null || life.pending.length || state.due.length ? null : tipFor(life, tips)
}

/** The next tap clears the message, so it never sits on top of a button you want. */
export const hush = () => set({ toast: null })

// ---- When something breaks ----
/** The action being worked out right now. If the engine breaks in the middle of one, this is it */
let trying: Action | null = null
/** Back to my life was tapped, and nothing has worked since */
let tried = false
export function broke(e: unknown) {
  if (state.crash) return
  const { route, stack, life, result, news, pop } = state
  const card = route !== 'play' ? null : result ? 'result card' : news !== null ? 'news card' : pop ? 'pop-up' : stack.length ? null : cardOf(life)
  const crash = { page: sayPage(route, stack, card), action: sayAction(trying ?? life?.history?.at(-1)), error: sayError(e), again: tried && (route === 'title' || route === 'play' && !stack.length) }
  trying = null
  if (route === 'play' && life && !stack.length) setShaky(life.id)
  set({ crash })
}
/** A tap or a timer that breaks leaves the page up and does nothing, which is just as stuck. Only our own code counts, not a browser extension. */
export const watchBreaks = () => addEventListener('error', e => { if (e.error && e.filename.startsWith(location.origin)) broke(e.error) })
const calm = () => ({ crash: null, behind: [], stack: [], viewing: null, toast: null, result: null, pop: null, news: null, due: [], held: 0, telling: false, from: state.life?.log?.length ?? 0 })
export const toMain = () => { tried = true; set({ ...calm(), route: 'play' }) }
export const toTitle = () => set({ ...calm(), route: 'title' })
/** Everything on this device in one file: the life in progress and every finished one. */
export const allSaves = () => packAll(state.life, state.past, [...state.kept.map(k => k.raw), ...state.badPast])

const settled = () => !state.result && !state.life?.pending.length && !state.telling
/** Everything the player does goes through here. A decision answers with a pop-up, a setting with one line at the bottom. */
export function act(action: Action): boolean {
  trying = action
  const ok = take(action)
  trying = null
  return ok
}
function take(action: Action): boolean {
  const was = state.life
  if (!was) return false
  // A tip you walked past was still read. A choice you made is one you know how to make
  const tip = action.t === 'choose' ? choiceTip(state.tips) : action.t === 'age' ? tipNow() : null
  if (state.telling) told()
  // Whatever you left waiting comes first
  if (action.t === 'age' && state.stack.length && (state.due.length || state.held)) { close(); return false }
  // The tap that hurried the year along does not start the next one
  if (action.t === 'age' && (state.pop || state.news !== null)) return false
  const r = step(was, action)
  if (r.error) {
    if (action.t === 'age') toast(r.error)
    else set({ result: refusal(was, action, r.error) })
    return false
  }
  if (tip) gotTip(tip.id)
  const life = r.state
  const from = settled() ? was.log.length : Math.min(state.from, was.log.length)
  const aged = action.t === 'age' && !life.dead
  const result = resultOf(was, life, action)
  // What the last pop-up left waiting stays in line, behind whatever this just set off
  const due = aged ? worthStopping(life, was.log.length) : life.dead ? [] : state.due
  const held = aged || life.dead ? 0 : Math.max(0, Math.min(state.held, life.pending.length - (action.t === 'choose' ? 0 : Math.max(0, life.pending.length - was.pending.length))))
  set({ life, result, from, pop: null, news: null, due, held, telling: aged, ...(aged || life.dead ? { stack: [] } : {}), ...(aged ? { beat: state.beat + 1 } : {}) })
  tried = false
  const line = result ? null : settingLine(life, action)
  if (line) toast(line)
  queue(() => saveCurrent(life))
  if (life.dead) {
    const done: PastLife = { ...toPast(life), at: Date.now() }
    set({ past: [...state.past.filter(p => p.id !== done.id), done] })
    queue(() => savePast(done))
  }
  return true
}
/** Done: every menu closes and the log moves to what just happened. */
export function finish() { set({ result: null, stack: [], beat: state.beat + 1 }); resume() }
/** Keep looking: the pop-up goes, the page stays. If that car or house is gone, you are back with the rest of them. */
export function stay() {
  const top = state.stack.at(-1)
  set({ result: null, ...(there(top) ? {} : { stack: state.stack.slice(0, -1) }) })
  resume()
}
const there = (page?: Page) => page?.id === 'listing' ? !!findListing(state.life!, page.arg ?? '') : page?.id === 'homelisting' ? !!findHome(state.life!, page.arg ?? '') : true
/** The pop-up's other way out, like My School after you pick a path. It wins: everything else in line waits until you leave the page. */
export function onward(id: PageId, arg?: string) {
  set({ result: null, news: null, pop: null, telling: false, held: state.life?.pending.length ?? 0, stack: [...state.stack.filter(p => p.id !== id), { id, arg }] })
}
/** Back on the main screen, so the line starts moving again. */
function resume() {
  if (state.stack.length || state.result) return
  if (state.held) set({ held: 0 })
  if (!state.telling && !state.pop && state.news === null) nextUp()
}
/** The whole year is on the page. A tap gets here early. */
export function told() {
  set({ telling: false })
  if (!state.pop && state.news === null) nextUp()
}
const worthStopping = (life: Life, from: number) => life.log.map((e, i) => ({ e, i })).filter(x => x.i >= from && x.e.big).sort((a, b) => (a.e.rank ?? 9) - (b.e.rank ?? 9)).map(x => x.i)
/** A line worth stopping for just landed. */
export function show(at: number) {
  const big = state.life!.log[at].big!
  set({ due: state.due.filter(i => i !== at), ...(big.kind === 'news' ? { news: at } : { pop: big }) })
}
const nextUp = () => { if (state.due.length) show(state.due[0]) }
/** That one is read. The year goes on, or the next one comes up. */
export function popped() {
  set({ pop: null, news: null })
  if (!state.telling) nextUp()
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
  try { localStorage.setItem(TOLD, JSON.stringify(addSeen(eventsSeen(), now))) } catch { /* Same as above. */ }
}
export function begin(setup: Setup, seed = newSeed()) {
  sawEvents(state.life)
  const life = newLife({ ...setup, homesSeen: homesSeen(), eventsSeen: eventsSeen() }, seed)
  settleIn(life)
  set({ life, route: 'play', stack: [], pop: null, result: null, news: null, due: [], held: 0, from: 0, telling: true, beat: state.beat + 1 })
}
export const go = (route: Route) => set({ route, behind: [] })
/** The menu on the main screen. The last tap is on the phone before the life leaves the page. */
export async function saveAnd(then: () => void) {
  if (state.life) queue(() => saveCurrent(state.life!))
  await saved()
  then()
}
export const visit = (route: Side) => set({ route, behind: [...state.behind, state.route] })
export const leave = () => set({ route: state.behind.at(-1) ?? 'title', behind: state.behind.slice(0, -1) })
/** Open a page on top of whatever is showing. */
export function open(id: PageId, arg?: string) {
  tried = false
  const tip = tipNow()
  if (tip && pointsAt(tip.id) === id) gotTip(tip.id)
  set({ stack: [...state.stack, { id, arg }] })
}
export function back() { set({ stack: state.stack.slice(0, -1) }); resume() }
/** The X on every page: straight back to the main screen. */
export function close() { set({ stack: [] }); resume() }
// ---- The record book ----
export const sortLives = (lives: Partial<State['lives']>) => set({ lives: { ...state.lives, ...lives } })
export function starPast(id: string) {
  const past = state.past.map(p => (p.id === id ? { ...p, fav: !p.fav } : p))
  set({ past })
  queue(() => savePast(past.find(p => p.id === id)!))
}
export function deletePast(id: string) {
  const gone = state.past.find(p => p.id === id)
  if (!gone) return
  keepPlates(gone)
  set({ past: state.past.filter(p => p.id !== id) })
  queue(() => dropPast(id))
  toast(`${gone.name} is deleted.`)
}
export const viewPast = (viewing: PastLife | null) => set({ viewing, route: viewing ? 'past' : 'lives' })
export function abandon() {
  sawEvents(state.life)
  set({ life: null, route: 'title', stack: [] })
  queue(() => clearCurrent())
}
export function importLife(text: string) {
  try {
    const file = unpackAll(text)
    const life = file.life
    const more = file.past.filter(p => !state.past.some(x => x.id === p.id))
    if (more.length) {
      set({ past: [...state.past, ...more] })
      for (const p of more) queue(() => savePast(p))
    }
    const extra = more.length === 1 ? '1 past life' : `${more.length} past lives`
    if (file.damaged.length) queue(() => Promise.all(file.damaged.map(raw => addKept(raw, 'It came with a file you imported.'))).then(lookKept))
    if (!life && file.damaged.length) return toast(`Added ${more.length ? `${extra} and ` : ''}${file.damaged.length === 1 ? 'a life' : `${file.damaged.length} lives`} that may not open.`)
    if (!life) return toast(more.length ? `Added ${extra}.` : 'Those lives are already here.')
    settleIn(life)
    set({ life, route: 'play', stack: [], pop: null, result: null, news: null, due: [], held: 0, from: life.log.length, telling: false, beat: state.beat + 1 })
    toast(`Loaded ${life.first} ${life.last}, ${life.age}${more.length ? `, and ${extra}` : ''}.`)
  } catch (e) {
    toast(e instanceof Error ? e.message : 'That file could not be read.')
  }
}
