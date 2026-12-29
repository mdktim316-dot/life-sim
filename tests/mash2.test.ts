import { describe, expect, it } from 'vitest'
import { mash } from './mash'

// The same check in two files, so they run at the same time
describe('whole lives', () => {
  it('survive random button mashing with every number still sane, part 2', () => {
    for (let seed = 61; seed <= 120; seed++) {
      const life = mash(seed)
      expect(life.dead, `seed ${seed}`).not.toBeNull()
      expect(life.dead!.score).toBeGreaterThanOrEqual(0)
      expect(life.dead!.score).toBeLessThanOrEqual(1000)
      expect(life.dead!.obituary.join(' ')).not.toMatch(/undefined|NaN|\{/)
    }
  })
})
