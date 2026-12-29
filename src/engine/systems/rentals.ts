// Where you live and what comes with it: the neighborhood, the trip to work, the building and who runs it.
import { RENTALS, cityById } from '../data'
import type { Home, Life, Place, Person } from '../types'
import { atLeast, judge, type Need, type Standing } from '../req'
import { hash, Rng, stream } from '../rng'
import { clamp, money, parentsOf, round, say } from '../util'
import { mateOf, spouseOf, spousePay } from './people'

const R = RENTALS
type Area = (typeof R.areas)[number]
const areaOf = (id: string) => R.areas.find(a => a.id === id)!
const word = (list: (string | number)[][], n: number) => String(list.find(([top]) => n < Number(top))![1])
export const safetyWord = (n: number) => word(R.words.safety, n)
export const conditionWord = (n: number) => word(R.words.condition, n)

/** A city has the same six neighborhoods for a whole life, so you learn your way around. */
export function hoods(life: Life, city = life.city): Record<string, string> {
  const rng = new Rng(hash(`${life.seed}|hoods|${city}`))
  const names = rng.shuffle([...R.hoods])
  return Object.fromEntries(R.areas.map((a, i) => [a.id, names[i]]))
}

export interface Rental extends Place { area: string; sizeName: string; areaWord: string; hints: string[] }
const cache = new Map<string, Rental[]>()
function make(life: Life, area: Area, size: (typeof R.sizes)[number], i: number, rng: Rng, plain = false): Rental {
  const city = cityById(life.city)
  const cheap = area.rent < 0.9
  const condition = plain ? 62 : clamp(rng.normal(cheap ? 50 : 72, 17), 12, 98)
  const landlord = plain ? 58 : clamp(rng.normal(cheap ? 46 : 62, 23), 6, 97)
  const p = R.pricing
  const rent = city.rent * area.rent * size.rent * (condition < 45 ? p.worn : condition > 82 ? p.nice : p.fine) * (landlord < 30 ? p.badLandlord : 1) * (1 + (plain ? 0 : rng.normal(0, p.noise)))
  const safety = Math.round(clamp(area.safety + (plain ? 0 : rng.range(-7, 7)), 5, 98))
  const commute = Math.max(5, Math.round(area.commute * R.commuteBySize[city.level] * (plain ? 1 : rng.range(0.85, 1.18))))
  const mates = size.mates
  const matesGood = rng.chance(0.55)
  const h = R.hints
  const hints = [
    ...(safety < 48 ? [rng.pick(h.unsafe)] : safety > 80 ? [rng.pick(h.safe)] : []), ...(commute > 46 ? [rng.pick(h.far)] : commute < 16 ? [rng.pick(h.close)] : []),
    ...(condition < 45 ? [rng.pick(h.worn)] : condition > 86 ? [rng.pick(h.nice)] : []), ...(landlord < 32 ? [rng.pick(h.badLandlord)] : landlord > 76 ? [rng.pick(h.goodLandlord)] : []), ...(mates > 1 ? [rng.pick(matesGood ? h.matesGood : h.mates)] : []),
  ]
  const hood = hoods(life)[area.id]
  return {
    id: `r${life.turn}-${i}`, kind: size.housing as 'alone', size: size.id, city: life.city, hood, rent: round(rent, 5), safety, commute, condition: Math.round(condition), landlord: Math.round(landlord), mates, since: life.age, deposit: 0,
    area: area.id, areaWord: area.word, sizeName: size.name, hints: hints.length ? hints : [area.line],
  }
}
/** What is for rent this year. The same life in the same year always sees the same places. */
export function rentals(life: Life): Rental[] {
  const key = `${life.seed}:${life.turn}:${life.city}`
  let all = cache.get(key)
  if (!all) {
    const rng = stream(life, 'rentals')
    // There is always a cheap room somewhere, and always something decent
    const [first, ...rest] = R.listing
    const picked = [first, ...rng.shuffle(rest).slice(0, R.shown - 1)]
    all = picked.map(([a, s], i) => make(life, areaOf(a), R.sizes.find(x => x.id === s)!, i, rng)).sort((a, b) => a.rent - b.rent)
    if (cache.size > 30) cache.clear()
    cache.set(key, all)
  }
  return all
}

