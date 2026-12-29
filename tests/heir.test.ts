import { meets } from '../src/engine/cond'
import { EVENTS } from '../src/engine/data'
import { resultOf } from '../src/engine/result'
import { describe, expect, it } from 'vitest'
import { heirSetup, heirsFor, newLife, perform, replay, step, type Life, type Person } from '../src/engine'
import { CAREERS, careerById } from '../src/engine/data'
import { earned, factsOf } from '../src/engine/plates'
import { hash, Rng } from '../src/engine/rng'
import { heirsOf, summarize } from '../src/engine/systems/score'
import { generation, trustYear } from '../src/engine/heir'
import { netWorth, parentsOf } from '../src/engine/util'
import { birthSetup, pack, unpack } from '../src/save/format'
import { check, playLife, PATHS, WEALTHS } from '../sim/bots'
import { worker } from './helpers'
import { moves } from './mash'

const kid = (over: Partial<Person> = {}): Person => ({
  id: 'k1', role: 'child', name: 'Maya Person', pronoun: 'she', age: 30, rel: 70, alive: true, trait: 'kind', work: { careerId: 'nursing', level: 1, pay: 82000 },
  kid: { other: null, from: 'birth', raise: 'steady', custody: 'full', fund: 0, stats: { health: 70, happiness: 66, smarts: 64, looks: 50, discipline: 60 }, degree: 'University of Illinois' }, ...over,
})
/** A parent who just died with these people around. */
function over(people: Person[], cash = 200000, age = 62): Life {
  const life = worker()
  life.age = life.turn = age
  life.people = people
  life.money.cash = cash
  life.dead = summarize(life, 'a stroke')
  return life
}
const start = (life: Life, id = 'k1', seed = 11) => newLife(heirSetup(life, id), seed)

