// Knows when a newer game has been published and gets it without losing anything.
// The offline copy updates itself in the background. This only says when it is done, and waits for a tap.
import { useSyncExternalStore } from 'react'
import { leaveAt, saved } from './store'

declare const __VERSION__: string
declare const __BUILT__: string
export const VERSION = __VERSION__
export const BUILT = __BUILT__
/** "December 30, 2026", wherever the player is */
export const builtOn = () => new Date(BUILT).toLocaleDateString('en-US', { month: 'long', day: 'numeric', year: 'numeric' })

const BASE = import.meta.env.BASE_URL
/** Coming back twice in a minute only asks once */
const REST = 60_000
let ready = false
let asked = -REST
const listeners = new Set<() => void>()
const mark = () => { if (!ready) { ready = true; listeners.forEach(f => f()) } }
export const useUpdate = () => useSyncExternalStore(f => (listeners.add(f), () => listeners.delete(f)), () => ready)

/** The game file a page points at. Its name changes whenever the game does. */
const gameIn = (html: string) => /assets\/index-[\w-]+\.js/.exec(html)?.[0]
async function check() {
  if (ready || document.visibilityState !== 'visible' || performance.now() - asked < REST) return
  asked = performance.now()
  try {
    const live = await (await fetch(`${BASE}version.json?${Date.now()}`, { cache: 'no-store' })).json() as { version?: string }
    if (!live.version || live.version === VERSION) return
    const worker = navigator.serviceWorker?.controller ? await navigator.serviceWorker.getRegistration() : undefined
    if (!worker) return mark()
    // Downloads the new copy. It takes over by itself, and controllerchange below hears about it
    await worker.update()
    if (worker.installing || worker.waiting) return
    // Nothing left to download: either this page is older than the copy on the phone, or the new one has not reached this server yet
    const kept = gameIn(await (await fetch(`${BASE}index.html`)).text())
    const mine = gameIn(document.documentElement.innerHTML)
    if (kept && mine && kept !== mine) mark()
  } catch { /* Offline. It asks again next time. */ }
}
export function watchUpdates() {
  const worker = navigator.serviceWorker
  // The first copy a phone ever gets is not an update
  let had = !!worker?.controller
  worker?.addEventListener('controllerchange', () => { if (had) mark(); had = true })
  document.addEventListener('visibilitychange', check)
  for (const e of ['pageshow', 'focus', 'online']) addEventListener(e, check)
  check()
}
/** Every tap is already saved. This waits for the last one to land, then opens the new game where you were. */
export async function refresh() {
  await saved()
  leaveAt()
  location.reload()
}
