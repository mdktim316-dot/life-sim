import { describe, expect, it } from 'vitest'
import { playLife } from '../sim/bots'

// The same check in two files, so they run at the same time
describe('whole lives', () => {
  it('rarely end before 40, part 1', () => {
    let young = 0
    for (let seed = 1; seed <= 125; seed++) if (playLife('teaching', 'saver', seed, { until: 40 }).age < 40) young++
    expect(young).toBeLessThan(6)
  })
})
