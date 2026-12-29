// What a decision would do to your year, before you make it. Runs the real action on a copy, so the number on the sheet is the number you get.
import type { Action, Life } from './types'
import { perform } from './actions'
import { budget, type Budget } from './systems/budget'

/** The life right after this action, or null if it would not go through. */
export function tryOut(life: Life, action: Action): Life | null {
  const copy = structuredClone({ ...life, log: [], history: [], snapshots: [], pastCars: [], pastHomes: [] })
  return perform(copy, action) ? null : copy
}
export interface Preview { cash: number; budget: Budget }
export function preview(life: Life, action: Action): Preview | null {
  const b = tryOut(life, action)
  return b && { cash: b.money.cash, budget: budget(b) }
}
