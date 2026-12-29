import { describe, expect, it } from 'vitest'
import { AGENTS, DEALERS, EVENTS, HOMES, UPGRADES } from '../src/engine/data'
import { homeListings } from '../src/engine/systems/homes'
import { listings } from '../src/engine/systems/dealers'
import { newLife, perform, randomSetup, replay, rollField, setupFields, step, type Action, type Life } from '../src/engine'
import { colleges, gradSchools } from '../src/engine/systems/school'
import { hash, Rng } from '../src/engine/rng'
import { check, playLife } from '../sim/bots'
import { checkAll } from '../scripts/load'
import { walkSources } from '../scripts/schema'
import { babySetup, grad } from './helpers'

/** Presses buttons at random, the way a bored person on a train would. */
function mash(seed: number, windfall = 0): Life {
  const rng = new Rng(hash(`mash|${seed}`))
  let life = newLife(randomSetup(seed), seed)
  const act = (a: Action) => {
    if (!perform(life, a)) life.history.push(a)
  }
  while (!life.dead && life.age < 121) {
    if (windfall && life.age === 25) life.money.cash += windfall
    let guard = 0
    while (life.pending.length) {
      const open = life.pending[0].options.filter(o => !o.disabled)
      expect(open.length, life.pending[0].title).toBeGreaterThan(0)
      act({ t: 'choose', option: rng.pick(open).id })
      expect(guard++).toBeLessThan(40)
    }
    const o = life.career.openings
    const lot = listings(life, rng.pick(DEALERS).id)
    const street = homeListings(life, rng.pick(AGENTS).id)
    const wild: Action[] = [
      { t: 'effort', value: rng.pick(['low', 'mid', 'high']) }, { t: 'lifestyle', value: rng.pick(['frugal', 'normal', 'comfortable', 'lavish']) }, { t: 'housing', value: rng.pick(['parents', 'roommates', 'alone']) },
      { t: 'freeTime', value: rng.pick(['people', 'fitness', 'learning', 'rest']) }, { t: 'move', city: rng.pick(['denver', 'toledo', 'new_york']) }, { t: 'save', key: rng.pick(['k401', 'roth', 'brokerage']), value: rng.next() }, { t: 'mix', value: rng.pick(['growth', 'balanced', 'cautious']) },
      { t: 'invest', amount: rng.range(-50000, 50000) }, { t: 'withdraw401k', amount: rng.range(0, 30000) }, { t: 'withdrawRoth', amount: rng.range(0, 30000) }, { t: 'premed', value: true }, { t: 'studyMcat', value: true }, { t: 'cpaPlan', sections: ['FAR', 'REG', 'TCP'], study: rng.pick(['light', 'steady', 'all_in']) },
      { t: 'applyCollege', id: rng.pick([...colleges(life), ...gradSchools(life)]).id }, { t: 'enroll', id: rng.pick(colleges(life)).id }, { t: 'study', value: rng.pick(['hard', 'coast', 'slack']) }, { t: 'tutor', value: rng.chance(0.5) }, { t: 'club', value: rng.pick(['sports', 'career', 'research', null]) }, { t: 'hours', value: rng.pick(['none', 'few', 'lots']) }, { t: 'sat' }, { t: 'askRaise' }, { t: 'askPromotion' }, { t: 'moreClasses' }, { t: 'ged' }, { t: 'leaveSchool' }, { t: 'quitJob' }, { t: 'bankruptcy' }, { t: 'retire' }, { t: 'extraCover', value: rng.chance(0.5) }, { t: 'insured', value: rng.chance(0.5) },
      { t: 'buyCar', listing: rng.pick(lot).id, pay: rng.pick(['cash', 'loan']), down: rng.range(0, 20000), months: rng.pick([24, 48, 72, 84]), tradeIn: rng.pick([life.garage[0]?.id ?? null, null]) }, { t: 'inspect', listing: rng.pick(lot).id }, { t: 'haggle', listing: rng.pick(lot).id, ask: rng.pick(['polite', 'firm', 'low']) },
      { t: 'addGoal', kind: rng.pick(['networth', 'debtfree', 'maxroth', 'retire', 'cash', 'salary']), target: 100000, byAge: life.age + 8 }, { t: 'studentPlan', value: rng.pick(['auto', 'standard', 'income']) },
    ]
    if (street.length) wild.push({ t: 'buyHome', listing: rng.pick(street).id, pay: rng.pick(['cash', 'loan']), down: rng.range(0, 60000), years: rng.pick([15, 30]), use: rng.pick(['live', 'rent', 'empty']) }, { t: 'inspect', listing: rng.pick(street).id }, { t: 'haggle', listing: rng.pick(street).id, ask: rng.pick(['polite', 'firm', 'low']) })
    if (life.homes.length) {
      const homeId = rng.pick(life.homes).id
      wild.push({ t: 'homeUse', homeId, value: rng.pick(['live', 'rent', 'empty']) }, { t: 'homeCare', homeId, value: rng.pick(['full', 'basic', 'skip']) }, { t: 'renovate', homeId, work: rng.pick(HOMES.renovations).id }, { t: 'fixHome', homeId }, { t: 'refiHome', homeId, years: 30, cashOut: rng.range(0, 80000) }, { t: 'sellHome', homeId }, { t: 'giveHome', homeId, personId: rng.pick(life.people)?.id ?? 'x' })
    }
    if (o.length) wild.push({ t: 'applyJob', openingId: rng.pick(o).id }, { t: 'applyJob', openingId: rng.pick(o).id })
    if (life.garage.length) wild.push({ t: 'sellCar', carId: life.garage[0].id }, { t: 'carCare', carId: life.garage[0].id, value: 'skip' }, { t: 'carCoverage', carId: life.garage[0].id, value: 'liability' }, { t: 'upgradeCar', carId: life.garage[0].id, upgrade: rng.pick(UPGRADES).id }, { t: 'giveCar', carId: life.garage[0].id, personId: rng.pick(life.people)?.id ?? 'x' })
    if (life.money.loans.length) wild.push({ t: 'prepay', loanId: life.money.loans[0].id, amount: 5000 }, { t: 'refinance', loanId: life.money.loans[0].id })
    for (let i = 0; i < 2; i++) {
      act(rng.pick(wild))
      while (life.pending.length) act({ t: 'choose', option: rng.pick(life.pending[0].options.filter(x => !x.disabled)).id })
    }
    act({ t: 'age' })
    check(life)
  }
  return life
}

describe('whole lives', () => {
  it('survive random button mashing with every number still sane', () => {
    for (let seed = 1; seed <= 120; seed++) {
      const life = mash(seed)
      expect(life.dead, `seed ${seed}`).not.toBeNull()
      expect(life.dead!.score).toBeGreaterThanOrEqual(0)
      expect(life.dead!.score).toBeLessThanOrEqual(1000)
      expect(life.dead!.obituary.join(' ')).not.toMatch(/undefined|NaN|\{/)
    }
  })
  it('survive the same with enough money to buy every house and car on the block', () => {
    let homes = 0
    for (let seed = 1; seed <= 40; seed++) {
      const life = mash(seed, 6000000)
      expect(life.dead, `seed ${seed}`).not.toBeNull()
      homes += life.homes.length + life.pastHomes.length
    }
    expect(homes).toBeGreaterThan(30)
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
  it('rarely end before 40', () => {
    let young = 0
    for (let seed = 1; seed <= 250; seed++) if (playLife('teaching', 'saver', seed).age < 40) young++
    expect(young).toBeLessThan(12)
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
