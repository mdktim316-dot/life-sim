// Dealer lots. Stock is worked out from the life's seed and the year, so it is never saved. Only what you did there is.
import { photoOf } from '../photos'
import { CATALOG, NEWEST, accidentFactor, carId, catalogRow, conditionFactor, fairPrice, isLux, kindOf, milesFactor, normalMiles, slug, trimFits, trimPrice, type CatalogRow, type Trim } from '../catalog'
import { DEALERS, DEALING, carModel, dealerById, dealerName, paintsFor, type Dealer, type DealerId, type Stock } from '../data'
import type { Life, LotState } from '../types'
import { hash, stream, type Rng } from '../rng'
import { clamp, money, round, say } from '../util'
import { charge } from './wallet'

export interface Listing {
  id: string; dealer: DealerId; modelId: string; name: string; make: string; year: number; trim: string; color: string; miles: number; isNew: boolean; certified: boolean
  /** What the listing says. */
  condition: number; accidents: number
  /** What is true. Only an inspection shows it before you buy. */
  real: { condition: number; accidents: number; issue: string | null; cost: number }
  price: number; asking: number; story: string; owners: number; inspected: boolean; haggled: boolean; fair: number
}
/** Fast cars come in any color. Most people buy everything else in white, gray, silver or black. */
const isPlain = (hex: string) => { const c = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16)); return Math.max(...c) - Math.min(...c) < 26 }
export function factoryColors(modelId: string, loud: boolean): string[] {
  const photo = photoOf(modelId)
  if (photo) return [photo.paint]
  const all = paintsFor(modelId)
  return all.concat(loud ? [] : all.filter(p => isPlain(p.hex)), loud ? [] : all.filter(p => isPlain(p.hex))).map(p => p.id)
}

export const lot = (life: Life): LotState => (life.lot?.turn === life.turn ? life.lot : { turn: life.turn, inspected: [], haggled: {}, gone: [] })
const openLot = (life: Life) => (life.lot = lot(life))
export const issueById = (id: string) => DEALING.issues.list.find(i => i.id === id)!

interface Option { row: CatalogRow; trim: Trim; year: number; base: number }
const pools = new Map<string, Option[][]>()
/** Every model, trim and year a stock line could hold, grouped by model so a long run of years does not crowd out the rest. */
function pool(dealer: Dealer, index: number, stock: Stock): Option[][] {
  const key = `${dealer.id}${index}`
  const known = pools.get(key)
  if (known) return known
  const out: Option[][] = []
  for (const row of CATALOG) {
    if (!stock.kinds.includes(row.kind) || (stock.lux !== undefined && isLux(row) !== stock.lux)) continue
    const mine: Option[] = []
    for (const trim of row.trims) {
      if (stock.isNew !== false && trim.msrp && trimFits(row, trim, NEWEST) && (stock.isNew || dealer.id === 'collector')) mine.push({ row, trim, year: 0, base: trim.msrp })
      if (stock.isNew) continue
      for (let year = Math.max(row.years[0], stock.maxAge ? NEWEST - stock.maxAge : 0); year <= Math.min(row.years[1], NEWEST - 1); year++) if (trimFits(row, trim, year)) mine.push({ row, trim, year, base: trimPrice(row, trim, year) })
    }
    const fits = mine.filter(o => o.base >= stock.price[0] * 0.97 && o.base <= stock.price[1] * 1.08)
    if (fits.length) out.push(fits)
  }
  pools.set(key, out)
  return out
}

