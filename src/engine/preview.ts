// What a decision would do, by doing it to a copy. The same code runs the real thing, so the two can't disagree.
import { perform } from './actions'
import { pickFirm } from './firms'
import { yearNow, type NormalYear } from './partners'
import type { Action, Life } from './types'

export function tryIt(whole: Life, action: Action): Life | null {
  const { log: _, ...rest } = whole
  const life = { ...structuredClone(rest), log: [] } as unknown as Life
  try { return perform(life, structuredClone(action)) ? null : life } catch { return null }
}
/** A normal year now and after, for the business it is about. after is null when it can't be done yet. */
export function nowAfter(whole: Life, id: string, action: Action): { now: NormalYear | null; after: NormalYear | null; life: Life | null } {
  const life = pickFirm(whole, id)
  const then = tryIt(whole, action)
  const next = then && pickFirm(then, id)
  return { now: life && yearNow(life), after: next ? yearNow(next) : null, life: then }
}
