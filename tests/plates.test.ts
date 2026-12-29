import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newLife, randomSetup, step, type Life } from '../src/engine'
import { CHALLENGES, PLATES, almost, challengeFor, challengeSetup, earned, factsOf, holds, tryOf } from '../src/engine/plates'
import { unpack } from '../src/save/format'
import { babySetup, nextAction } from './helpers'

const save = (v: number) => unpack(readFileSync(`tests/fixtures/save-v${v}.json`, 'utf8'))
function whole(seed: number, setup = babySetup()): Life {
  let life = newLife(setup, seed)
  for (let i = 0; i < 4000 && !life.dead; i++) life = step(life, nextAction(life)).state
  return life
}
const got = (life: Life) => earned(factsOf(life)).map(p => p.id)

describe('plates', () => {
  const old = whole(77)
  it('gives every rule a real number, for a newborn, an old save and a finished life', () => {
    for (const life of [newLife(babySetup(), 5), save(1), save(6), save(12), old]) {
      const f = factsOf(life)
      for (const p of [...PLATES, ...CHALLENGES]) for (const r of p.rules) expect(Number.isFinite(f[r.fact]), `${p.id} ${r.fact}`).toBe(true)
    }
  })
  it('gives a newborn nothing', () => expect(got(newLife(babySetup(), 5))).toEqual([]))
  it('reads a life without changing it, and always gives the same answer', () => {
    const before = JSON.stringify(old)
    expect(got(old)).toEqual(got(old))
    expect(JSON.stringify(old)).toBe(before)
    expect(old.dead).toBeTruthy()
  })
  it('hands out a plate the moment its rules are met', () => {
    const life = structuredClone(old)
    life.pastCars = [{ modelId: 'camry/le/2019', color: 'silver', from: 20, to: 51, paid: 9000, sold: 500, why: '' }]
    life.garage = []
    expect(got(life)).toContain('one_owner')
    life.pastCars[0].to = 49
    expect(got(life)).not.toContain('one_owner')
    expect(almost(factsOf(life), 99).some(a => a.plate.id === 'one_owner' && a.have === '29 years')).toBe(true)
  })
  it('counts a marriage only until one of you is gone', () => {
    const life = structuredClone(save(12))
    const mate = life.people.find(p => p.role === 'spouse')!
    Object.assign(life, { age: 90 }); Object.assign(mate, { wed: 25, alive: false, gone: 40 })
    expect(factsOf(life).married).toBe(15)
    delete mate.gone
    expect(factsOf(life).married).toBe(0)
  })
  it('never says you almost had one you have', () => {
    const f = factsOf(old)
    for (const a of almost(f, 99)) { expect(a.share).toBeLessThan(1); expect(a.plate.rules.every(r => holds(f, r))).toBe(false) }
  })
})

describe('challenges', () => {
  it('starts everyone in the same week with the same family', () => {
    const c = challengeFor(2900)
    const a = newLife(challengeSetup(randomSetup(11), c), 11), b = newLife(challengeSetup(randomSetup(11), c), 11)
    expect(a).toEqual(b)
    expect(a.setup.challenge).toBe(c.id)
    if (c.start.wealth) expect(a.wealth).toBe(c.start.wealth)
  })
  it('goes through all of them before one comes back', () => {
    expect(new Set(CHALLENGES.map((_, i) => challengeFor(2900 + i).id)).size).toBe(CHALLENGES.length)
  })
  it('is only won at the end, and knows when it is out of reach', () => {
    const life = structuredClone(save(12))
    life.setup.challenge = 'million_by_35'
    life.snapshots = life.snapshots.map(s => ({ ...s, netWorth: 1000 }))
    expect(tryOf(life)).toMatchObject({ won: false, lost: life.age > 35 })
    life.snapshots.find(s => s.age === 34)!.netWorth = 1200000
    expect(tryOf(life)).toMatchObject({ won: false, lost: false })
    expect(tryOf({ ...life, dead: old() })).toMatchObject({ won: true })
    life.setup.challenge = undefined
    expect(tryOf(life)).toBeNull()
  })
  const old = () => whole(78).dead
})
