// What a crash report says: where it happened, the last thing done and the error. Plain words, worked out from whatever is left standing.
import type { Action, Life } from '../engine'

export interface Crash {
  page: string; action: string; error: string
  /** The main screen was already tried after the last crash, so going back there is no help */
  again: boolean
}
/** "choose (option see)" from an action, so it can be played again */
export function sayAction(a: Action | null | undefined): string {
  if (!a) return 'None yet'
  const { t, ...rest } = a
  const more = Object.entries(rest).map(([k, v]) => `${k} ${typeof v === 'object' ? JSON.stringify(v) : v}`).join(', ')
  return more ? `${t} (${more})` : t
}
/** The message and the first few places in the code, without the address of the site. */
export function sayError(e: unknown): string {
  const what = e instanceof Error ? `${e.name}: ${e.message}` : String(e)
  const at = e instanceof Error ? [...(e.stack ?? '').matchAll(/([\w.-]+\.[jt]sx?)(?:\?[^:\s]*)?:(\d+):(\d+)/g)].map(m => m[0]).slice(0, 4) : []
  return `${what.slice(0, 300)}${at.length ? `\nAt: ${[...new Set(at)].join(', ')}` : ''}`
}
/** "play > work > ladder astronaut", and the card that was open on top. */
export function sayPage(route: string, stack: { id: string; arg?: string }[], card: string | null): string {
  return [route === 'play' ? 'main screen' : route, ...(route === 'play' ? stack.map(p => (p.arg ? `${p.id} ${p.arg}` : p.id)) : []), ...(card ? [card] : [])].join(' > ')
}
/** The decision waiting on top of the main screen, if there is one */
export const cardOf = (life: Life | null): string | null => {
  const c = life?.pending?.[0]
  return c ? `card ${c.eventId ?? c.kind}` : null
}
