import { describe, expect, it } from 'vitest'
import { DEALERS, LOANS, balance, carModel, carName } from '../src/engine/data'
import { CATALOG, averagePrice, fairPrice, marketValue, trimPrice } from '../src/engine/catalog'
import { dealWord, findListing, listings, report } from '../src/engine/systems/dealers'
import { buyCar, carQuote, garageSpots, newCar, salePrice } from '../src/engine/systems/cars'
import { perform, type Life } from '../src/engine'
import { worker } from './helpers'

const rich = (seed = 5): Life => {
  const life = worker({ pay: 400000, seed })
  life.garage = []
  life.housing = 'alone'
  life.age = life.turn = 30
  life.money.cash = 8000000
  return life
}
/** Looks through years until a listing fits. */
function find(life: Life, dealer: (typeof DEALERS)[number]['id'], ok: (l: ReturnType<typeof listings>[number]) => boolean) {
  for (let turn = life.turn; turn < life.turn + 400; turn++) {
    life.turn = turn
    const l = listings(life, dealer).find(ok)
    if (l) return l
  }
  throw new Error('No listing like that in 400 years')
}

describe('the catalog', () => {
  it('has at least 120 real models across every price level, with several C8 trims', () => {
    expect(CATALOG.length).toBeGreaterThanOrEqual(120)
    const levels = new Set(CATALOG.flatMap(r => r.trims.map(t => carModel(`${r.id}/${t.name.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '') || 'base'}/${r.years[1]}`).level)))
    expect(levels.size).toBe(9)
    expect(CATALOG.filter(r => r.name.includes('C8')).length).toBeGreaterThanOrEqual(5)
  })
  it('prices newer years, fewer miles and better shape higher', () => {
    const civic = CATALOG.find(r => r.id === 'civic')!
    expect(averagePrice(civic, 2020)).toBeGreaterThan(averagePrice(civic, 2014))
    const at = (miles: number, condition = 75, accidents = 0) => fairPrice(civic, civic.trims[0], 2018, miles, condition, accidents)
    expect(at(40000)).toBeGreaterThan(at(140000))
    expect(at(80000, 90)).toBeGreaterThan(at(80000, 40))
    expect(at(80000, 75, 1)).toBeLessThan(at(80000))
  })
  it('lets a plain car fade and a collector car hold', () => {
    expect(marketValue('civic/lx/2024', 13, 150000, 70, 0)).toBeLessThan(marketValue('civic/lx/2024', 3, 40000, 85, 0) * 0.6)
    expect(marketValue('f40/base/1990', 47, 9000, 90, 0)).toBeGreaterThan(marketValue('f40/base/1990', 37, 9000, 90, 0))
  })
  it('never prints a broken name', () => {
    for (const row of CATALOG) for (const trim of row.trims) {
      expect(trimPrice(row, trim, row.years[1])).toBeGreaterThan(0)
      expect(carName(`${row.id}/x/${row.years[1]}`)).not.toMatch(/undefined|NaN| {2}/)
    }
  })
})

describe('dealer lots', () => {
  it('always show 8 to 15 cars inside the dealer\'s own price range', () => {
    const life = rich()
    for (let turn = 0; turn < 60; turn++) for (const d of DEALERS) {
      life.turn = turn
      const cars = listings(life, d.id)
      expect(cars.length).toBeGreaterThanOrEqual(8)
      expect(cars.length).toBeLessThanOrEqual(15)
      for (const l of cars) {
        expect(l.price).toBeGreaterThanOrEqual(d.limit[0])
        expect(l.price).toBeLessThanOrEqual(d.limit[1])
        if (d.id === 'luxury') expect(l.accidents + l.real.accidents).toBe(0)
      }
    }
  })
  it('change every year and stay put within one', () => {
    const life = rich()
    const now = listings(life, 'autohaus').map(l => l.id + l.name + l.price)
    expect(listings(life, 'autohaus').map(l => l.id + l.name + l.price)).toEqual(now)
    life.turn++
    expect(listings(life, 'autohaus').map(l => l.id + l.name + l.price)).not.toEqual(now)
  })
  it('put a cheap fast car and something over a million on the same lot', () => {
    const life = rich()
    let both = 0
    for (let turn = 0; turn < 40; turn++) {
      life.turn = turn
      const prices = listings(life, 'autohaus').map(l => l.price)
      if (Math.min(...prices) < 30000 && Math.max(...prices) > 1000000) both++
    }
    expect(both).toBeGreaterThan(34)
  })
  it('let an inspection find what the listing leaves out', () => {
    const life = rich()
    const l = find(life, 'private', x => !!x.real.issue)
    expect(perform(life, { t: 'inspect', listing: l.id })).toBeNull()
    const after = findListing(life, l.id)!
    expect(after.inspected).toBe(true)
    expect(report(after).join(' ')).not.toContain('Nothing hidden')
    expect(dealWord(after).off).toBeLessThan(dealWord(l).off)
  })
  it('allow one negotiation per car', () => {
    const life = rich()
    const l = listings(life, 'new')[0]
    expect(perform(life, { t: 'haggle', listing: l.id, ask: 'polite' })).toBeNull()
    expect(findListing(life, l.id)!.price).toBeLessThanOrEqual(l.price)
    expect(perform(life, { t: 'haggle', listing: l.id, ask: 'polite' })).toMatch(/already/)
  })
})