function make(dealer: Dealer, stock: Stock, option: Option, rng: Rng, id: string): Listing {
  const { row, trim } = option
  const isNew = option.year === 0
  const year = isNew ? NEWEST : option.year
  const kind = kindOf(row)
  const loud = ['sport', 'muscle', 'supercar', 'exotic', 'hyper', 'modern_classic'].includes(row.kind)
  const [low, high] = stock.miles ?? dealer.miles
  const miles = isNew ? rng.int(4, 60) : Math.round(clamp(normalMiles(row, year) * rng.range(low, high) * rng.range(0.7, 1.25), 60, 262000))
  const [mean, sd, floor, top] = dealer.condition
  const old = NEWEST - year
  const kept = ['exotic', 'hyper', 'classic', 'modern_classic', 'ultralux', 'supercar'].includes(row.kind)
  const condition = isNew ? 100 : clamp(rng.normal(mean + Math.max(0, 7 - old) * 2.4 - (kept ? 0 : Math.max(0, old - 12) * 0.5) + (kept ? 6 : 0), sd), floor, top)
  const accidents = isNew ? 0 : rng.chance(dealer.accident) ? (rng.chance(0.25) ? 2 : 1) : 0
  const hides = rng.chance(dealer.hides)
  const issue = !isNew && rng.chance(dealer.issue) ? rng.pick(DEALING.issues.list) : null
  const cost = issue ? round(kind.maintain * issue.cost * rng.range(0.75, 1.3), 50) : 0
  const certified = !isNew && dealer.certified > 0
  const said = { condition: hides ? clamp(condition + rng.range(8, 22), 0, 95) : condition, accidents: hides ? 0 : accidents }
  const P = DEALING.pricing
  const roll = rng.next()
  const a = dealer.asks
  const luck = roll < a.steal ? rng.range(P.steal[0], P.steal[1]) : roll > 1 - a.ripoff ? rng.range(P.ripoff[0], P.ripoff[1]) : clamp(rng.normal(1, a.spread), 0.86, 1.16)
  const fair = isNew ? trim.msrp! * (1 + rng.range(0, P.options)) : trimPrice(row, trim, year) * milesFactor(row, year, miles) * conditionFactor(said.condition) * accidentFactor(said.accidents)
  // A new car sits near its sticker, so luck counts for less
  const asking = round(fair * a.middle * (certified ? P.certified : 1) * (isNew ? 1 + (luck - 1) * 0.35 : luck), fair > 100000 ? 500 : fair > 20000 ? 100 : 50)
  const age = NEWEST - year
  return {
    id, dealer: dealer.id, modelId: isNew ? `${carId(row, trim, NEWEST)}n` : carId(row, trim, year), name: carModel(isNew ? `${carId(row, trim, NEWEST)}n` : carId(row, trim, year)).name, make: row.make, year, trim: trim.name,
    color: rng.pick(factoryColors(carId(row, trim, year), loud)), miles, isNew, certified, condition: Math.round(said.condition), accidents: said.accidents,
    real: { condition: Math.round(condition), accidents, issue: issue?.id ?? null, cost }, price: asking, asking, story: '',
    owners: isNew ? 0 : clamp(1 + Math.floor(rng.next() * (1 + age / 5)), 1, 7), inspected: false, haggled: false, fair: Math.round(fair),
  }
}

const cache = new Map<string, Listing[]>()
/** What a dealer has this year. The same life in the same year always sees the same cars. */
export function listings(life: Life, id: DealerId): Listing[] {
  const key = `${life.seed}:${life.turn}:${id}`
  let all = cache.get(key)
  if (!all) {
    const dealer = dealerById(id)
    const rng = stream(life, `lot:${id}`)
    const used = new Set<string>()
    const out: Listing[] = []
    const skip = rng.int(0, dealer.stock.length)
    dealer.stock.forEach((stock, s) => {
      const groups = pool(dealer, s, stock)
      const n = stock.n - (s === skip && stock.n > 1 ? 1 : 0)
      for (let i = 0; i < n; i++) for (let attempt = 0; attempt < 24; attempt++) {
        const option = rng.pick(rng.pick(groups))
        if (used.has(option.row.id) && attempt < 16) continue
        const listing = make(dealer, stock, option, rng, `${id}-${s}-${i}`)
        if (listing.price < Math.max(dealer.limit[0], stock.price[0] * 0.75) || listing.price > Math.min(dealer.limit[1], stock.price[1] * 1.25)) continue
        used.add(option.row.id)
        out.push(listing)
        break
      }
    })
    all = rng.shuffle(out)
    const stories = rng.shuffle((DEALING.text.stories as Record<string, string[]>)[id])
    all.forEach((l, i) => { l.story = stories[i % stories.length] })
    if (cache.size > 40) cache.clear()
    cache.set(key, all)
  }
  const state = lot(life)
  return all.filter(l => !state.gone.includes(l.id)).map(l => ({ ...l, inspected: state.inspected.includes(l.id), haggled: l.id in state.haggled, price: state.haggled[l.id] ?? l.price }))
}
export const findListing = (life: Life, id: string) => {
  const dealer = id.split('-')[0] as DealerId
  return DEALERS.some(d => d.id === dealer) ? listings(life, dealer).find(l => l.id === id) : undefined
}

