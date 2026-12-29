import { describe, expect, it } from 'vitest'
import { AGENTS, HOMES, HOME_TYPES, PICKABLE, UPGRADES, homeType, regionOf, renovationById } from '../src/engine/data'
import { agentName, buyHome, costsOf, findHome, foreclose, giveHome, haggleHome, homeListings, homeQuote, homeReport, homesYear, inspectHome, listingMonthly, lookKey, loanOf, moveOut, refiHome, refiQuote, renovate, renovationsFor, saleOf, sellHome, setUse, yearlyRent, type HomeListing } from '../src/engine/systems/homes'
import { garageSpots, inStorage, newCar } from '../src/engine/systems/cars'
import { advanceYear } from '../src/engine/advance'
import { perform, type Life } from '../src/engine'
import { netWorth } from '../src/engine/util'
import { worker } from './helpers'

const buyer = (o: { cash?: number; pay?: number; credit?: number; city?: string; seed?: number } = {}): Life => {
  const life = worker({ pay: o.pay ?? 120000, seed: o.seed ?? 5 })
  life.garage = []
  life.housing = 'alone'
  life.age = life.turn = 31
  life.city = o.city ?? 'indianapolis'
  life.credit = o.credit ?? 740
  life.money.cash = o.cash ?? 200000
  life.money.loans = []
  life.money.card = 0
  return life
}
function find(life: Life, agent: (typeof AGENTS)[number]['id'], ok: (l: HomeListing) => boolean) {
  for (let turn = life.turn; turn < life.turn + 400; turn++) {
    life.turn = turn
    const l = homeListings(life, agent).find(ok)
    if (l) return l
  }
  throw new Error('No listing like that in 400 years')
}
const house = (life: Life, use: 'live' | 'rent' | 'empty' = 'live', pay: 'cash' | 'loan' = 'loan') => {
  const l = find(life, 'family', x => x.typeId === 'suburban' && x.price < 320000 && !x.real.issue)
  expect(buyHome(life, l.id, pay, l.price * 0.2, 30, use)).toBeNull()
  return life.homes[0]
}

