// The engine's front door. No React, no browser, no clock: the same seed and the same actions
// always give the same life.
import type { Action, Life, StepResult } from './types'
import { perform } from './actions'
import { newLife } from './create'

/** (state, action) => new state + events. The input is never changed. */
export function step(state: Life, action: Action): StepResult {
  const life = structuredClone(state)
  const from = life.log.length
  const error = perform(life, action)
  if (error) return { state, events: [], error }
  life.history.push(action)
  return { state: life, events: life.log.slice(from) }
}

/** Age up once, answering any decisions that were waiting. */
export function advance(state: Life, choices: string[], seed = state.seed): StepResult {
  let life = seed === state.seed ? state : { ...state, seed }
  const events = []
  for (const option of choices) {
    const r = step(life, { t: 'choose', option })
    if (r.error) return { state, events: [], error: r.error }
    life = r.state
    events.push(...r.events)
  }
  const r = step(life, { t: 'age' })
  return r.error ? { state, events: [], error: r.error } : { state: r.state, events: [...events, ...r.events] }
}

/** Rebuild a life from its seed and action history. */
export function replay(life: Life): Life {
  const fresh = newLife(life.setup, life.seed, life.difficulty)
  for (const action of life.history) {
    const error = perform(fresh, action)
    if (error) throw new Error(`Replay stopped at ${action.t}: ${error}`)
    fresh.history.push(action)
  }
  return fresh
}
export * from './types'
export { newLife, randomSetup, rollField, setupFields, SAVE_VERSION, type SetupField } from './create'
export { perform } from './actions'
export { heirsFor, heirSetup } from './heir'