export const moveInCost = (life: Life, r: Pick<Place, 'rent'>) => Math.round(r.rent * ('voucher' in life.memory.flags ? 0 : 1 + R.rules.deposit))
const cosigner = (life: Life): Person | undefined => (['working', 'middle', 'upper', 'rich'].includes(life.wealth) ? parentsOf(life).find(p => p.rel >= R.rules.cosign) : undefined)
/** What the person with the keys asks for. */
export function rentalStanding(life: Life, r: Rental): Standing {
  const cost = moveInCost(life, r)
  const needs: Need[] = [atLeast('Move-in money', cost, life.money.cash, 0, money, 'First month and a deposit')]
  const income = ((life.career.job?.pay ?? 0) + spousePay(life) + (life.money.sheet?.other ?? 0)) / 12
  const saved = life.money.cash + life.money.brokerage >= r.rent * 12
  const helper = cosigner(life)
  if (r.kind === 'alone' && !saved && !helper) needs.push(atLeast('Monthly income', r.rent * R.rules.incomeTimes, income, 0, money, 'Landlords want to see it, or a parent who signs with you'))
  return judge(needs)
}
export function rent(life: Life, id: string): string | null {
  const r = rentals(life).find(x => x.id === id)
  if (!r) return 'That one is gone.'
  if (life.age < 18) return 'You have to be 18 to sign a lease.'
  if (life.housing === 'barracks') return 'Your housing comes with the uniform.'
  if (life.housing === 'campus' && life.edu.current) return 'Your room on campus is already paid for.'
  if (life.place?.id === r.id) return 'You already live there.'
  const s = rentalStanding(life, r)
  if (s.status === 'no' || s.needs.some(n => !n.ok)) {
    const miss = s.needs.find(n => !n.ok)!
    say(life, 'bad', `You applied for the ${short(r)} in ${r.hood}. They wanted ${miss.need} ${miss.label === 'Move-in money' ? 'up front' : 'a month coming in'}, and you have ${miss.have}.`)
    return null
  }
  sign(life, r)
  return null
}
/** The nicest place of a kind that would take you, without spending the last dollar on it. */
export function rentAny(life: Life, kind: 'roommates' | 'alone'): string | null {
  const all = rentals(life).filter(r => r.kind === kind)
  const ok = all.filter(r => rentalStanding(life, r).status === 'ready')
  const income = (life.career.job?.pay ?? 0) + spousePay(life)
  const best = [...ok].sort((a, b) => score(b, income) - score(a, income))[0] ?? all[0]
  return best ? rent(life, best.id) : 'Nothing like that is for rent this year.'
}
const score = (r: Rental, income: number) => r.safety * 0.5 + r.condition * 0.3 + r.landlord * 0.2 - r.commute * 0.6 - ((r.rent * 12) / Math.max(18000, income)) * 160
export const short = (r: Pick<Place, 'size'>) => ({ room: 'room', share: 'shared two-bedroom', studio: 'studio', one: 'one-bedroom', two: 'two-bedroom' })[r.size] ?? 'place'
function sign(life: Life, r: Rental) {
  const was = life.housing
  const cost = moveInCost(life, r)
  const back = leaveRental(life)
  life.money.cash += back - cost
  for (const h of life.homes) if (h.use === 'live') h.use = 'empty'
  life.housing = r.kind
  life.place = { ...bare(r), since: life.age, deposit: Math.max(0, cost - r.rent) }
  const free = 'voucher' in life.memory.flags
  delete life.memory.flags.voucher
  const home = was === 'homeless' || was === 'couch'
  say(life, home ? 'good' : 'home', `${home ? 'You have a key again. ' : ''}You moved into a ${short(r)} in ${r.hood} for ${money(r.rent)} a month.${free ? ' The housing program paid the deposit.' : ''}${back > 0 ? ` You got ${money(back)} of your old deposit back.` : ''}`)
}
/** The part of a listing that comes home with you. */
export const bare = (r: Rental): Place => ({ id: r.id, kind: r.kind, size: r.size, city: r.city, hood: r.hood, rent: r.rent, safety: r.safety, commute: r.commute, condition: r.condition, landlord: r.landlord, mates: r.mates, since: r.since, deposit: 0 })
/** Leaves the place you rent. Good landlords give deposits back. */
export function leaveRental(life: Life): number {
  const p = life.place
  life.place = null
  if (!p?.deposit) return 0
  return p.landlord < 30 ? 0 : Math.round(p.deposit * (p.landlord < 50 ? 0.5 : 1))
}