describe('real estate agents', () => {
  it('cover at least four levels and every type of home asked for', () => {
    expect(AGENTS.length).toBeGreaterThanOrEqual(4)
    const names = HOME_TYPES.map(t => t.name)
    for (const n of ['Mobile home', 'Studio', 'Condo', 'Townhouse', 'Suburban house', 'Lake house', 'Penthouse', 'Mansion', 'Estate']) expect(names).toContain(n)
    for (const a of AGENTS) expect(agentName(a.id)).toBeTruthy()
  })
  it('list 8 to 15 homes with every detail, new each year, the same if you look twice', () => {
    const life = buyer()
    for (let turn = 0; turn < 40; turn++) for (const a of AGENTS) {
      life.turn = turn
      const homes = homeListings(life, a.id)
      expect(homes.length).toBeGreaterThanOrEqual(8)
      expect(homes.length).toBeLessThanOrEqual(15)
      expect(homeListings(life, a.id)).toEqual(homes)
      for (const l of homes) {
        const type = homeType(l.typeId)
        expect(l.price).toBeGreaterThan(15000)
        expect(l.beds).toBeGreaterThanOrEqual(type.beds[0])
        expect(l.garage).toBeLessThanOrEqual(type.most)
        expect(l.name).not.toMatch(/undefined|Lake lake/)
        expect(listingMonthly(life, l)).toBeGreaterThan(0)
      }
    }
    life.turn = 3
    const before = homeListings(life, 'family').map(l => l.name)
    life.turn = 4
    expect(homeListings(life, 'family').map(l => l.name)).not.toEqual(before)
  })
  it('come in 35 kinds that fit the part of the country they are in', () => {
    expect(HOME_TYPES.length).toBeGreaterThanOrEqual(25)
    for (const t of HOME_TYPES) expect(t.colors.length, t.id).toBeGreaterThanOrEqual(4)
    for (const city of PICKABLE) for (let turn = 0; turn < 12; turn++) for (const a of AGENTS) {
      const life = buyer({ city: city.id }); life.turn = turn
      for (const l of homeListings(life, a.id)) { const where = homeType(l.typeId).where; expect(!where || where.includes(regionOf(city.id)), `${l.typeId} in ${city.id}`).toBe(true) }
    }
  })
  it('do not show the same house again for years, or in the next life', () => {
    const life = buyer()
    const last = new Map<string, number>()
    const kinds = new Set<string>()
    let soon = 0, all = 0
    for (let turn = 0; turn < 30; turn++) for (const a of AGENTS) {
      life.turn = turn
      for (const l of homeListings(life, a.id)) {
        const key = lookKey(l)
        all++; kinds.add(l.typeId)
        if (turn - (last.get(key) ?? -99) < 6) soon++
        last.set(key, turn)
      }
    }
    expect(soon / all).toBeLessThan(0.05)
    expect(kinds.size).toBeGreaterThan(24)
    // A new life on the same phone is told what the last one saw
    const seen = [...last.keys()]
    const next = buyer({ seed: 77 })
    next.setup.homesSeen = seen.slice(-400)
    let again = 0, n = 0
    for (let turn = 0; turn < 3; turn++) for (const a of AGENTS) { next.turn = turn; for (const l of homeListings(next, a.id)) { n++; if (next.setup.homesSeen.includes(lookKey(l))) again++ } }
    expect(again / n).toBeLessThan(0.05)
  })
  it('price homes to fit the city', () => {
    const middle = (city: string) => {
      const all = Array.from({ length: 12 }, (_, turn) => { const life = buyer({ city }); life.turn = turn; return homeListings(life, 'family').filter(l => l.typeId === 'suburban').map(l => l.price) }).flat().sort((a, b) => a - b)
      return all[Math.floor(all.length / 2)]
    }
    expect(middle('san_francisco')).toBeGreaterThan(middle('denver') * 1.8)
    expect(middle('denver')).toBeGreaterThan(middle('toledo') * 2.2)
    expect(PICKABLE.length).toBe(10)
  })
  it('let you inspect and make one offer', () => {
    const life = buyer()
    const l = find(life, 'starter', x => !!x.real.issue)
    expect(inspectHome(life, l.id)).toBeNull()
    expect(homeReport(findHome(life, l.id)!).join(' ')).toContain('to fix')
    expect(haggleHome(life, l.id, 'polite')).toBeNull()
    expect(findHome(life, l.id)!.price).toBeLessThanOrEqual(l.price)
    expect(haggleHome(life, l.id, 'polite')).toMatch(/already/)
  })
})

