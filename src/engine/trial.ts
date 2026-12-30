// What a decision would do to your year, before you make it. Runs the real action on a copy, so the number on the sheet is the number you get.
import type { Action, Life } from './types'
import { perform } from './actions'
import { afford, type Afford } from './systems/afford'
import { budget, type Budget } from './systems/budget'

/** The life right after this action, or null if it would not go through. */
export function tryOut(life: Life, action: Action): Life | null {
  const copy = structuredClone({ ...life, log: [], history: [], snapshots: [], pastCars: [], pastHomes: [] })
  return perform(copy, action) ? null : copy
}
export interface Preview { cash: number; budget: Budget; afford: Afford; life: Life }
export function preview(life: Life, action: Action): Preview | null {
  const b = tryOut(life, action)
  if (!b) return null
  const plan = budget(b)
  return { cash: b.money.cash, budget: plan, afford: afford(b, plan), life: b }
}