/** An average place of this kind, for the times nobody stops to choose. */
function plainPlace(life: Life, kind: 'roommates' | 'alone'): Place {
  const rng = stream(life, 'plainplace')
  return bare(make(life, areaOf('middle'), R.sizes.find(s => s.id === (kind === 'alone' ? 'one' : 'share'))!, 99, rng, true))
}
/** Keeps the place in step with where you live, however you got there. */
export function fixPlace(life: Life) {
  const h = life.housing
  if (h === 'roommates' || h === 'alone') {
    if (!life.place || life.place.kind !== h || life.place.city !== life.city) {
      life.money.cash += leaveRental(life)
      life.place = plainPlace(life, h)
    }
  } else if (h === 'couch' || h === 'homeless') {
    if (life.place && (life.place.kind !== h)) life.money.cash += leaveRental(life)
  } else if (life.place) life.money.cash += leaveRental(life)
  // Home ownership, base and campus settle anything that was hanging over you
  if (h !== 'parents' && life.nest && life.nest.stage !== 'gone') life.nest = { ...life.nest, stage: 'gone', due: null, rent: 0 }
  if (h !== 'homeless') delete life.memory.flags.homeless_since
}
export function sleepAt(life: Life, where: 'shelter' | 'car' | 'couch', who?: string) {
  life.money.cash += leaveRental(life)
  for (const h of life.homes) if (h.use === 'live') h.use = 'empty'
  const o = R.other[where]
  life.housing = where === 'couch' ? 'couch' : 'homeless'
  life.place = { id: where, kind: life.housing, size: where, city: life.city, hood: hoods(life)[where === 'couch' ? 'middle' : where === 'car' ? 'edge' : 'rough'], rent: 0, safety: o.safety, commute: o.commute, condition: o.condition, landlord: o.landlord, mates: 0, since: life.age, deposit: 0, ...(who ? { who } : {}) }
  if (life.housing === 'homeless') life.memory.flags.homeless_since ??= life.turn
}

export interface Where { hood: string; safety: number; commute: number; condition: number; landlord: number }
/** A house you own sits somewhere too. Worked out from its name, so the listing and the house agree. */
export function ownedSpot(life: Life, h: Pick<Home, 'name' | 'typeId' | 'city'>): Where {
  const rng = new Rng(hash(`${life.seed}|spot|${h.city}|${h.name}|${h.typeId}`))
  const k = Object.values(R.owned).find(g => g.types.includes(h.typeId as never)) ?? R.owned.family
  const t = rng.next()
  const safety = Math.round(k.safety[0] + (k.safety[1] - k.safety[0]) * rng.next())
  return { hood: '', safety, commute: Math.round((k.commute[0] + (k.commute[1] - k.commute[0]) * t) * R.commuteBySize[cityById(h.city).level]), condition: 70, landlord: 60 }
}
/** Neighborhood, trip to work, building and landlord, wherever you sleep. */
export function where(life: Life): Where {
  if (life.housing === 'own') {
    const h = life.homes.find(x => x.use === 'live')
    if (h) return { ...ownedSpot(life, h), condition: h.condition }
  }
  if (life.place) return life.place
  const o = R.other[life.housing as 'parents'] ?? R.other.parents
  return { hood: '', ...o }
}
/** Minutes each way, if there is anywhere to go. */
export const commute = (life: Life) => (life.career.job && !life.edu.current && !life.career.job.careerId.startsWith('military') ? where(life).commute : 0)
/** Hours a week the trip to work eats beyond a normal one. */
export const commuteHours = (life: Life) => Math.max(0, Math.round((commute(life) - R.effects.commuteFrom) / R.effects.hoursPer))
const over = (life: Life) => Math.max(0, commute(life) - R.effects.commuteFrom)

/** What where you live does to a year: stress, mood, health, work and the person you share it with. */
export function placeMood(life: Life) {
  const e = R.effects
  const w = where(life)
  const minor = life.age < 18
  const special = life.housing === 'homeless' ? e.homeless : life.housing === 'couch' ? e.couch : null
  const fear = minor || life.housing === 'own' ? 0 : Math.max(0, e.safetyFrom - w.safety) * e.fear
  const shabby = minor || !life.place ? 0 : (w.condition - 62) * e.comfort
  return {
    stress: over(life) * e.stress + fear + (special?.stress ?? 0), happy: -over(life) * e.happy - fear * 0.6 + shabby + (special?.happy ?? 0), health: (special?.health ?? 0) - (life.place && w.condition < 35 ? 0.5 : 0),
    perf: (special?.perf ?? 0) - over(life) * 0.04, partner: -over(life) * e.partner + (special ? -2 : 0), rel: special?.rel ?? 0,
  }
}
/** How much likelier a car is to go missing where you park it. */
export const theftOdds = (life: Life) => { const s = where(life).safety; return s >= 60 ? R.effects.theftSafe + ((100 - s) / 40) * (1 - R.effects.theftSafe) : 1 + ((60 - s) / 40) * (R.effects.theftRough - 1) }
/** Your share of the rent this month. */
export function monthlyRent(life: Life): number {
  const p = life.place
  if (!p) return 0
  // Living together before a wedding means each of you pays half. After one it all comes out of the same account
  return p.rent * (life.love.together && !spouseOf(life) && mateOf(life) && p.kind === 'alone' ? 0.5 : 1)
}