describe('mortgages', () => {
  it('depend on income, credit and the down payment, and say why not', () => {
    const life = buyer()
    const l = find(life, 'family', x => x.price > 250000 && x.price < 320000)
    expect(homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live').approved).toBe(true)
    expect(homeQuote(life, l, 'loan', 0, 30, 'live').reason).toMatch(/down/)
    expect(homeQuote(life, l, 'loan', l.price * 0.1, 30, 'rent').reason).toMatch(/won't live in/)
    life.credit = 470
    expect(homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live').reason).toMatch(/credit/)
    life.credit = 740
    life.career.job!.pay = 30000
    expect(homeQuote(life, l, 'loan', l.price * 0.1, 30, 'live').reason).toMatch(/income/)
    life.career.job = null
    expect(homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live').reason).toMatch(/without an income/)
  })
  it('charge better credit less, and less down adds mortgage insurance', () => {
    const life = buyer()
    const l = find(life, 'family', x => x.price < 320000)
    const good = homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live')
    expect(homeQuote(life, l, 'loan', l.price * 0.05, 30, 'live').warnings.join(' ')).toMatch(/mortgage insurance/)
    life.credit = 610
    expect(homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live').rate).toBeGreaterThan(good.rate)
  })
  it('take the exact cash, and the net worth hit is only fees and the price you agreed to', () => {
    const life = buyer()
    const before = netWorth(life)
    const l = find(life, 'family', x => x.typeId === 'suburban' && x.price < 320000 && !x.real.issue)
    const q = homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live')
    expect(perform(life, { t: 'buyHome', listing: l.id, pay: 'loan', down: l.price * 0.2, years: 30, use: 'live' })).toBeNull()
    expect(life.money.cash).toBeCloseTo(200000 - q.upfront, 0)
    expect(life.housing).toBe('own')
    expect(netWorth(life)).toBeCloseTo(before - q.closing - l.price + life.homes[0].value, -1)
    expect(findHome(life, l.id)).toBeUndefined()
  })
  it('can be refinanced, and cash can come out up to a limit', () => {
    const life = buyer()
    const h = house(life)
    loanOf(life, h)!.rate = 0.11
    loanOf(life, h)!.payment *= 1.4
    const q = refiQuote(life, h, 30, 0)
    expect(q.approved).toBe(true)
    expect(q.monthly).toBeLessThan(q.before)
    expect(refiHome(life, h.id, 30, 0)).toBeNull()
    expect(loanOf(life, h)!.rate).toBeCloseTo(q.rate, 5)
    h.core *= 1.6
    h.value = Math.round(h.value * 1.6)
    const cash = life.money.cash
    const max = refiQuote(life, h, 30, 1e9)
    expect(refiHome(life, h.id, 30, 1e9)).toBeNull()
    expect(life.money.cash - cash).toBeCloseTo(max.maxOut, 0)
    expect(loanOf(life, h)!.balance).toBeLessThanOrEqual(h.value * HOMES.costs.cashOut + 1)
  })
})

describe('owning a home', () => {
  it('sets how many cars fit, and a garage bay adds one', () => {
    const life = buyer({ cash: 2000000 })
    const h = house(life, 'live', 'cash')
    const spots = garageSpots(life)
    expect(spots).toBe(h.garage + homeType(h.typeId).drive)
    if (h.garage < homeType(h.typeId).most) {
      expect(renovate(life, h.id, 'bay')).toBeNull()
      expect(garageSpots(life)).toBe(spots + 1)
    }
    for (let i = 0; i < 9; i++) life.garage.push(newCar(life, 'civic/lx/2019', {}))
    expect(inStorage(life)).toBe(9 - garageSpots(life))
    const mansion = find(life, 'luxury', x => x.typeId === 'mansion' && x.price < 1.8e6)
    life.money.cash = 4000000
    expect(buyHome(life, mansion.id, 'cash', 0, 0, 'live')).toBeNull()
    expect(garageSpots(life)).toBeGreaterThan(spots + 4)
    expect(life.homes.filter(x => x.use === 'live')).toHaveLength(1)
  })
  it('costs taxes, insurance and upkeep every year, and rent comes back on one you rent out', () => {
    const life = buyer({ cash: 700000 })
    const h = house(life, 'rent', 'cash')
    expect(life.housing).toBe('alone')
    const c = costsOf(life, h)
    expect(c.tax).toBeCloseTo(h.value * 0.01, -1)
    const year = homesYear(life)
    expect(year.rent).toBeGreaterThan(yearlyRent(h) * 0.3)
    expect(year.cost).toBeGreaterThan(3000)
    advanceYear(life)
    expect(life.money.sheet!.other).toBeGreaterThan(2000)
  })
  it('renovations pay back about what the published numbers say', () => {
    const life = buyer({ cash: 900000 })
    const h = house(life, 'live', 'cash')
    h.condition = 50
    h.value = Math.round(h.core * 0.885)
    const before = h.value
    const cash = life.money.cash
    expect(renovationsFor(h).length).toBeGreaterThan(5)
    expect(renovate(life, h.id, 'kitchen')).toBeNull()
    const cost = cash - life.money.cash
    expect((h.value - before) / cost).toBeGreaterThan(renovationById('kitchen').back - 0.05)
    expect(h.value - before).toBeLessThan(cost)
    expect(renovate(life, h.id, 'kitchen')).toMatch(/Done/)
    expect(UPGRADES.length).toBeGreaterThan(3)
  })
  it('selling pays the agents, the taxes and the bank first', () => {
    const life = buyer()
    const h = house(life)
    h.lived = 5
    h.boughtAge = life.age - 5
    const s = saleOf(life, h)
    expect(s.net).toBeCloseTo(s.price - s.fees - s.tax - s.owed, 0)
    const cash = life.money.cash
    expect(sellHome(life, h.id)).toBeNull()
    expect(life.money.cash).toBeCloseTo(cash + s.net, 0)
    expect(life.homes).toHaveLength(0)
    expect(life.money.loans.filter(l => l.kind === 'home')).toHaveLength(0)
    expect(life.housing).toBe('alone')
  })
  it('buying low and selling the same year does not print money', () => {
    const life = buyer({ cash: 9e6 })
    let made = 0
    for (let turn = 1; turn < 60; turn++) {
      life.turn = turn
      for (const l of homeListings(life, 'starter').filter(x => !x.real.issue).sort((a, b) => a.price / a.fair - b.price / b.fair).slice(0, 1)) {
        const cash = life.money.cash
        expect(buyHome(life, l.id, 'cash', 0, 0, 'empty')).toBeNull()
        expect(sellHome(life, life.homes[0].id)).toBeNull()
        made += life.money.cash - cash
      }
    }
    expect(made).toBeLessThan(0)
  })
  it('missed payments lead to a warning, then foreclosure', () => {
    const life = buyer()
    const h = house(life)
    life.career.job = null
    life.career.licenses = []
    life.people = []
    life.money.cash = 0
    life.credit = 480
    const years: string[] = []
    for (let i = 0; i < 6 && life.homes.length; i++) {
      life.money.card = 40000
      life.money.brokerage = 0
      life.career.job = null
      advanceYear(life)
      life.pending = []
      years.push(...life.log.filter(l => l.age === life.age).map(l => l.text))
    }
    expect(life.homes).toHaveLength(0)
    expect(years.join(' ')).toMatch(/foreclosure[\s\S]*foreclosed on/)
    expect(life.housing).not.toBe('own')
    expect(life.pastHomes[0].name).toBe(h.name)
    expect(life.money.loans.some(l => l.kind === 'home')).toBe(false)
  })
  it('a foreclosure with equity left gives the rest back', () => {
    const life = buyer({ cash: 900000 })
    const h = house(life, 'live', 'cash')
    const cash = life.money.cash
    foreclose(life, h, true)
    expect(life.money.cash).toBeCloseTo(cash + h.value * HOMES.costs.auction, 0)
  })
  it('can be lived in, rented out, left empty or given away', () => {
    const life = buyer({ cash: 900000 })
    const h = house(life, 'live', 'cash')
    expect(setUse(life, h.id, 'rent')).toBeNull()
    expect(life.housing).toBe('alone')
    expect(setUse(life, h.id, 'live')).toBeNull()
    expect(life.housing).toBe('own')
    expect(perform(life, { t: 'housing', value: 'roommates' })).toBeNull()
    expect(h.use).toBe('empty')
    expect(perform(life, { t: 'move', city: 'denver' })).toBeNull()
    expect(setUse(life, h.id, 'live')).toMatch(/Indianapolis/)
    const who = life.people.find(p => p.alive && p.age >= 18)!
    const rel = who.rel
    expect(giveHome(life, h.id, who.id)).toBeNull()
    expect(who.rel).toBeGreaterThan(rel)
    moveOut(life)
  })
})
