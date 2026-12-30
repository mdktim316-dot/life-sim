import { describe, expect, it } from 'vitest'
import { EVENTS } from '../src/engine/data'
import { newLife, perform, randomSetup, replay, rollField, setupFields, step, type Life } from '../src/engine'
import { playLife } from '../sim/bots'
import { mash } from './mash'
import { checkAll } from '../scripts/load'
import { walkSources } from '../scripts/schema'
import { babySetup, grad } from './helpers'

describe('whole lives', () => {
  it('survive the same with enough money to buy every house and car on the block', () => {
    let homes = 0
    for (let seed = 1; seed <= 40; seed++) {
      const life = mash(seed, 6000000)
      expect(life.dead, `seed ${seed}`).not.toBeNull()
      homes += life.homes.length + life.pastHomes.length
    }
    // How many a random player ends up with moves around, so this only checks that buying works
    expect(homes).toBeGreaterThan(12)
  })
  it('replay to exactly the same life from the seed and the choices', () => {
    for (const seed of [3, 4, 11, 12]) {
      const life = mash(seed)
      const again = replay(life)
      expect(JSON.stringify(again)).toBe(JSON.stringify(life))
    }
  })
  it('survive being saved and loaded between every year', () => {
    let life = newLife(babySetup(), 77)
    for (let i = 0; i < 45 && !life.dead; i++) {
      while (life.pending.length) life = step(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id }).state
      const loaded = JSON.parse(JSON.stringify(life)) as Life
      expect(step(loaded, { t: 'age' }).state).toEqual(step(life, { t: 'age' }).state)
      life = step(life, { t: 'age' }).state
    }
  })
  it('do not change the state you pass in', () => {
    const life = newLife(babySetup(), 8)
    const before = JSON.stringify(life)
    step(life, { t: 'age' })
    expect(JSON.stringify(life)).toBe(before)
  })
  it('will not age up past a waiting decision', () => {
    const life = grad()
    perform(life, { t: 'age' })
    life.pending = [{ id: 'x', kind: 'rank', title: 't', text: 't', options: [{ id: 'family', label: 'Family' }] }]
    expect(step(life, { t: 'age' }).error).toBeTruthy()
  })
  it('bring old choices back years later', () => {
    let seen = 0
    const later = new Set(EVENTS.filter(e => e.scheduled).map(e => e.id))
    for (let seed = 1; seed <= 40; seed++) if (Object.keys(playLife('accounting', 'saver', seed).memory.seen).some(id => later.has(id))) seen++
    expect(seen).toBeGreaterThan(15)
  })
  it('fill in every field at random, and reroll one without touching the rest', () => {
    for (let seed = 1; seed <= 300; seed++) {
      const setup = randomSetup(seed)
      expect(setup.first && setup.last && setup.city && setup.wealth).toBeTruthy()
      for (const v of Object.values(setup.stats)) expect(v >= 0 && v <= 100).toBe(true)
      for (const field of setupFields) {
        const next = rollField(setup, field, seed + 9)
        const changed = (Object.keys(setup) as (keyof typeof setup)[]).filter(k => JSON.stringify(setup[k]) !== JSON.stringify(next[k]))
        expect(changed.length).toBeLessThanOrEqual(field === 'name' ? 2 : 1)
      }
    }
  })
})

describe('data files', () => {
  it('pass every check the build runs', () => expect(checkAll().errors).toEqual([]))
  it('fail when a number has no source', () => {
    expect(walkSources('x.json', { pay: 5 }).missing).toHaveLength(1)
    expect(walkSources('x.json', { source: 'tuning', pay: 5 }).missing).toHaveLength(0)
    expect(walkSources('x.json', { source: 'trust me', pay: 5 }).missing).toHaveLength(1)
  })
  it('hold at least 40 events', () => expect(EVENTS.length).toBeGreaterThanOrEqual(40))
})
