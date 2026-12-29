import { describe, expect, it } from 'vitest'
import { newLife, perform, type Life, type Wealth } from '../src/engine'
import { EVENTS, eventById } from '../src/engine/data'
import { applyFx, resolveEvent } from '../src/engine/systems/events'
import { Rng } from '../src/engine/rng'
import { checkAll } from '../scripts/load'
import { babySetup } from './helpers'

/** A childhood answered with the first open option, and the events it was made of. */
function childhood(wealth: Wealth, seed: number): { life: Life; seen: string[] } {
  const life = newLife(babySetup({ wealth }), seed)
  while (life.age < 17 && !life.dead) {
    while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id })
    perform(life, { t: 'age' })
  }
  return { life, seen: Object.keys(life.memory.seen) }
}
const shared = (a: string[], b: string[]) => a.filter(x => b.includes(x)).length / Math.min(a.length, b.length)

describe('events', () => {
  it('all change something that matters or lead somewhere', () => {
    expect(checkAll().errors).toEqual([])
  })
  it('never show a kid something written for a grown-up, or the other way round', () => {
    for (let seed = 1; seed <= 12; seed++) for (const id of childhood('middle', seed).seen) {
      const age = eventById(id).when.age
      if (!eventById(id).scheduled) expect(age && age[0] < 18, id).toBe(true)
    }
  })
  it('make two childhoods feel different, and a poor one different from a rich one', () => {
    let same = 0
    let across = 0
    for (let seed = 1; seed <= 12; seed++) {
      same += shared(childhood('middle', seed).seen, childhood('middle', seed + 50).seen) / 12
      across += shared(childhood('poor', seed).seen, childhood('rich', seed).seen) / 12
    }
    expect(same).toBeLessThan(0.55)
    expect(across).toBeLessThan(0.45)
  })
  it('give every kind of family stories of its own', () => {
    for (const w of ['poor', 'working', 'middle', 'upper', 'rich']) expect(EVENTS.filter(e => e.when.age && e.when.age[0] < 18 && e.when.wealth?.includes(w)).length, w).toBeGreaterThan(7)
  })
  it('say what they changed right under the story', () => {
    const life = newLife(babySetup(), 9)
    life.age = 12
    life.turn = 12
    life.money.cash = 100
    resolveEvent(life, 'mower', '0', { lawns: '300' })
    const entry = life.log.find(e => e.title === 'A borrowed mower')!
    expect(entry.fx).toContain('+$300')
    expect(entry.fx!.some(f => f.startsWith('Discipline +'))).toBe(true)
  })
  it('can change what your family has, and never past the ends', () => {
    const life = newLife(babySetup({ wealth: 'working' }), 9)
    applyFx(life, { family: -1 }, new Rng(1), {})
    expect(life.wealth).toBe('poor')
    applyFx(life, { family: -1 }, new Rng(1), {})
    expect(life.wealth).toBe('poor')
    expect(life.setup.wealth).toBe('working')
    applyFx(life, { baby: true }, new Rng(1), {})
    expect(life.people.at(-1)).toMatchObject({ role: 'sibling', age: 0 })
  })
})
