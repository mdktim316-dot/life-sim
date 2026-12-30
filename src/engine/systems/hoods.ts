// The neighborhoods of a city: what they cost, how safe they are, and how they change over a life.
import { HOMES, HOODS, cityById, type HomeType } from '../data'
import type { Life } from '../types'
import { Rng, hash, stream } from '../rng'
import { charge } from './wallet'
import { because, bump, clamp, money, round, say, tell } from '../util'

export type Tier = 'cheap' | 'middle' | 'high'
export interface Hood {
  id: string; name: string; tier: Tier; out: boolean; rent: number; home: number; kinds: string[]; minutes: number; schools: number; safety: number; line: string; up?: string
  /** Violent crimes per 100,000 people a year. Missing means the city has no number of its own either. */
  crime?: { rate: number; year: number; source: string }
  /** The number is for this place, not for the whole city. */
  sure: boolean
}
type Row = { id: string; name: string; tier: string; out?: boolean; rent: number; home: number; kinds: string[]; commute: { minutes: number }; schools: { level: number }; crime?: { rate: number; year: number; source: string }; line: string; up?: string }
const CITIES = HOODS.cities as unknown as Record<string, { crime: { rate: number; year: number; source: string }; hoods: Row[] }>
export const scoreOf = (rate: number) => Math.round(100 * Math.exp(-rate / HOODS.safety.per))

const known = new Map<string, Hood[]>()
/** Every neighborhood you can pick in a city. A city from an old save has six plain ones without names. */
export function hoodsIn(city: string): Hood[] {
  let list = known.get(city)
  if (!list) {
    const c = CITIES[city]
    const at = cityById(city)
    list = c ? c.hoods.map(h => {
      const crime = h.crime ?? c.crime
      return { id: h.id, name: h.name, tier: h.tier as Tier, out: !!h.out, rent: h.rent, home: h.home, kinds: h.kinds, minutes: h.commute.minutes, schools: h.schools.level, safety: scoreOf(crime.rate), line: h.line, ...(h.up ? { up: h.up } : {}), crime: { rate: crime.rate, year: crime.year, source: crime.source }, sure: !!h.crime }
    }) : HOODS.generic.map(g => ({ id: g.id, name: g.name, tier: g.tier as Tier, out: false, rent: at.rent * g.rent, home: at.home * g.home, kinds: g.kinds, minutes: Math.round(g.commute), schools: g.schools, safety: g.safety, line: g.line, ...(g.up ? { up: g.up } : {}), sure: false }))
    known.set(city, list)
  }
  return list
}
export const hoodOf = (city: string, name?: string | null) => hoodsIn(city).find(h => h.name === name || h.id === name)
export const outsideOf = (city: string) => HOODS.outside.name.replace('{city}', cityById(city).name)
export const schoolWord = (n: number) => HOODS.schools[clamp(Math.round(n), 1, 5) - 1]
export const kindWords = (h: Hood) => h.kinds.map(k => HOODS.kinds[k as 'flats'].word)
export const allows = (h: Hood, type: string) => h.kinds.some(k => (HOODS.kinds[k as 'flats'].types as string[]).includes(type))
/** Somewhere to rent an apartment, not only a room or a house. */
export const hasFlats = (h: Hood) => h.kinds.some(k => HOODS.rentFrom.includes(k))

// ---- Change over a life ----
interface Turn { way: 1 | -1; start: number; years: number; size: number }
const turnsOf = (life: Life, city: string, h: Hood): Turn[] => {
  const D = HOODS.drift
  const rng = new Rng(hash(`${life.seed}|drift|${city}|${h.id}`))
  return D.starts.flatMap(([from, to]) => {
    const roll = rng.next()
    const [start, years, size] = [rng.int(from, to), rng.int(D.years[0], D.years[1]), rng.range(0.5, 1)]
    const odds = D.odds[h.tier]
    const way: Turn['way'] | 0 = roll < odds.up ? 1 : roll > 1 - odds.down ? -1 : 0
    return way ? [{ way, start, years, size }] : []
  })
}
const smooth = (t: number) => { const x = clamp(t, 0, 1); return x * x * (3 - 2 * x) }
export interface Drift { safety: number; price: number; way: 'up' | 'down' | null }
/** How far a neighborhood has moved from where it started. Worked out from the seed, so nothing has to be saved. */
export function driftOf(life: Life, city: string, h: Hood | undefined, turn = life.turn): Drift {
  if (!h) return { safety: 0, price: 1, way: null }
  const D = HOODS.drift
  let moved = 0
  let way: Drift['way'] = null
  for (const t of turnsOf(life, city, h)) {
    moved += t.way * t.size * smooth((turn - t.start) / t.years)
    if (turn > t.start && turn < t.start + t.years) way = t.way > 0 ? 'up' : 'down'
  }
  return { safety: moved * D.safety[h.tier], price: 1 + moved * D.price[h.tier], way }
}
/** A neighborhood the way it is this year. */
export function hoodNow(life: Life, city: string, h: Hood): Hood & { way: Drift['way'] } {
  const d = driftOf(life, city, h)
  return { ...h, safety: Math.round(clamp(h.safety + d.safety, 4, 98)), rent: round(h.rent * d.price, 5), home: round(h.home * d.price * life.world.homes, 1000), way: d.way }
}
/** What this year did to prices on your street. */
export const yearMove = (life: Life, city: string, hood?: string) => { const h = hoodOf(city, hood); return h ? driftOf(life, city, h).price / driftOf(life, city, h, life.turn - 1).price : 1 }

