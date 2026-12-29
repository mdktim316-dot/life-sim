import type { Life } from './types'

export const generation = (life: Life) => life.setup.from?.gen ?? 1
/** Money that was left to you, not made by you. */
export const leftTo = (life: Life) => life.setup.from?.share ?? 0
