import { expect, test } from 'vitest'
import { newLife, randomSetup } from '../src/engine'
import { CITIES, HOMES } from '../src/engine/data'
import type { Home, HomeUse, Life } from '../src/engine'
import { economyYear, usualHomes } from '../src/engine/systems/economy'
import { laterWorld } from '../src/engine/heir'
import { gainOf, homeListings, homeQuote, homeValue, homesYear, reappraise, saleOf, yearlyRent } from '../src/engine/systems/homes'

const towns = CITIES.filter(c => c.home)
const mean = (l: number[]) => l.reduce((a, b) => a + b, 0) / l.length
const share = (l: number[], f: (n: number) => boolean) => l.filter(f).length / l.length
const house = (l: Life, core: number, care: Home['care'] = 'full', use: HomeUse = 'live', id = 'h'): Home => {
  const h: Home = { id, typeId: 'colonial', name: 'Test house', hood: '', city: l.city, color: '#fff', look: [0, 0, 0, 0, 0], beds: 3, baths: 2, size: 1800, age: 12, garage: 2, condition: 80, core, extra: 0, value: 0, issue: null, issueCost: 0, boughtAge: l.age, paid: 0, put: 0, lived: 0, loanId: null, care, use, work: {}, history: [] }
  h.value = h.paid = homeValue(h)
  return h
}
/** A life at an age, in a city, with only the economy lived through. */
const at = (i: number, age: number, city = towns[i % towns.length].id) => {
  const l = newLife(randomSetup(i + 1), i + 1)
  l.city = city
  for (let y = 0; y < age; y++) { l.turn++; economyYear(l) }
  l.age = age
  l.housing = 'own'
  return l
}
const live = (l: Life, years: number) => { for (let y = 0; y < years; y++) { l.turn++; l.age++; economyYear(l); homesYear(l) } }
const grow = (n: number, years: number, core = 400000, care: Home['care'] = 'full', city?: string) => Array.from({ length: n }, (_, i) => {
  const l = at(i, 30, city)
  l.homes = [house(l, core, care)]
  live(l, years)
  return gainOf(l, l.homes[0]).yearly
})

test('a well-kept home grows about 2.75% a year, and a neglected one does not', () => {
  const kept = grow(150, 20)
  expect(mean(kept)).toBeGreaterThan(0.023)
  expect(mean(kept)).toBeLessThan(0.032)
  expect(share(kept, g => g > 0.0275)).toBeGreaterThan(0.25)
  expect(share(grow(150, 10), g => g < 0)).toBeGreaterThan(0.01)
  expect(mean(grow(80, 20, 400000, 'basic'))).toBeLessThan(mean(kept) - 0.008)
  expect(mean(grow(80, 20, 400000, 'skip'))).toBeLessThan(0.002)
}, 30000)

test('a $6.9 million home is worth around $12 million after 20 average years, and swings more than a small one', () => {
  const big = grow(150, 20, 6.9e6)
  const worth = 6.9 * Math.pow(1 + mean(big), 20)
  expect(worth).toBeGreaterThan(10.3)
  expect(worth).toBeLessThan(13.5)
  const spread = (l: number[]) => Math.sqrt(mean(l.map(x => (x - mean(l)) ** 2)))
  expect(spread(grow(80, 5, 6.9e6))).toBeGreaterThan(spread(grow(80, 5, 200000)) * 1.15)
}, 30000)

test('some cities run ahead of others', () => {
  expect(mean(grow(60, 20, 400000, 'full', 'miami'))).toBeGreaterThan(mean(grow(60, 20, 400000, 'full', 'cleveland')) + 0.004)
}, 30000)

test('prices for everyone rise about 1.25% a year, with real drops, and never hit a ceiling', () => {
  const ends: number[] = []
  const years: number[] = []
  let stuck = 0
  for (let i = 0; i < 60; i++) {
    const l = newLife(randomSetup(i + 1), i + 1)
    for (let y = 0; y < 90; y++) {
      const was = l.world.homes
      l.turn++
      economyYear(l)
      years.push(l.world.homes / was - 1)
      if (l.world.homes >= usualHomes(l.world, l.turn) * HOMES.market.band[1] - 1e-9) stuck++
    }
    ends.push(l.world.homes)
  }
  expect(Math.pow(mean(ends), 1 / 90) - 1).toBeGreaterThan(0.009)
  expect(Math.pow(mean(ends), 1 / 90) - 1).toBeLessThan(0.016)
  expect(Math.max(...ends)).toBeGreaterThan(2.4)
  expect(stuck / years.length).toBeLessThan(0.01)
  expect(share(years, y => y < -0.05)).toBeGreaterThan(0.05)
  expect(share(years, y => Math.abs(y) < 0.01)).toBeGreaterThan(0.08)
  expect(share(years, y => y > 0.05)).toBeGreaterThan(0.1)
})