// ---- Homes ----
/** Where a kind of home would really stand. Cabins, lake houses and horse ranches are out past the last suburb. */
export function homeHood(city: string, type: HomeType, rng: Rng): Hood | null {
  const fits = hoodsIn(city).filter(h => allows(h, type.id))
  return fits.length ? rng.pick(fits) : null
}
/** How much the address moves the price. The biggest houses cost about the same on any street that has them. */
export function addressFactor(city: string, h: Hood | null, type: HomeType, price = 1): number {
  if (!h) return 1
  const pull = ['modest', 'nice'].includes(type.area) ? HOODS.pull.home : HOODS.pull.top
  return Math.pow(clamp(h.home / cityById(city).home, 0.2, 12), pull) * price
}
/** The listing's own area factor, for the types that have no neighborhood in town. */
export const areaOf = (type: HomeType) => (HOMES.areas as unknown as Record<string, { factor: number[]; names: string[] }>)[type.area]

// ---- Where a family lives ----
/** The neighborhood you were born in. Family money decides which kind it is. */
export function birthHood(life: Life): Hood {
  const tiers = HOODS.born[life.setup.wealth] as string[]
  const rng = new Rng(hash(`${life.seed}|born|${life.setup.city}`))
  const fits = hoodsIn(life.setup.city).filter(h => tiers.includes(h.tier))
  return rng.pick(fits.length ? fits : hoodsIn(life.setup.city))
}
/** The real neighborhood closest to a made-up one: about as safe, about as dear, about as far. */
export function closestHood(city: string, was: { safety?: number; rent?: number; commute?: number; home?: number }, type?: string): Hood {
  const fits = type ? hoodsIn(city).filter(h => allows(h, type)) : hoodsIn(city)
  const list = fits.length ? fits : hoodsIn(city)
  const miss = (h: Hood) => (was.safety === undefined ? 0 : Math.abs(h.safety - was.safety) / 40) + (was.rent ? Math.abs(Math.log(h.rent / was.rent)) : 0) + (was.home ? Math.abs(Math.log(h.home / Math.max(1, was.home))) : 0) + (was.commute === undefined ? 0 : Math.abs(h.minutes - was.commute) / 60)
  return [...list].sort((a, b) => miss(a) - miss(b))[0]
}

/** Where a home from an older save stands now: a street with homes like it, at about the same price. */
export function hoodForHome(h: { typeId: string; city: string; value: number }): string {
  return hoodsIn(h.city).some(x => allows(x, h.typeId)) ? closestHood(h.city, { home: h.value }, h.typeId).name : outsideOf(h.city)
}

// ---- Trouble ----
const steep = (safety: number) => { const s = HOODS.risk.steep; return clamp(Math.exp((s.middle - safety) / s.per), s.least, s.most) }
/** Odds in one year, from the published national numbers and how rough the block is. */
export const breakinOdds = (safety: number) => HOODS.risk.breakin.odds * steep(safety)
export const muggingOdds = (safety: number) => HOODS.risk.mugging.odds * steep(safety)
/** Insurers price by address. Compared with the rest of the same city, because the city already has its own number. */
export function addressInsurance(city: string, safety: number): number {
  const I = HOODS.insurance
  const c = CITIES[city]
  const usual = c ? scoreOf(c.crime.rate) : 60
  return clamp(1 + (usual - safety) * I.per, I.least, I.most)
}
/** One year on your block: the neighborhood moves, and sometimes somebody gets in. */
export function hoodYear(life: Life, spot: { hood: string; safety: number }) {
  const h = hoodOf(life.city, spot.hood)
  const p = life.place
  if (p && h && hoodOf(p.city, p.hood)) {
    const [now, then] = [driftOf(life, p.city, h), driftOf(life, p.city, h, life.turn - 1)]
    p.safety = Math.round(clamp(p.safety + now.safety - then.safety, 5, 98) * 10) / 10
    if (p.rent > 0) p.rent = Math.round(p.rent * now.price / then.price)
  }
  if (life.age < 18 || !spot.hood) return
  const rng = stream(life, 'block')
  // A few years in, you can see which way it is going
  const turning = h && turnsOf(life, life.city, h).find(t => life.turn === t.start + Math.round(t.years * 0.4))
  if (turning) say(life, 'home', rng.pick(HOODS.drift[turning.way > 0 ? 'up' : 'down']).replaceAll('{hood}', spot.hood))
  const L = HOODS.risk.loss
  const own = life.housing === 'own'
  if ((own || life.housing === 'alone' || life.housing === 'roommates') && rng.chance(breakinOdds(spot.safety))) {
    const loss = round(rng.range(L.breakin[0], L.breakin[1]) * (own ? 1.4 : 1), 50)
    const covered = own || rng.chance(L.renters)
    const paid = covered ? Math.min(loss, L.deductible) : loss
    tell(life, 3, 'bad', rng.pick(HOODS.lines.breakin).replaceAll('{hood}', spot.hood).replace('{loss}', money(loss)) + (paid < loss ? HOODS.lines.insured.replace('{paid}', money(paid)) : ''))
    if (spot.safety < 48) because(life, `break-ins are common in ${spot.hood}`)
    charge(life, paid)
    bump(life, 'stress', 6)
    bump(life, 'happiness', -4)
  } else if (rng.chance(muggingOdds(spot.safety))) {
    const loss = round(rng.range(L.mugging[0], L.mugging[1]), 10)
    tell(life, 3, 'bad', rng.pick(HOODS.lines.mugging).replaceAll('{hood}', spot.hood).replace('{loss}', money(loss)))
    if (spot.safety < 48) because(life, `you live on a rough block in ${spot.hood}`)
    charge(life, loss)
    bump(life, 'stress', 6)
    bump(life, 'happiness', -4)
    bump(life, 'health', -1)
  }
}
