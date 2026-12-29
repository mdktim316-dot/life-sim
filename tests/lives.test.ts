import { describe, expect, it } from 'vitest'
import { PATHS, playLife } from '../sim/bots'
import { pack, unpack } from '../src/save/format'
import type { Life, Wealth } from '../src/engine'

/** Anything that is not a real, finite number anywhere in the life. */
const broken = (x: unknown, path = 'life'): string[] =>
  typeof x === 'number' ? (Number.isFinite(x) ? [] : [path]) : x === undefined ? [path] : x && typeof x === 'object' ? Object.entries(x).flatMap(([k, v]) => broken(v, `${path}.${k}`)) : []

describe('whole lives from birth', () => {
  for (const wealth of ['poor', 'middle', 'rich'] as Wealth[]) it.each(PATHS)(`${wealth} family, %s`, path => {
    for (let i = 1; i <= 4; i++) {
      let saved = 0
      let first: Life | null = null
      const life = playLife(path, i % 2 ? 'saver' : 'spender', i * 6007, {
        wealth,
        onYear: l => {
          if (!first) first = structuredClone(l)
          // Close the app and open it again every few years
          if (l.age % 9 === 0 && !l.dead) { expect(unpack(pack(l))).toEqual(l); saved++ }
        },
      })
      expect(first!.age).toBeLessThanOrEqual(1)
      expect(saved).toBeGreaterThan(0)
      expect(life.dead).not.toBeNull()
      expect(broken(life)).toEqual([])
      expect(life.dead!.score).toBeGreaterThan(0)
      expect(life.dead!.obituary.length).toBeGreaterThan(1)
      expect(life.log[0].text).toContain('You were born')
    }
  })
})
