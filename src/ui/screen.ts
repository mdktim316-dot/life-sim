// What the game is being played on, and how much of the page can really be seen.
// Phone browsers lay their toolbars and keyboard over the page without telling CSS, so a button at the bottom can end up under one.
import { useSyncExternalStore } from 'react'

export interface Reading {
  width: number
  /** The page, as the browser reports it */
  height: number
  /** The part of it that is on screen right now, and how far down it starts */
  seen?: number; top?: number; zoom?: number
  /** The page with every toolbar showing (100svh). Zero in a browser that does not know */
  small?: number
  touch: boolean; mouse: boolean
  /** A text box has the keyboard open */
  typing: boolean
  /** Opened from the home screen, with no toolbars at all */
  installed: boolean
}
export interface Layout { height: number; top: number; wide: boolean; side: boolean; mouse: boolean }

/** Room for the log and a menu next to each other */
const WIDE = { width: 900, height: 520 }
const SIDE = 480
export function layoutOf(r: Reading, before?: Layout): Layout {
  const zoomed = (r.zoom ?? 1) > 1.02
  // Pinched in, the visible part says nothing about the toolbars
  let height = zoomed && before ? before.height : Math.min(r.height, r.seen || r.height)
  // The page never scrolls, so the toolbars never leave. Trusting the smaller number can leave a thin strip, never a hidden button
  if (!zoomed && r.touch && !r.installed && r.small && r.small > 200) height = Math.min(height, r.small)
  const full = r.typing ? r.height : height
  return {
    height: Math.round(height),
    top: r.typing && !zoomed ? Math.max(0, Math.round(r.top ?? 0)) : 0,
    wide: r.width >= WIDE.width && full >= WIDE.height,
    side: full < SIDE && r.width > full * 1.3,
    mouse: r.mouse,
  }
}

let now: Layout = { height: 0, top: 0, wide: false, side: false, mouse: false }
const listeners = new Set<() => void>()
const typeable = (e: Element | null) => e instanceof HTMLTextAreaElement || (e instanceof HTMLInputElement && !['range', 'checkbox', 'radio', 'file', 'button'].includes(e.type))
const is = (query: string) => matchMedia(query).matches

/** Watches the screen for as long as the game is open and keeps the page the size of what you can see. */
export function watchScreen() {
  const root = document.documentElement
  const probe = document.createElement('div')
  probe.setAttribute('aria-hidden', 'true')
  probe.style.cssText = 'position:fixed;top:0;left:0;width:0;height:100svh;visibility:hidden;pointer-events:none'
  document.body.append(probe)
  const read = () => {
    const v = window.visualViewport
    const next = layoutOf({
      width: innerWidth, height: innerHeight, seen: v?.height, top: v?.offsetTop, zoom: v?.scale, small: probe.offsetHeight,
      touch: is('(pointer: coarse)'), mouse: is('(hover: hover) and (pointer: fine)'), typing: typeable(document.activeElement),
      installed: is('(display-mode: standalone)') || is('(display-mode: fullscreen)') || (navigator as { standalone?: boolean }).standalone === true,
    }, now.height ? now : undefined)
    root.style.setProperty('--seen', `${next.height}px`)
    root.style.setProperty('--seen-top', `${next.top}px`)
    for (const k of ['wide', 'side', 'mouse'] as const) root.classList.toggle(k, next[k])
    // Some phones leave the page pushed up after the keyboard closes
    if (!next.top && (scrollX || scrollY)) scrollTo(0, 0)
    if ((Object.keys(next) as (keyof Layout)[]).some(k => next[k] !== now[k])) { now = next; listeners.forEach(f => f()) }
  }
  // The keyboard and a turn of the phone both take a moment to settle
  const soon = () => { read(); setTimeout(read, 120); setTimeout(read, 450) }
  window.visualViewport?.addEventListener('resize', read)
  window.visualViewport?.addEventListener('scroll', read)
  for (const e of ['resize', 'orientationchange', 'pageshow']) addEventListener(e, soon)
  for (const e of ['focusin', 'focusout', 'visibilitychange']) document.addEventListener(e, soon)
  read()
}
export const useScreen = () => useSyncExternalStore(f => (listeners.add(f), () => listeners.delete(f)), () => now, () => now)