test('a normal family can still buy a starter home late in a long life', () => {
  let ok = 0
  const n = 40
  for (let i = 0; i < n; i++) {
    const l = at(i, 65)
    l.credit = 700
    l.money.cash = 45000
    l.career.job = { careerId: 'office', level: 2, title: 'Office manager', employer: 'Test', pay: 72000, city: l.city, yearsAtLevel: 1 } as unknown as Life['career']['job']
    if (homeListings(l, 'starter').some(h => h.beds >= 2 && homeQuote(l, h, 'loan', Math.min(35000, h.price * 0.1), 30, 'live').approved)) ok++
  }
  expect(ok / n).toBeGreaterThan(0.6)
})

test('stocks usually beat one home and beat five rentals over a long life', () => {
  let one = 0
  let five = 0
  const n = 80
  for (let i = 0; i < n; i++) {
    const a = at(i, 30)
    const b = structuredClone(a)
    a.homes = [house(a, 400000)]
    b.homes = [0, 1, 2, 3, 4].map(k => house(b, 300000, 'full', 'rent', `r${k}`))
    const paid = b.homes.reduce((s, h) => s + h.value, 0)
    let [stock, own, rentals] = [1, 0, 0]
    const start = a.homes[0].value
    for (let y = 0; y < 35; y++) {
      for (const l of [a, b]) { l.turn++; l.age++; economyYear(l) }
      const grew = 1 + a.world.stock
      const saved = yearlyRent(a.homes[0]) - homesYear(a).cost // the rent you never pay, less what it costs to keep
      const got = homesYear(b)
      own = own * grew + saved
      rentals = rentals * grew + (got.rent - got.cost) * 0.78
      stock *= grew
    }
    if (stock > (saleOf(a, a.homes[0]).net + own) / start) one++
    if (stock > (b.homes.reduce((s, h) => s + saleOf(b, h).net, 0) + rentals) / paid) five++
  }
  expect(one / n).toBeGreaterThan(0.55)
  expect(five / n).toBeGreaterThan(0.7)
}, 30000)

test('rent follows the market, and costs follow the value', () => {
  const l = at(3, 30)
  l.homes = [house(l, 400000, 'full', 'rent')]
  const before = yearlyRent(l.homes[0])
  live(l, 25)
  const h = l.homes[0]
  expect(h.market!).toBeLessThan(h.core)
  expect(yearlyRent(h)).toBeLessThan(yearlyRent({ city: h.city, value: h.value, condition: h.condition }))
  expect(yearlyRent(h) / before).toBeLessThan(h.value / h.paid + 0.3)
})

test('the page gets a value for every year', () => {
  const l = at(5, 30)
  l.homes = [house(l, 400000)]
  live(l, 12)
  expect(l.homes[0].values!.map(v => v[0])).toEqual(Array.from({ length: 13 }, (_, i) => 30 + i))
  expect(l.homes[0].values!.at(-1)![1]).toBeCloseTo(l.homes[0].value, -3)
})

test('a home owned for years is appraised again, more for a longer time', () => {
  const l = at(2, 60)
  const [old, late] = [{ ...house(l, 6.9e6), boughtAge: 40 }, { ...house(l, 6.9e6), boughtAge: 60 }]
  expect(reappraise(l, late)).toBe(0)
  expect(reappraise(l, old)).toBeGreaterThan(4e6)
  expect(old.values).toHaveLength(2)
})

test('playing on as a kid starts from a price level a family can still reach', () => {
  const parent = at(7, 60)
  parent.world.homes = usualHomes(parent.world, parent.turn) * 1.1
  const world = laterWorld(parent, 30)
  expect(world.homes).toBeCloseTo(1.1 * Math.pow(1 + HOMES.market.trend, 30), 5)
  expect(world.homesFrom).toBeUndefined()
})
