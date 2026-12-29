import { expect } from 'vitest'
import { AGENTS, DEALERS, HOMES, UPGRADES } from '../src/engine/data'
import { homeListings } from '../src/engine/systems/homes'
import { listings } from '../src/engine/systems/dealers'
import { newLife, perform, randomSetup, type Action, type Life } from '../src/engine'
import { colleges, gradSchools } from '../src/engine/systems/school'
import { hash, Rng } from '../src/engine/rng'
import { check } from '../sim/bots'

/** Presses buttons at random, the way a bored person on a train would. */
export function mash(seed: number, windfall = 0): Life {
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