describe('playing on', () => {
  it('is only offered once a life is over, and only for the living', () => {
    const life = over([kid(), kid({ id: 'k2', alive: false }), kid({ id: 'k3', age: 71 })])
    expect(heirsFor(life).map(h => h.person.id)).toEqual(['k3', 'k1'])
    expect(heirsFor({ ...life, dead: null })).toEqual([])
    expect(() => heirSetup(life, 'k2')).toThrow()
  })
  it('starts a grown kid with the job, degree, license and share they had', () => {
    const life = start(over([kid(), kid({ id: 'k2', name: 'Leo Person', pronoun: 'he', age: 27, work: { careerId: 'sales', level: 1, pay: 70000 } })]))
    expect([life.first, life.last, life.age, life.pronoun]).toEqual(['Maya', 'Person', 30, 'she'])
    expect(life.career.job).toMatchObject({ careerId: 'nursing', level: 1, pay: 82000 })
    expect(life.career.licenses).toEqual(['nurse'])
    expect(life.edu.degrees[0]).toMatchObject({ level: 'bachelor', major: 'nursing', schoolName: 'University of Illinois' })
    expect(life.money.cash).toBeGreaterThanOrEqual(100000)
    expect(life.people.find(p => p.role === 'sibling')?.name).toBe('Leo Person')
    expect(life.people.find(p => p.role === 'mother')).toMatchObject({ alive: false, gone: 30, age: 62 })
    expect(generation(life)).toBe(2)
    expect(life.log[0].text).toContain('died at 62 of a stroke')
  })
  it('holds a young kid\'s share until eighteen, with somebody raising them', () => {
    const life = start(over([kid({ age: 9, work: undefined, kid: { ...kid().kid!, degree: undefined } })], 90000, 41))
    expect(life.edu.k12?.stage).toBe('elementary')
    expect(life.housing).toBe('parents')
    expect(life.money.trust).toBeGreaterThan(80000)
    expect(life.money.cash).toBe(0)
    expect(life.log.some(e => e.text.includes('your aunt'))).toBe(true)
    life.age = 18
    trustYear(life)
    expect(life.money.trust).toBeUndefined()
    expect(life.money.cash).toBeGreaterThan(70000)
  })
  it('gives a dead child\'s share to that child\'s own kids', () => {
    const grand = (id: string, of: string): Person => ({ id, role: 'grandchild', name: `${id} Person`, pronoun: 'he', age: 20, rel: 50, alive: true, trait: 'kind', of })
    const life = over([kid(), kid({ id: 'k2', alive: false }), grand('Ann', 'k2'), grand('Bo', 'k2'), grand('Cy', 'k1')], 400000)
    const share = Object.fromEntries(heirsOf(life).map(h => [h.person.id, h.share]))
    expect(share.Ann).toBe(share.Bo)
    expect(share.k1).toBeCloseTo(share.Ann * 2, -1)
    expect(share.Cy).toBeUndefined()
    const cy = start(life, 'Cy')
    expect(parentsOf(cy).map(p => p.name)).toEqual(['Maya Person'])
    expect(cy.log.some(e => e.text.includes('your parents\' generation'))).toBe(true)
  })
  it('lets you keep the car or the house, for what it is worth', () => {
    const from = over([kid()], 500000)
    from.garage.push({ id: 'c1', modelId: '240z/base/1972', color: 'dats_orange_918', boughtAge: 40, paid: 30000, value: 38000, miles: 90000, condition: 80, age: 55, care: 'full', coverage: 'full', loanId: null, history: [], spent: 0, accidents: 0, work: {}, extra: 0 })
    const life = start(from)
    const card = life.pending[0]
    expect(card.kind).toBe('keepsake')
    const kept = step(life, { t: 'choose', option: 'car0' }).state
    expect(kept.garage[0].modelId).toBe('240z/base/1972')
    expect(Math.abs(netWorth(kept) - netWorth(life))).toBeLessThan(2)
    expect(kept.log.at(-1)!.text).toContain('You kept your mother\'s')
    const sold = step(life, { t: 'choose', option: 'sell' }).state
    expect(sold.money.cash).toBe(life.money.cash)
  })
  it('counts only what came after toward plates', () => {
    const doctor = start(over([kid({ age: 45, work: { careerId: 'medicine', level: 1, pay: 300000, title: 'Pediatrician' }, kid: { ...kid().kid!, degree: 'Stanford School of Medicine' } })], 9000000))
    const f = factsOf(doctor)
    expect(f.doctor).toBe(0)
    expect(f.peakNet).toBeLessThan(5000000)
    expect(earned(f).map(p => p.id)).not.toContain('ten_million')
    expect(doctor.edu.specialty).toBe('pediatrics')
  })
  it('starts from any job a kid could have', () => {
    for (const c of CAREERS) for (const level of [0, c.levels.length - 1]) {
      const life = start(over([kid({ age: 44, work: { careerId: c.id, level, pay: 90000 } })]), 'k1', 3)
      expect(life.career.job?.careerId, c.id).toBe(c.id)
      const text = JSON.stringify([life.log, life.pending, life.career])
      expect(text, c.id).not.toMatch(/undefined|NaN|\{\w+\}/)
      for (const l of careerById(c.id).levels.slice(0, level + 1)) for (const n of (l.needs?.license as string[] | undefined) ?? []) expect(life.career.licenses).toContain(n)
      for (let i = 0; i < 3 && !life.dead; i++) {
        while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id })
        expect(perform(life, { t: 'age' }), c.id).toBeNull()
        check(life)
      }
    }
  })
  it('replays the same from its setup, survives a save and plays again on the same day', () => {
    let life = start(over([kid()]))
    for (let i = 0; i < 12 && !life.dead; i++) life = step(life, life.pending.length ? { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id } : { t: 'age' }).state
    expect(replay(life)).toEqual(life)
    expect(unpack(pack(life))).toEqual(life)
    expect(newLife(birthSetup(life.setup), 11).age).toBe(30)
  })
  it('keeps a family going for generations of mashing', () => {
    let longest = 0
    for (let i = 0; i < 14; i++) {
      const rng = new Rng(hash(`line|${i}`))
      let life = playLife(PATHS[i % PATHS.length], 'saver', 7100 + i, { wealth: WEALTHS[i % 5], drive: 'steady', family: true })
      for (let gen = 2; gen < 5; gen++) {
        const next = heirsFor(life)
        if (!next.length) break
        life = newLife(heirSetup(life, rng.pick(next).person.id), i * 10 + gen)
        expect(life.setup.from!.line).toHaveLength(gen - 1)
        expect(life.age).toBe(life.setup.from!.me.age)
        longest = Math.max(longest, gen)
        const act = (a: Parameters<typeof perform>[1]) => { if (!perform(life, a)) life.history.push(a) }
        while (!life.dead && life.age < 121) {
          while (life.pending.length) act({ t: 'choose', option: rng.pick(life.pending[0].options.filter(o => !o.disabled)).id })
          for (const p of life.people) if (p.role === 'spouse') act({ t: 'hopes', value: 'yes' })
          act(rng.pick(moves(life, rng)))
          while (life.pending.length) act({ t: 'choose', option: rng.pick(life.pending[0].options.filter(o => !o.disabled)).id })
          act({ t: 'age' })
          check(life)
        }
        expect(JSON.stringify([life.log, life.dead])).not.toMatch(/undefined|NaN|\{\w+\}/)
      }
    }
    expect(longest).toBeGreaterThanOrEqual(3)
  }, 60000)
})