/** How the price compares with what the listing itself says about the car. */
export function dealWord(l: Listing): { word: string; tone: 'good' | 'bad' | 'plain'; off: number } {
  const row = catalogRow(l.modelId)!
  const trim = row.trims.find(t => slug(t.name) === l.modelId.split('/')[1])!
  const known = l.inspected ? l.real : l
  // A certified car costs more everywhere, so it is measured against other certified cars
  const usual = dealerById(l.dealer).asks.middle * (l.certified ? DEALING.pricing.certified : 1)
  const fair = (l.isNew ? l.fair : fairPrice(row, trim, l.year, l.miles, known.condition, known.accidents)) * usual - (l.inspected ? l.real.cost : 0)
  const off = Math.round(fair - l.price)
  const share = off / Math.max(1, fair)
  if (share > 0.11) return { word: 'Great deal', tone: 'good', off }
  if (share > 0.035) return { word: 'Good price', tone: 'good', off }
  if (share < -0.09) return { word: 'Overpriced', tone: 'bad', off }
  return { word: 'Fair price', tone: 'plain', off }
}
export const inspectionCost = (l: Listing) => round(Math.max(dealerById(l.dealer).inspect, l.price * 0.0012), 25)
export function inspect(life: Life, id: string): string | null {
  const l = findListing(life, id)
  if (!l) return 'That one is already gone.'
  if (l.inspected || l.isNew) return null
  const cost = inspectionCost(l)
  if (life.money.cash < cost) return `The mechanic wants ${money(cost)} up front.`
  charge(life, cost)
  openLot(life).inspected.push(id)
  return null
}
/** What a mechanic would tell you, in a sentence each. */
export function report(l: Listing): string[] {
  const out: string[] = []
  if (l.real.issue) out.push(`${issueById(l.real.issue).line} About ${money(l.real.cost)} to put right.`)
  if (l.real.accidents > l.accidents) out.push(`${l.real.accidents === 1 ? 'A crash' : 'Two crashes'} the listing does not mention. The paint does not match under the lights.`)
  if (l.condition - l.real.condition > 5) out.push('It is more worn than they said.')
  return out.length ? out : ['Nothing hidden. It is what they say it is.']
}

/** One shot at a better price. What you found in an inspection helps. */
export function haggle(life: Life, id: string, ask: string): string | null {
  const l = findListing(life, id)
  if (!l) return 'That one is already gone.'
  if (l.haggled) return 'You already had this conversation. The price is the price.'
  const offer = DEALING.haggle.asks.find(a => a.id === ask)
  if (!offer) return 'Pick an offer first.'
  const dealer = dealerById(l.dealer)
  const rng = stream(life, 'haggle', hash(id))
  const found = l.inspected && (l.real.issue || l.real.accidents > l.accidents || l.condition - l.real.condition > 5)
  const high = dealWord(l).tone === 'bad'
  const odds = clamp(offer.odds * (dealer.flex / 0.5) + (found ? 0.3 : 0) + (high ? 0.15 : 0) + (life.stats.reputation - 50) / 400, 0.04, 0.97)
  const state = openLot(life)
  const who = dealer.id === 'private' ? 'The seller' : 'The salesperson'
  if (rng.chance(odds)) {
    const price = round(l.price * (1 - offer.off - (found ? 0.02 : 0)), 50)
    state.haggled[id] = price
    say(life, 'car', `${rng.pick(DEALING.haggle.yes).replace('{who}', who).replace('{car}', l.name)} ${money(price)}, down from ${money(l.price)}.`)
  } else if (ask === 'low' && dealer.id === 'private' && rng.chance(DEALING.haggle.walk)) {
    state.gone.push(id)
    say(life, 'info', `You offered ${money(l.price * (1 - offer.off))} for the ${l.name}. The seller hung up, and it was gone by evening.`)
  } else if (rng.chance(0.45)) {
    const price = round(l.price * (1 - offer.off * 0.4), 50)
    state.haggled[id] = price
    say(life, 'car', `${who} met you partway on the ${l.name}: ${money(price)}, final.`)
  } else {
    state.haggled[id] = l.price
    say(life, 'info', `${who} would not move on the ${l.name}. ${money(l.price)}, take it or leave it.`)
  }
  return null
}
export const sellerName = (l: Pick<Listing, 'dealer'>) => (l.dealer === 'private' ? 'a private seller' : dealerName(l.dealer))
export const markGone = (life: Life, id: string) => { openLot(life).gone.push(id) }
