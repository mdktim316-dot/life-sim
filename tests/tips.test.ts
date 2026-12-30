import { describe, expect, it } from 'vitest'
import { newLife, randomSetup, step, type Life } from '../src/engine'
import { TIPS, choiceTip, pointsAt, tipFor, type Tips } from '../src/ui/tips'

const on: Tips = { on: true, seen: [], last: null }
const at = (age: number, more: (l: Life) => void = () => {}) => { const l = newLife(randomSetup(5), 5); l.age = age; more(l); return l }
/** Plays a childhood the way somebody new does: read the tip, put it away, go on. */
function childhood(got: boolean) {
  let life = newLife(randomSetup(11), 11)
  let tips = on
  const seen: { id: string; age: number }[] = []
  for (let i = 0; i < 400 && !life.dead && life.age < 30; i++) {
    if (life.pending.length) {
      const c = choiceTip(tips)
      if (c) { seen.push({ id: c.id, age: life.age }); tips = { ...tips, seen: [...tips.seen, c.id] } }
      life = step(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id }).state
      continue
    }
    const t = tipFor(life, tips)
    if (t) { seen.push({ id: t.id, age: life.age }); if (got) tips = { ...tips, seen: [...tips.seen, t.id], last: life.age } }
    life = step(life, { t: 'age' }).state
    if (t && !got) tips = { ...tips, seen: [...tips.seen, t.id], last: life.age - 1 }
  }
  return seen
}

describe('tips', () => {
  it('can all be read in under a minute', () => {
    const words = TIPS.flatMap(t => t.text.split(/\s+/)).length
    // A slow reader gets through about 200 words a minute
    expect(words).toBeLessThan(190)
    for (const t of TIPS) expect(t.text.split(/[.!?](?:\s|$)/).filter(Boolean).length, t.id).toBeLessThanOrEqual(3)
  })
  it('come one at a time, one a year, each of them once', () => {
    for (const got of [true, false]) {
      const seen = childhood(got)
      expect(new Set(seen.map(s => s.id)).size).toBe(seen.length)
      const main = seen.filter(s => s.id !== 'choice')
      expect(new Set(main.map(s => s.age)).size).toBe(main.length)
      expect(main.slice(0, 4).map(s => s.id)).toEqual(['age', 'log', 'stats', 'people'])
      expect(seen.map(s => s.id).sort()).toEqual(TIPS.map(t => t.id).filter(id => id !== 'business').sort())
    }
  })
  it('wait until the thing they are about matters', () => {
    const left = (ids: string[]): Tips => ({ on: true, seen: TIPS.map(t => t.id).filter(id => !ids.includes(id)), last: null })
    expect(tipFor(at(4), left(['school', 'career', 'assets']))).toBeNull()
    expect(tipFor(at(20, l => { l.edu.k12 = null; l.edu.current = null }), left(['school']))).toBeNull()
    expect(tipFor(at(20, l => { l.edu.k12 = null; l.edu.current = null }), left(['career']))?.id).toBe('career')
    expect(pointsAt('school')).toBe('career')
  })
  it('stay off once they are switched off', () => {
    for (let age = 0; age < 40; age++) expect(tipFor(at(age), { ...on, on: false })).toBeNull()
    expect(choiceTip({ ...on, on: false })).toBeNull()
  })
})