describe('buying a car', () => {
  it('takes the car off the lot and the money out of the bank', () => {
    const life = rich()
    const l = find(life, 'luxury', x => !x.real.issue)
    const cash = life.money.cash
    expect(buyCar(life, l.id, 'cash', 0, 0, null)).toBeNull()
    expect(life.money.cash).toBeCloseTo(cash - l.price - Math.round(l.price * LOANS.autoRules.salesTax), -1)
    expect(findListing(life, l.id)).toBeUndefined()
    expect(life.garage[0].paid).toBe(l.price)
  })
  it('gives back what is left when a trade-in is worth more than the next car', () => {
    const life = rich()
    life.garage = [newCar(life, 'c8/1lt/2024', { value: 65000 })]
    const l = find(life, 'budget', x => !x.real.issue)
    const cash = life.money.cash
    expect(buyCar(life, l.id, 'cash', 0, 0, life.garage[0].id)).toBeNull()
    expect(life.garage).toHaveLength(1)
    expect(life.money.cash - cash).toBeCloseTo(65000 * balance(life).carLife.tradeShare - l.price * (1 + LOANS.autoRules.salesTax), -1)
  })
  it('has no age, job or status rule beyond a license, money and credit', () => {
    const life = rich()
    life.age = 15
    const l = listings(life, 'collector').sort((a, b) => a.price - b.price)[0]
    expect(buyCar(life, l.id, 'cash', 0, 0, null)).toMatch(/license/)
    life.age = 16
    life.career.job = null
    expect(carQuote(life, l, 'loan', 0, 60, null).reason).toMatch(/18/)
    expect(buyCar(life, l.id, 'cash', 0, 0, null)).toBeNull()
  })
  it('stops when the garage is full', () => {
    const life = rich()
    for (let i = 0; i < garageSpots(life); i++) life.garage.push(newCar(life, 'civic/lx/2018', {}))
    expect(buyCar(life, listings(life, 'new')[0].id, 'cash', 0, 0, null)).toMatch(/room/)
  })
  it('does not turn into a money machine: most cars lose money if sold right away', () => {
    let up = 0
    let all = 0
    for (let seed = 1; seed <= 12; seed++) {
      const life = rich(seed)
      for (const d of DEALERS) for (const l of listings(life, d.id)) {
        const mine = structuredClone(life)
        if (buyCar(mine, l.id, 'cash', 0, 0, null)) continue
        all++
        if (salePrice(mine, mine.garage[0]) > l.price * 1.06 + l.real.cost) up++
      }
    }
    expect(up / all).toBeLessThan(0.12)
  })
})

describe('owning a car', () => {
  it('can be upgraded once, and serviced every year', () => {
    const life = rich()
    life.garage = [newCar(life, 'miata/club/2019', { condition: 60 })]
    const id = life.garage[0].id
    expect(perform(life, { t: 'upgradeCar', carId: id, upgrade: 'wheels' })).toBeNull()
    expect(perform(life, { t: 'upgradeCar', carId: id, upgrade: 'wheels' })).toMatch(/Done/)
    expect(perform(life, { t: 'upgradeCar', carId: id, upgrade: 'service' })).toBeNull()
    expect(life.garage[0].condition).toBeGreaterThan(60)
    life.age++
    expect(perform(life, { t: 'upgradeCar', carId: id, upgrade: 'service' })).toBeNull()
  })
  it('can be given away, and the person remembers', () => {
    const life = rich()
    life.garage = [newCar(life, 'camry/le/2020', { value: 19000 })]
    const mother = life.people.find(p => p.role === 'mother')!
    mother.rel = 50
    expect(perform(life, { t: 'giveCar', carId: life.garage[0].id, personId: mother.id })).toBeNull()
    expect(life.garage).toHaveLength(0)
    expect(mother.rel).toBeGreaterThan(55)
    expect(life.pastCars[0].why).toMatch(/Given/)
  })
})
