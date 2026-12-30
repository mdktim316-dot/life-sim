// Every way to sort or filter a list, kept away from the pages so each one can be tested to really change something.
import { LADDERS, LOANS, PICKABLE, TAXES, carModel, type City } from '../engine/data'
import { chanceAt, internBoard, type InternSpot } from '../engine/systems/intern'
import { dealWord, type Listing } from '../engine/systems/dealers'
import { homeDeal, homeQuote, type HomeListing } from '../engine/systems/homes'
import type { Life, Opening } from '../engine/types'
import type { Standing } from '../engine/req'

/** value says what a list goes by, highest first. A tie falls to the next one. */
export interface Way<T> { label: string; value?: ((x: T) => number)[] }
export const sortBy = <T,>(list: T[], way: Way<T>): T[] => (way.value ? [...list].sort((a, b) => way.value!.reduce((d, v) => d || v(b) - v(a), 0)) : list)
/** One short line for when a new sort leaves the list as it was. */
export function whySame<T extends { id: string }>(list: T[], now: Way<T>, before?: Way<T>): string {
  if (!before || before === now) return ''
  if (list.length < 2) return list.length ? 'There is only one here, so there is nothing to sort.' : ''
  const [a, b] = [sortBy(list, now), sortBy(list, before)]
  if (a.some((x, i) => x.id !== b[i].id)) return ''
  const first = now.value?.[0]
  return first && list.every(x => first(x) === first(list[0])) ? `Every one here is even on ${now.label.toLowerCase()}, so the order stays the same.` : `${now.label} and ${before.label.toLowerCase()} give the same order here.`
}

export type InternSort = 'fit' | 'chance' | 'pay'
export const internWays = (life: Life): Record<InternSort, Way<InternSpot>> => {
  const chance = (s: InternSpot) => chanceAt(life, s.t)
  return {
    fit: { label: 'Best fit', value: [s => ({ best: 2, near: 1, open: 0 })[s.fit], s => chance(s).odds, s => s.pay] },
    chance: { label: 'Best chance', value: [s => chance(s).odds, s => chance(s).room] },
    pay: { label: 'Best pay', value: [s => s.pay, s => chance(s).odds] },
  }
}
export const internList = (life: Life) => Object.values(internBoard(life)).flat()

export type HomeSort = 'agent' | 'low' | 'high' | 'deal' | 'size' | 'garage' | 'new'
export const HOME_WAYS: Record<HomeSort, Way<HomeListing>> = {
  agent: { label: "Agent's pick" }, low: { label: 'Lowest price', value: [l => -l.price] }, high: { label: 'Highest price', value: [l => l.price] },
  deal: { label: 'Best deal', value: [l => homeDeal(l).off / l.price] }, size: { label: 'Biggest', value: [l => l.size] }, garage: { label: 'Most garage', value: [l => l.garage, l => -l.price] }, new: { label: 'Newest', value: [l => -l.age] },
}
/** any, can for what you could buy today, or a top price. */
export function homesThatFit(life: Life, all: HomeListing[], cap: string, area: string) {
  const can = (l: HomeListing) => homeQuote(life, l, 'loan', Math.max(l.price * 0.2, 0), 30, 'live').approved || homeQuote(life, l, 'loan', l.price * 0.04, 30, 'live').approved || homeQuote(life, l, 'cash', 0, 0, 'live').approved
  return all.filter(l => (area === 'any' || l.hood === area) && (cap === 'any' ? true : cap === 'can' ? can(l) : l.price <= Number(cap)))
}

export type CarSort = 'lot' | 'low' | 'high' | 'deal' | 'miles' | 'new' | 'power'
export const CAR_WAYS: Record<CarSort, Way<Listing>> = {
  lot: { label: 'As parked' }, low: { label: 'Lowest price', value: [l => -l.price] }, high: { label: 'Highest price', value: [l => l.price] }, deal: { label: 'Best deal', value: [l => dealWord(l).off / l.price] },
  miles: { label: 'Fewest miles', value: [l => -l.miles] }, new: { label: 'Newest', value: [l => l.year, l => -l.miles] }, power: { label: 'Most power', value: [l => carModel(l.modelId).hp] },
}
export const carsThatFit = (life: Life, all: Listing[], cap: string) => {
  const most = cap === 'any' ? Infinity : cap === 'cash' ? life.money.cash / (1 + LOANS.autoRules.salesTax) : Number(cap)
  return all.filter(l => l.price <= most)
}

export const cityRate = (c: City) => (TAXES.cities as Record<string, { rate: number }>)[c.id]?.rate ?? 0
export const cityTax = (c: City) => (TAXES.states as unknown as Record<string, { rate: number }>)[c.state].rate + cityRate(c)
export const CITY_WAYS = {
  tier: { label: 'Cost', value: [(c: City) => -c.index] }, rent: { label: 'Rent', value: [(c: City) => -c.rent] }, home: { label: 'Home prices', value: [(c: City) => -c.home] },
  tax: { label: 'Taxes', value: [(c: City) => -cityTax(c)] }, pay: { label: 'Pay', value: [(c: City) => c.pay] },
} satisfies Record<string, Way<City>>
export const citiesBy = (way: keyof typeof CITY_WAYS) => sortBy(PICKABLE, CITY_WAYS[way])

export const jobsThatFit = <T extends { o: Opening; s: Standing }>(all: T[], f: { ok: boolean; field: string; pay: number }) => all.filter(({ o, s }) => (!f.ok || s.status !== 'no') && (!f.field || LADDERS[o.careerId].field === f.field) && o.pay >= f.pay)