describe('family history', () => {
  it('keeps three generations through a save and a death during childhood', () => {
    const first = over([kid({ rel: 84 })])
    const second = start(first)
    expect(second.stats).toMatchObject(first.people[0].kid!.stats)
    second.people.push(kid({ id: 'son', name: 'Lee Person', age: 7, work: undefined, rel: 20 }))
    second.dead = summarize(second, 'an accident')
    const third = unpack(pack(start(second, 'son', 99)))
    expect(generation(third)).toBe(3)
    expect(third.setup.from!.line.map(a => a.id)).toEqual([first.id, second.id])
    expect(third.setup.from!.line[0].net).toBe(first.dead!.finalNet)
    expect(third.age).toBe(7)
    expect(third.money.trust).toBe(second.dead.estate)
    expect(meets(third, { legacy: 'distant' })).toBe(true)
    expect(meets(second, { legacy: 'close' })).toBe(true)
    const stories = EVENTS.filter(e => e.when.legacy)
    expect(stories.length).toBeGreaterThanOrEqual(15)
    expect(stories.every(e => !meets(first, e.when))).toBe(true)
  })
  it('changes the will, settles debt once and divides every last dollar', () => {
    const parent = over([kid({ role: 'spouse', id: 's' }), kid(), kid({ id: 'b' })], 1003)
    parent.dead = null
    parent.money.card = 100
    const action = { t: 'will', percent: 25 } as const
    const next = step(parent, action).state
    expect(resultOf(parent, next, action)?.stamp).toBe('Signed')
    expect(heirsOf(unpack(pack(next))).map(h => h.share)).toEqual([226, 339, 338])
    expect(perform(next, { t: 'will', percent: 100 })).toBeNull()
    expect(heirsOf(next).map(h => h.share)).toEqual([903, 0, 0])
    next.money.card = 3000
    expect(heirsOf(next).every(h => !h.share)).toBe(true)
  })
  it('keeps investments without also receiving their cash value', () => {
    const parent = over([kid()])
    parent.money.brokerage = 4000
    const child = start(parent)
    const action = { t: 'choose', option: 'invest' } as const
    const after = step(child, action).state
    expect(resultOf(child, after, action)?.title).toContain('invested')
    expect(after.money.brokerage - child.money.brokerage).toBe(4000)
    expect(netWorth(after)).toBeCloseTo(netWorth(child))
  })
  it('upgrades an old will to the original half share', () => {
    const old = JSON.parse(pack(worker()))
    delete old.life.spousePercent
    old.life.saveVersion = 14
    expect(unpack(JSON.stringify(old)).spousePercent).toBe(50)
  })
})

it('keeps a surviving parent, personal cash and a college fund separate from the estate', () => {
  const mother = over([kid({ role: 'spouse', id: 'dad', pronoun: 'he', name: 'Leo Person', age: 40 }),
    kid({ age: 12, work: undefined, kid: { ...kid().kid!, other: 'dad', saved: 64, fund: 2700 } })], 10000, 39)
  const child = start(mother)
  expect(parentsOf(child).map(p => p.name)).toEqual(['Leo Person'])
  expect(child.money.cash).toBe(64)
  expect(child.money.trust).toBe(7700)
})

it('starts an older child retired with their earlier career and childhood memories', () => {
  const parent = over([kid({ age: 71, rel: 78, work: null, was: kid().work!,
    kid: { ...kid().kid!, retiredAt: 65, childhoodBond: 20 } })], 100, 94)
  const life = start(parent)
  expect(life.career.retired).toBe(true)
  expect(life.career.history.at(-1)).toMatchObject({ careerId: 'nursing', to: 65, why: 'Retired' })
  expect(meets(life, { legacy: 'distant' })).toBe(true)
  expect(meets(life, { legacy: 'close' })).toBe(false)
})
