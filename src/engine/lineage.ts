import type { Life } from './types'

export const generation = (life: Life) => life.setup.from?.gen ?? 1
/** Money that was left to you, not made by you. */
export const leftTo = (life: Life) => (life.setup.from ? life.setup.from.share + (life.setup.from.firm && life.setup.from.firm.how !== 'offer' ? Math.max(0, life.setup.from.firm.value - life.setup.from.firm.loan) : 0) : 0)
