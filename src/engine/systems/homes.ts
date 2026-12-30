// Homes for sale, owning one and everything that can happen to it. Listings are worked out from the seed and the year, like the car lots.
import { AGENTS, HOMES, NAMES, agentById, balance, cityById, homeNoun, homeType, regionOf, renovationById, type Agent, type AgentId, type HomeType, type Renovation } from '../data'
import type { Home, HomeUse, Life, Loan } from '../types'
import { Rng, hash, stream } from '../rng'
import { big, bump, clamp, lerp, money, regret, round, say, sum, uid, win, tell, news } from '../util'
import { addLoan, isFederal, monthlyPayment, tierRate, totalInterest, turnedDown } from './loans'
import { atLeast, must, whole, type Need } from '../req'
import { charge } from './wallet'
import { trendOf } from './economy'
import { incomeForLender } from './cars'
import { mateReacts } from './people'
import { lot } from './dealers'
import { studentBill } from './money'
import { nowhere } from './nest'
import { addressFactor, areaOf, driftOf, homeHood, outsideOf, yearMove } from './hoods'

export interface HomeListing {
  /** The neighborhood it stands in. */
  hood: string
  id: string; agent: AgentId; typeId: string; name: string; city: string; color: string; look: number[]; beds: number; baths: number; size: number; age: number; garage: number
  /** What the listing says. */
  condition: number
  /** What is true. Only an inspection shows it before you buy. */
  real: { condition: number; issue: string | null; cost: number }
  core: number; fair: number; price: number; asking: number; story: string; inspected: boolean; haggled: boolean
}
/** What you would recognize a home by. Two homes with the same key look nearly the same. */
export const lookKey = (h: { typeId: string; color: string; look?: number[] }) => `${h.typeId}:${h.look?.[0] ?? 0}${h.look?.[1] ?? 0}:${h.color}`
const orders = new Map<string, { plan: number; roof: number; color: string }[]>()
/** Every plan, roof and color of one kind of home in an order that belongs to this life. The ones you saw lately, in this life or the last few, go to the back. */
function lookOrder(life: Life, type: HomeType) {
  const key = `${life.seed}:${life.setup.homesSeen?.length ?? 0}:${type.id}`
  let list = orders.get(key)
  if (!list) {
    const all = type.colors.flatMap(color => [0, 1, 2, 3].flatMap(plan => [0, 1, 2, 3].map(roof => ({ plan, roof, color }))))
    const seen = new Map((life.setup.homesSeen ?? []).map((k, i) => [k, i + 1]))
    const when = (l: { plan: number; roof: number; color: string }) => seen.get(lookKey({ typeId: type.id, color: l.color, look: [l.plan, l.roof] })) ?? 0
    list = new Rng(hash(`${life.seed}:look:${type.id}`)).shuffle(all).sort((a, b) => when(a) - when(b))
    if (orders.size > 200) orders.clear()
    orders.set(key, list)
  }
  return list
}
/** The next look in line. nth is unique for the year, so nothing comes around again for a long time. */
function nextLook(life: Life, type: HomeType, nth: number): { color: string; look: number[] } {
  const list = lookOrder(life, type)
  const l = list[(life.turn * 15 + nth) % list.length]
  const more = hash(`${life.seed}:${type.id}:${life.turn}:${nth}`)
  return { color: l.color, look: [l.plan, l.roof, more % 4, (more >>> 3) % 4, (more >>> 6) % 2] }
}
export const agentName = (id: AgentId) => NAMES.realEstate[id]
export const homeIssue = (id: string) => HOMES.issues.list.find(i => i.id === id)!
/** "the Overlook mansion", never "the The Overlook mansion". */
export const theHome = (name: string) => `the ${name.replace(/^The /, '')}`
const cap = (s: string) => s[0].toUpperCase() + s.slice(1)
export const conditionValue = (condition: number) => lerp(HOMES.pricing.conditionLow, HOMES.pricing.conditionHigh, condition / 100)
/** Expensive homes cost closer to the same everywhere than cheap ones do. */
export const cityFactor = (city: string, type: HomeType) => Math.pow(cityById(city).home / HOMES.typical.value, type.pull)

function makeListing(life: Life, agent: Agent, type: HomeType, top: boolean, rng: Rng, id: string, nth: number): HomeListing {
  const P = HOMES.pricing
  const s = top ? rng.range(0.55, 1) : Math.pow(rng.next(), 1.15)
  const at = (r: number[], t: number) => lerp(r[0], r[1], clamp(t, 0, 1))
  const hood = homeHood(life.city, type, rng)
  const area = areaOf(type)
  const age = Math.round(at(type.age, Math.pow(rng.next(), 1.1)))
  const t = clamp(s * 0.82 + rng.range(-0.06, 0.2), 0, 1)
  const base = type.flat ? at(type.price, t) : type.price[0] * Math.pow(type.price[1] / type.price[0], t) * HOMES.typical.value
  const core = base * cityFactor(life.city, type) * (hood ? addressFactor(life.city, hood, type, driftOf(life, life.city, hood).price) * rng.range(P.street[0], P.street[1]) : rng.range(area.factor[0], area.factor[1])) * (1 - Math.min(70, age) * 0.0012) * life.world.homes
  const [mean, sd, floor, ceiling] = agent.condition
  const condition = Math.round(clamp(rng.normal(mean + (age < 6 ? 14 : 0) - Math.max(0, age - 45) * 0.12, sd), floor, ceiling))
  const list = HOMES.issues.list.filter(i => type.grow || !i.house)
  const issue = age > 4 && rng.chance(HOMES.issues.odds) ? rng.pick(list) : null
  const cost = issue ? round(core * issue.share * rng.range(0.7, 1.3), 100) : 0
  const said = clamp(condition + (rng.chance(0.3) ? rng.range(6, 18) : 0), 0, 97)
  const roll = rng.next()
  const luck = roll < P.stealOdds ? rng.range(P.steal[0], P.steal[1]) : roll > 1 - P.ripoffOdds ? rng.range(P.ripoff[0], P.ripoff[1]) : clamp(rng.normal(1, agent.asks[1]), 0.9, 1.1)
  const fair = core * conditionValue(said)
  const raw = fair * agent.asks[0] * luck
  const price = raw >= 2e6 ? round(raw, 25000) : raw >= 1e6 ? round(raw, 5000) : round(raw, 1000) - 100
  const story = rng.pick((HOMES.stories as Record<string, string[]>)[type.id])
  return {
    id, agent: agent.id, typeId: type.id, hood: hood?.name ?? outsideOf(life.city), name: `${hood?.name ?? rng.pick(area.names)} ${homeNoun(type)}`, city: life.city, ...nextLook(life, type, nth), beds: Math.round(at(type.beds, s + rng.range(-0.15, 0.15))),
    baths: round(at(type.baths, s + rng.range(-0.12, 0.12)), 0.5), size: round(at(type.size, s + rng.range(-0.06, 0.06)), 10), age, garage: Math.round(at(type.garage, s * 0.7 + rng.next() * 0.35)),
    condition: Math.round(said), real: { condition, issue: issue?.id ?? null, cost }, core, fair: Math.round(fair), price, asking: price, story, inspected: false, haggled: false,
  }
}

const cache = new Map<string, HomeListing[]>()
/** What an agent has in your city this year. */
export function homeListings(life: Life, id: AgentId): HomeListing[] {
  const key = `${life.seed}:${life.turn}:${life.city}:${id}:${life.world.homes}`
  let all = cache.get(key)
  if (!all) {
    const agent = agentById(id)
    const rng = stream(life, `homes:${id}:${life.city}`)
    const out: HomeListing[] = []
    const stories = new Set<string>()
    const names = new Set<string>()
    const counts: Record<string, number> = {}
    agent.stock.forEach((stock, s) => {
      // Only what gets built around here, taking turns so the same kinds do not come up every year
      const local = stock.types.map(homeType).filter(t => !t.where || t.where.includes(regionOf(life.city)))
      const start = hash(`${life.seed}:${id}:${s}`) + life.turn * stock.n
      for (let i = 0; i < stock.n; i++) for (let attempt = 0, type = local[(start + i) % local.length], nth = (counts[type.id] = (counts[type.id] ?? -1) + 1) * 5 + AGENTS.indexOf(agent); attempt < 12; attempt++) {
        const l = makeListing(life, agent, type, !!stock.top, rng, `h:${life.city}:${id}:${s}${i}`, nth)
        if (attempt < 11 && (stories.has(l.story) && attempt < 6 || names.has(l.name))) continue
        stories.add(l.story)
        names.add(l.name)
        out.push(l)
        break
      }
    })
    all = rng.shuffle(out)
    if (cache.size > 40) cache.clear()
    cache.set(key, all)
  }
  const state = lot(life)
  return all.filter(l => !state.gone.includes(l.id)).map(l => ({ ...l, inspected: state.inspected.includes(l.id), haggled: l.id in state.haggled, price: state.haggled[l.id] ?? l.price }))
}
export const findHome = (life: Life, id: string) => {
  const [, city, agent] = id.split(':')
  return city === life.city && AGENTS.some(a => a.id === agent) ? homeListings(life, agent as AgentId).find(l => l.id === id) : undefined
}
/** How the price compares with other homes like it. */
export function homeDeal(l: HomeListing): { word: string; tone: 'good' | 'bad' | 'plain'; off: number } {
  const fair = l.core * conditionValue(l.inspected ? l.real.condition : l.condition) * agentById(l.agent).asks[0] - (l.inspected ? l.real.cost : 0)
  const off = Math.round(fair - l.price)
  const share = off / Math.max(1, fair)
  if (share > 0.08) return { word: 'Great deal', tone: 'good', off }
  if (share > 0.03) return { word: 'Good price', tone: 'good', off }
  if (share < -0.07) return { word: 'Overpriced', tone: 'bad', off }
  return { word: 'Fair price', tone: 'plain', off }
}
export const homeInspection = (l: Pick<HomeListing, 'price'>) => round(Math.max(HOMES.inspection.cost, l.price * 0.0009), 25)
export function inspectHome(life: Life, id: string): string | null {
  const l = findHome(life, id)
  if (!l) return 'That one is already sold.'
  if (l.inspected) return null
  const cost = homeInspection(l)
  if (life.money.cash < cost) return `The inspector wants ${money(cost)} up front.`
  charge(life, cost)
  ;(life.lot = lot(life)).inspected.push(id)
  return null
}
export function homeReport(l: HomeListing): string[] {
  const out: string[] = []
  if (l.real.issue) out.push(`${homeIssue(l.real.issue).line} About ${money(l.real.cost)} to fix.`)
  if (l.condition - l.real.condition > 5) out.push('Fresh paint over tired walls. It is more worn than they said.')
  return out.length ? out : ['Nothing hidden. A few loose handles and a slow drain.']
}
export function haggleHome(life: Life, id: string, ask: string): string | null {
  const l = findHome(life, id)
  if (!l) return 'That one is already sold.'
  if (l.haggled) return 'You already had this conversation. The price is the price.'
  const offer = HOMES.offers.asks.find(a => a.id === ask)
  if (!offer) return 'Pick an offer first.'
  const rng = stream(life, 'offer', hash(id))
  const found = l.inspected && (l.real.issue || l.condition - l.real.condition > 5)
  const slow = life.world.phase === 'recession' ? 0.18 : life.world.phase === 'boom' ? -0.12 : 0
  const odds = clamp(offer.odds * (agentById(l.agent).flex / 0.5) + (found ? 0.3 : 0) + (homeDeal(l).tone === 'bad' ? 0.15 : 0) + slow, 0.04, 0.97)
  const state = (life.lot = lot(life))
  const to = l.price >= 1e6 ? 5000 : 500
  if (rng.chance(odds)) {
    const price = round(l.price * (1 - offer.off - (found ? 0.02 : 0)), to)
    state.haggled[id] = price
    say(life, 'money', `The sellers took your offer on ${theHome(l.name)}. ${money(price)}, down from ${money(l.price)}.`)
  } else if (ask === 'low' && rng.chance(0.4)) {
    state.gone.push(id)
    say(life, 'info', `You offered ${money(l.price * (1 - offer.off))} for ${theHome(l.name)}. The sellers took someone else's offer the same night.`)
  } else if (rng.chance(0.5)) {
    const price = round(l.price * (1 - offer.off * 0.4), to)
    state.haggled[id] = price
    say(life, 'money', `The sellers came back with ${money(price)} for ${theHome(l.name)}, and that is final.`)
  } else {
    state.haggled[id] = l.price
    say(life, 'info', `The sellers would not move on ${theHome(l.name)}. ${money(l.price)} or nothing.`)
  }
  return null
}

// ---- What it costs ----
type Costed = Pick<Home, 'typeId' | 'city' | 'size'> & { value: number; care: Home['care']; loan?: number }
export function homeCosts(h: Costed): { tax: number; insurance: number; hoa: number; upkeep: number; pmi: number; total: number } {
  const type = homeType(h.typeId)
  const city = cityById(h.city)
  const c = HOMES.costs
  const state = (HOMES.insurance.states as Record<string, number>)[city.state] ?? HOMES.insurance.base
  // Insurance covers the building, not the land under it
  const building = h.value * (type.grow ? 0.7 : 0.45)
  const tax = h.value * city.propertyTax
  const insurance = state * Math.pow(Math.max(0.12, building / HOMES.insurance.dwelling), 0.85)
  const hoa = (type.lot ? type.lot * city.cost : 0) + (type.hoa ? h.value * type.hoa : 0)
  const upkeep = h.value * c.upkeep * (type.hoa ? 0.55 : 1) * HOMES.care[h.care].cost
  const pmi = h.loan && h.loan > h.value * c.pmiUnder ? h.loan * c.pmi : 0
  return { tax, insurance, hoa, upkeep, pmi, total: tax + insurance + hoa + upkeep + pmi }
}
export const loanOf = (life: Life, h: Pick<Home, 'loanId'>): Loan | undefined => life.money.loans.find(l => l.id === h.loanId)
export const costsOf = (life: Life, h: Home) => homeCosts({ ...h, loan: loanOf(life, h)?.balance })
export const homesCost = (life: Life) => sum(life.homes.map(h => costsOf(life, h).total))
/** What a tenant would pay in a full year, before the empty months. */
export function yearlyRent(h: Pick<Home, 'city' | 'value' | 'condition'> & { core?: number; market?: number }): number {
  const city = cityById(h.city)
  // Tenants pay what the market asks, whatever your own upkeep added
  const worth = h.market && h.core ? h.value * Math.min(1, h.market / h.core) : h.value
  return round(city.rent * 12 * clamp(Math.pow(worth / (0.7 * city.home), 0.62), 0.5, 45) * (0.8 + h.condition / 400), 100)
}
export const rentIncome = (life: Life) => sum(life.homes.filter(h => h.use === 'rent').map(h => yearlyRent(h) * (1 - HOMES.costs.vacancy)))

/** Mortgage rates move a little every year and fall in a recession. */
export function mortgageRate(life: Life, years: number, second = false): number {
  const r = HOMES.mortgageRules
  const market = r.phase[life.world.phase] + clamp(stream(life, 'rates').normal(0, r.swing), -0.012, 0.012) + (trendOf(life)?.rate ?? 0)
  return Math.max(0.03, HOMES.mortgage.rate + market + tierRate(r.tiers, life.credit).add + (second ? r.secondAdd : 0) + (years <= 15 ? r.shortAdd : 0))
}
export const lenderIncome = (life: Life) => Math.max(incomeForLender(life), life.career.job ? 0 : life.money.brokerage * 0.04) + rentIncome(life) * 0.75
const otherDebt = (life: Life, but?: string | null) => {
  const income = lenderIncome(life)
  const homes = sum(life.homes.map(h => { const c = costsOf(life, h); return (c.tax + c.insurance + c.hoa) / 12 }))
  return sum(life.money.loans.filter(l => l.status === 'repay' && !isFederal(l) && l.id !== but).map(l => l.payment)) + studentBill(life, income).yearly / 12 + homes
}

export interface HomeQuote {
  price: number; closing: number; down: number; minDown: number; financed: number; rate: number; monthly: number; extras: number; total: number; interest: number; upfront: number; upkeep: number
  share: number; approved: boolean; reason: string | null; warnings: string[]; needs: Need[]
}
export function homeQuote(life: Life, l: Pick<HomeListing, 'typeId' | 'city' | 'size' | 'price' | 'core' | 'condition'>, pay: 'cash' | 'loan', down: number, years: number, use: HomeUse): HomeQuote {
  const r = HOMES.mortgageRules
  const cash = Math.max(0, life.money.cash)
  const income = lenderIncome(life)
  const warnings: string[] = []
  if (pay === 'cash') {
    const closing = round(l.price * HOMES.costs.closing * 0.5, 50)
    const c = homeCosts({ ...l, value: l.price, care: 'full' })
    const total = (c.total - c.upkeep) / 12
    const upfront = l.price + closing
    if (income > 0 && c.total / income > 0.25) warnings.push(`Taxes, insurance and upkeep alone would run ${money(c.total)} a year.`)
    return { price: l.price, closing, down: l.price, minDown: l.price, financed: 0, rate: 0, monthly: 0, extras: total, total, interest: 0, upfront, upkeep: c.upkeep, share: 0, approved: upfront <= cash, reason: upfront <= cash ? null : `You need ${money(upfront)} and have ${money(cash)}.`, warnings, needs: [atLeast('Cash', upfront, cash, 0, money)] }
  }
  const second = use !== 'live'
  const pct = Math.max(second ? r.secondDownPct : 0, life.credit < r.lowCredit ? r.lowDownPct : r.downPct)
  // Past the jumbo line a lender wants more down. Putting in enough to stay under the line works too.
  const minDown = Math.ceil(l.price * (1 - pct) > HOMES.jumbo.over ? Math.max(l.price * pct, Math.min(l.price * HOMES.jumbo.downPct, l.price - HOMES.jumbo.over)) : l.price * pct)
  const closing = round(l.price * HOMES.costs.closing, 50)
  const put = clamp(down, 0, l.price * 0.95)
  const financed = Math.max(0, l.price - put)
  const rate = mortgageRate(life, years, second)
  const monthly = monthlyPayment(financed, rate, years * 12)
  const c = homeCosts({ ...l, value: l.price, care: 'full', loan: financed })
  const extras = (c.tax + c.insurance + c.hoa + c.pmi) / 12
  const total = monthly + extras
  const upfront = put + closing
  const helped = income + (use === 'rent' ? yearlyRent({ city: l.city, value: l.price, condition: l.condition }) * 0.75 * (1 - HOMES.costs.vacancy) : 0)
  const share = helped > 0 ? (total + otherDebt(life)) / (helped / 12) : 1
  let reason: string | null = null
  if (income <= 0) reason = 'No lender will write a mortgage without an income.'
  else if (life.credit < r.minCredit) reason = `Your ${Math.round(life.credit)} credit score is under the ${r.minCredit} any lender needs.`
  else if (financed > HOMES.jumbo.over && life.credit < HOMES.jumbo.minCredit) reason = `A loan this big needs a ${HOMES.jumbo.minCredit} credit score. Yours is ${Math.round(life.credit)}.`
  else if (put < minDown) reason = `They want at least ${money(minDown)} down${second ? ' on a home you won\'t live in' : life.credit < r.lowCredit ? ' with your credit score' : ''}.`
  else if (upfront > cash) reason = `Down payment and closing costs come to ${money(upfront)}. You have ${money(cash)}.`
  else if (share > r.maxDebtToIncome) reason = `With your other debts this takes ${Math.round(share * 100)}% of your income. Lenders stop at ${Math.round(r.maxDebtToIncome * 100)}%.`
  const needs: Need[] = [
    must('Income', income > 0, income > 0 ? `${money(income)} a year` : 'None', 'A lender wants to see a paycheck.', 'A steady one'),
    atLeast('Credit score', financed > HOMES.jumbo.over ? HOMES.jumbo.minCredit : r.minCredit, life.credit, 0, whole, 'Paying everything on time raises it.'),
    atLeast('Down payment', minDown, put, 0, money, second ? 'It is higher on a home you will not live in.' : 'Save more, or look at a cheaper home.'),
    atLeast('Cash for the down payment and closing', Math.round(upfront), cash, 0, money, 'Closing costs come on top of the down payment.'),
    ...(income > 0 ? [must('All your debts, with this one', share <= r.maxDebtToIncome, `you are at ${Math.round(share * 100)}%`, 'Put more down or pay something off first.', `${Math.round(r.maxDebtToIncome * 100)}% of your income or less`)] : []),
  ]
  if (financed > l.price * HOMES.costs.pmiUnder) warnings.push(`With less than 20% down you also pay mortgage insurance, about ${money(c.pmi / 12)} a month.`)
  return { price: l.price, closing, down: Math.round(put), minDown, financed: Math.round(financed), rate, monthly, extras, total, interest: totalInterest(financed, rate, years * 12), upfront: Math.round(upfront), upkeep: c.upkeep, share, approved: !reason, reason, warnings, needs }
}
/** The monthly number on a listing: 20% down over 30 years, with tax, insurance and dues. */
export const listingMonthly = (life: Life, l: HomeListing) => homeQuote(life, l, 'loan', l.price * 0.2, 30, 'live').total

// ---- Owning ----
export const homeValue = (h: Pick<Home, 'core' | 'condition' | 'extra' | 'issueCost'>) => Math.round(Math.max(3000, h.core * conditionValue(h.condition) + h.extra - h.issueCost * 0.85))
export const liveHome = (life: Life) => (life.housing === 'own' ? life.homes.find(h => h.use === 'live') : undefined)
/** Out of a house you own and into something else. The house stays yours. */
export function moveOut(life: Life, to: Life['housing'] = 'alone') {
  for (const h of life.homes) if (h.use === 'live') h.use = 'empty'
  life.housing = to
}
/** Back from base or campus: your own empty house in town first, otherwise wherever you would have gone. */
export function landOn(life: Life, otherwise: Life['housing']) {
  const home = life.homes.find(h => h.use === 'empty' && h.city === life.city)
  life.housing = home ? 'own' : otherwise
  if (home) home.use = 'live'
}
/** Moving to another city. Nobody lives with their parents from two states away, and a house stays where it is. */
export function leaveTown(life: Life) {
  if (['parents', 'couch', 'homeless'].includes(life.housing)) life.housing = 'roommates'
  if (life.housing === 'own') moveOut(life)
}
export function buyHome(life: Life, id: string, pay: 'cash' | 'loan', down: number, years: number, use: HomeUse): string | null {
  const l = findHome(life, id)
  if (!l) return 'That one is already sold.'
  if (life.age < 18) return 'You have to be 18 to sign for a home.'
  if (life.homes.length >= HOMES.costs.mostHomes) return `${HOMES.costs.mostHomes} homes is all one person can keep track of. Sell one first.`
  if (use === 'live' && life.housing === 'barracks') return 'You live on base while you serve. You can still buy it and rent it out.'
  if (pay === 'loan' && !HOMES.mortgageRules.years.includes(years)) return 'Pick one of the loan lengths they offer.'
  const q = homeQuote(life, l, pay, down, years, use)
  if (!q.approved) return pay === 'cash' ? q.reason : turnedDown(life, theHome(l.name), q.reason!)
  life.money.cash -= q.upfront
  const first = !life.homes.length && !life.pastHomes.length
  const home: Home = {
    id: uid(life, 'home'), typeId: l.typeId, name: l.name, hood: l.hood, city: l.city, color: l.color, look: l.look, beds: l.beds, baths: l.baths, size: l.size, age: l.age, garage: l.garage, condition: l.real.condition,
    core: l.core, extra: 0, value: 0, issue: l.real.issue, issueCost: l.real.cost, boughtAge: life.age, paid: l.price, put: 0, lived: 0, loanId: null, care: 'full', use: 'empty', work: {}, history: [],
  }
  home.value = homeValue(home)
  if (q.financed > 0) {
    home.loanId = addLoan(life, 'home', `${l.name} mortgage`, q.financed, q.rate, years * 12).id
    life.credit = clamp(life.credit - balance(life).credit.newLoanHit, 300, 850)
  }
  life.homes.unshift(home)
  ;(life.lot = lot(life)).gone.push(id)
  home.history.push({ age: life.age, text: `Bought through ${agentName(l.agent)} for ${money(l.price)}` })
  tell(life, 4, 'home', `You bought ${theHome(l.name)} for ${money(l.price)}: ${q.financed > 0 ? `${money(q.down)} down and ${money(q.total)} a month with taxes and insurance, for ${years} years at ${(q.rate * 100).toFixed(2)}%` : 'paid in full'}.`)
  big(life, { kind: 'home', head: cap(l.name), sub: `${money(l.price)}, ${cityById(l.city).name}`, art: l.typeId, color: l.color, look: l.look, city: l.city, garage: l.garage })
  mateReacts(life, theHome(l.name), use === 'live' ? l.price * 0.2 : l.price)
  if (use === 'live') moveIn(life, home, true)
  else if (use === 'rent') {
    home.use = 'rent'
    say(life, 'home', `Tenants moved in at ${money(yearlyRent(home) / 12)} a month.`)
  }
  if (l.real.issue && !l.inspected) {
    say(life, 'bad', `The first month told you why it was for sale. ${homeIssue(l.real.issue).line} About ${money(l.real.cost)} to fix.`)
    regret(life, `Bought ${theHome(l.name)} without an inspection`, Math.min(34, 8 + l.real.cost / 1500))
  }
  bump(life, 'happiness', first ? 9 : 4)
  if (first) win(life, `Bought a first home at ${life.age}`, 40)
  const type = homeType(l.typeId)
  if (type.looks >= 8) win(life, `Bought ${theHome(l.name)}`, 62)
  for (const g of life.money.goals) if (g.kind === 'home' && g.status === 'open' && home.value >= g.target) {
    g.status = 'met'
    g.metAge = life.age
    say(life, 'good', `Goal met: you own a home worth ${money(home.value)}.`)
  }
  return null
}
export function moveIn(life: Life, home: Home, quiet = false): string | null {
  if (home.city !== life.city) return `That one is in ${cityById(home.city).name}. You would have to move there first.`
  if (life.housing === 'barracks') return 'You live on base while you serve.'
  if (life.age < 18) return 'You live with your family until you are 18.'
  for (const h of life.homes) if (h.use === 'live') h.use = 'empty'
  home.use = 'live'
  life.housing = 'own'
  if (!quiet) say(life, 'choice', `You moved into ${theHome(home.name)}.`)
  return null
}
export function setUse(life: Life, id: string, use: HomeUse): string | null {
  const home = life.homes.find(h => h.id === id)
  if (!home) return 'You don\'t own that one anymore.'
  if (home.use === use) return use === 'live' ? 'You already live there.' : 'That is already how you use it.'
  if (use === 'live') return moveIn(life, home)
  if (home.use === 'live') moveOut(life)
  home.use = use
  say(life, 'home', use === 'rent' ? `You rented out ${theHome(home.name)} for ${money(yearlyRent(home) / 12)} a month.` : `${cap(theHome(home.name))} is yours to use whenever you like. Nobody lives there.`)
  return null
}

const removeHome = (life: Life, home: Home, sold: number, why: string) => {
  life.homes = life.homes.filter(h => h !== home)
  life.pastHomes.push({ name: home.name, typeId: home.typeId, city: home.city, color: home.color, look: home.look, garage: home.garage, from: home.boughtAge, to: life.age, paid: home.paid, sold: Math.round(sold), why, lived: home.lived })
}
const dropLoan = (life: Life, home: Home) => {
  const loan = loanOf(life, home)
  life.money.loans = life.money.loans.filter(l => l !== loan)
  return loan?.balance ?? 0
}
/** What a sale would put in your pocket: agents, taxes on the gain and the mortgage come out first. */
export function saleOf(life: Life, home: Home): { price: number; fees: number; tax: number; owed: number; net: number } {
  const c = HOMES.costs
  const price = round(home.value * (home.boughtAge === life.age ? c.flipShare : 1), 500)
  const fees = Math.round(price * c.selling)
  const gain = price - fees - home.paid - home.put
  const tax = Math.round(Math.max(0, gain - (home.lived >= c.taxFreeYears ? c.taxFree : 0)) * c.gainsRate)
  const owed = Math.round(loanOf(life, home)?.balance ?? 0)
  return { price, fees, tax, owed, net: price - fees - tax - owed }
}
export function sellHome(life: Life, id: string): string | null {
  const home = life.homes.find(h => h.id === id)
  if (!home) return 'You don\'t own that one anymore.'
  const s = saleOf(life, home)
  if (s.net < 0 && -s.net > life.money.cash) return `After fees and the mortgage you would still owe ${money(-s.net)}. You have ${money(life.money.cash)}.`
  dropLoan(life, home)
  life.money.cash += s.net
  if (home.use === 'live') moveOut(life)
  removeHome(life, home, s.price, 'Sold')
  const made = s.price - home.paid - home.put
  tell(life, 4, 'home', `You sold ${theHome(home.name)} for ${money(s.price)}. After fees${s.tax ? ', taxes' : ''}${s.owed ? ' and the mortgage' : ''}, ${s.net >= 0 ? `${money(s.net)} was yours` : `you had to bring ${money(-s.net)} to the table`}.`)
  if (made > 60000) win(life, `Made ${money(made)} on ${theHome(home.name)}`, Math.min(60, 20 + made / 20000))
  if (made < -25000) regret(life, `Lost ${money(-made)} on ${theHome(home.name)}`, Math.min(40, 12 - made / 12000))
  return null
}
export function giveHome(life: Life, id: string, personId: string): string | null {
  const home = life.homes.find(h => h.id === id)
  const person = life.people.find(p => p.id === personId && p.alive)
  if (!home || !person) return 'That is not possible anymore.'
  if (home.loanId) return 'You can\'t give away a house the bank still owns part of.'
  if (person.age < 18) return `${person.name.split(' ')[0]} is too young to own a home.`
  const first = person.name.split(' ')[0]
  person.rel = clamp(person.rel + 34, 0, 100)
  life.tally.impact += Math.min(14, home.value / 40000)
  if (home.use === 'live') moveOut(life)
  removeHome(life, home, 0, `Given to ${first}`)
  say(life, 'people', `You signed ${theHome(home.name)} over to ${first}. ${first} read the deed twice, then asked if you were dying. You were not. You just wanted to.`)
  bump(life, 'happiness', 7)
  win(life, `Gave ${first} a home`, 44)
  return null
}

// ---- Renovating ----
/** Big homes and expensive cities make the same job cost more. */
export function renovationCost(home: Home, r: Renovation): number {
  const scale = r.garage ? 1 : clamp(Math.pow(home.core / 350000, 0.45), 0.6, 6)
  return round(r.share ? home.core * r.share : r.cost * scale * cityById(home.city).cost, 100)
}
/** Null when it can be done now, otherwise why not. */
export function renovationBlock(life: Life, home: Home, r: Renovation): string | null {
  const last = home.work[r.id]
  if (last !== undefined && (r.every ? last === life.age : life.age - last < 15)) return last === life.age ? 'Done this year' : 'Done'
  if (r.garage && home.garage + r.garage > homeType(home.typeId).most) return 'No space left for it'
  const type = homeType(home.typeId)
  if ((r.beds && home.beds >= type.beds[1] + 2) || (r.baths && home.baths >= type.baths[1] + 2)) return 'No space left for it'
  return life.money.cash < renovationCost(home, r) ? 'Not enough cash' : null
}
export const renovationsFor = (home: Home) => HOMES.renovations.filter(r => {
  const type = homeType(home.typeId)
  return (!r.house || type.grow) && (!r.land || type.barn) && (!r.below || home.condition < r.below)
}) as Renovation[]
/** Work this home could take, once it is worn out enough to need it. */
export const renovationsLater = (home: Home) => (HOMES.renovations as Renovation[]).filter(r => !!r.below && !renovationsFor(home).includes(r) && renovationsFor({ ...home, condition: 0 }).includes(r))
export function renovate(life: Life, id: string, work: string): string | null {
  const home = life.homes.find(h => h.id === id)
  const r = renovationById(work)
  if (!home) return 'You don\'t own that one anymore.'
  if (!renovationsFor(home).includes(r)) return 'That does not work for this home.'
  const block = renovationBlock(life, home, r)
  if (block) return `${block}.`
  const cost = renovationCost(home, r)
  const before = home.core * conditionValue(home.condition)
  life.money.cash -= cost
  home.put += cost
  home.work[r.id] = life.age
  home.condition = clamp(home.condition + r.condition, 0, 100)
  home.garage += r.garage ?? 0
  home.beds += r.beds ?? 0
  home.baths += r.baths ?? 0
  if (r.id === 'roof' && home.issue === 'roof') clearIssue(home)
  // The published payback is for the whole job, so better condition counts toward it
  home.extra += Math.max(0, cost * r.back - (home.core * conditionValue(home.condition) - before))
  home.value = homeValue(home)
  home.history.push({ age: life.age, text: `${r.name}, ${money(cost)}` })
  say(life, 'home', `You put ${money(cost)} into ${theHome(home.name)}: ${r.name.toLowerCase()}. ${r.detail}`)
  bump(life, 'happiness', home.use === 'rent' ? 0 : Math.min(5, r.joy * 1.5))
  bump(life, 'stress', cost > 60000 ? 3 : 1)
  return null
}
const clearIssue = (home: Home) => { home.issue = null; home.issueCost = 0 }
export function fixHome(life: Life, id: string): string | null {
  const home = life.homes.find(h => h.id === id)
  if (!home?.issue) return 'There is nothing to fix.'
  if (life.money.cash < home.issueCost) return `It costs ${money(home.issueCost)}. You have ${money(life.money.cash)}.`
  const issue = homeIssue(home.issue)
  life.money.cash -= home.issueCost
  home.put += home.issueCost
  home.history.push({ age: life.age, text: `Fixed: ${issue.name.toLowerCase()}, ${money(home.issueCost)}` })
  say(life, 'home', `You had the ${issue.name.toLowerCase()} at ${theHome(home.name)} fixed for ${money(home.issueCost)}.`)
  clearIssue(home)
  home.value = homeValue(home)
  return null
}

// ---- Refinancing ----
export interface RefiQuote { rate: number; monthly: number; before: number; balance: number; fee: number; cashOut: number; maxOut: number; interest: number; approved: boolean; reason: string | null }
export function refiQuote(life: Life, home: Home, years: number, cashOut: number): RefiQuote {
  const r = HOMES.mortgageRules
  const c = HOMES.costs
  const loan = loanOf(life, home)
  const owed = loan?.balance ?? 0
  const maxOut = Math.max(0, Math.floor((home.value * c.cashOut - owed * (1 + c.refinance)) / (1 + c.refinance) / 1000) * 1000)
  const out = clamp(cashOut, 0, maxOut)
  const fee = Math.round((owed + out) * c.refinance)
  const total = owed + out + fee
  const rate = mortgageRate(life, years, home.use !== 'live') + (out > 0 ? 0.0025 : 0)
  const monthly = monthlyPayment(total, rate, years * 12)
  const income = lenderIncome(life)
  const share = income > 0 ? (monthly + otherDebt(life, home.loanId)) / (income / 12) : 1
  let reason: string | null = null
  if (!loan && out <= 0) reason = 'There is no mortgage to replace. Pick how much to borrow against it.'
  else if (income <= 0) reason = 'No lender will write a mortgage without an income.'
  else if (life.credit < r.lowCredit) reason = `You need a ${r.lowCredit} credit score to refinance. Yours is ${Math.round(life.credit)}.`
  else if (total > home.value * 0.97) reason = 'You owe about as much as it is worth. Nobody will replace that loan.'
  else if (loan && loan.missed > 0) reason = 'You are behind on this one. Catch up first.'
  else if (share > r.maxDebtToIncome && monthly > (loan?.payment ?? 0)) reason = `The new payment takes your debts to ${Math.round(share * 100)}% of your income. Lenders stop at ${Math.round(r.maxDebtToIncome * 100)}%.`
  return { rate, monthly, before: loan?.payment ?? 0, balance: Math.round(total), fee, cashOut: out, maxOut, interest: totalInterest(total, rate, years * 12), approved: !reason, reason }
}
export function refiHome(life: Life, id: string, years: number, cashOut: number): string | null {
  const home = life.homes.find(h => h.id === id)
  if (!home) return 'You don\'t own that one anymore.'
  if (!HOMES.mortgageRules.years.includes(years)) return 'Pick one of the loan lengths they offer.'
  const q = refiQuote(life, home, years, cashOut)
  if (!q.approved) return turnedDown(life, `a new loan on ${theHome(home.name)}`, q.reason!)
  const old = loanOf(life, home)
  dropLoan(life, home)
  home.loanId = addLoan(life, 'home', `${home.name} mortgage`, q.balance, q.rate, years * 12).id
  life.money.cash += q.cashOut
  life.credit = clamp(life.credit - 5, 300, 850)
  say(life, 'money', `${old ? `You refinanced ${theHome(home.name)}: ${(old.rate * 100).toFixed(2)}% became ${(q.rate * 100).toFixed(2)}%, and the payment went from ${money(q.before)} to ${money(q.monthly)} a month` : `You borrowed against ${theHome(home.name)} at ${(q.rate * 100).toFixed(2)}%, ${money(q.monthly)} a month`}.${q.cashOut ? ` ${money(q.cashOut)} landed in your account.` : ''}`)
  return null
}

// ---- Losing one ----
/** The bank or the county sells it for what it can get. */
export function foreclose(life: Life, home: Home, taxes = false) {
  const auction = home.value * HOMES.costs.auction
  const owed = dropLoan(life, home)
  const left = owed - auction
  const lived = home.use === 'live'
  removeHome(life, home, auction, taxes ? 'Lost for unpaid bills' : 'Foreclosed')
  if (left > 0) addLoan(life, 'personal', 'Foreclosure balance', left, 0.09, 84)
  else life.money.cash += -left
  life.credit = clamp(life.credit - 90, 300, 850)
  tell(life, 4, 'bad', `${taxes ? `The county took ${theHome(home.name)} over unpaid taxes and bills` : `The bank foreclosed on ${theHome(home.name)}`}. ${lived ? 'A deputy taped the notice to your front door, and you had two weeks to be out. ' : ''}It sold at auction for ${money(auction)}${left > 0 ? `, and you still owe ${money(left)}` : owed > 0 ? `. ${money(-left)} was left for you` : ''}.`)
  news(life, 'foreclosed', { home: theHome(home.name) })
  if (lived) nowhere(life, 'Two weeks to be out', 'The deputy was polite about it. You have two weeks, and most of what you own will not fit wherever you go next.', 'the house was taken')
  regret(life, `Lost ${theHome(home.name)}`, 72)
  bump(life, 'happiness', lived ? -14 : -6)
  bump(life, 'stress', 10)
}
/** Bankruptcy court lets you keep the roof over your head and sells the rest. */
export function sellOffHomes(life: Life) {
  for (const h of life.homes.filter(x => x.use !== 'live')) {
    dropLoan(life, h)
    removeHome(life, h, h.value * HOMES.costs.auction, 'Sold in bankruptcy')
    tell(life, 4, 'bad', `The court sold ${theHome(h.name)} to pay the people you owed.`)
  }
}

// ---- One year ----
/** What one home does in a year, before its own street and luck. The market moves it, more for a big one and in a quick city, and looking after it does the rest. */
export function ownGrowth(life: Life, h: Pick<Home, 'id' | 'city' | 'core' | 'care' | 'condition' | 'issue'>): number {
  const m = HOMES.market
  const town = m.quick.cities.includes(h.city) ? m.quick : m.slow.cities.includes(h.city) ? m.slow : { lift: 0, swing: 1 }
  const size = h.core / (cityById(h.city).home * (life.world.homes || 1))
  const swing = town.swing * clamp(1 + m.big.step * Math.log2(Math.max(0.1, size) / m.big.from), m.big.least, m.big.most)
  const luck = new Rng(hash(`${life.seed}|luck|${h.id}`)).normal(0, m.luck)
  return m.trend + (life.world.homeGrowth - m.trend) * swing + town.lift + luck + (h.issue ? Math.min(0, m.own[h.care]) : m.own[h.care]) + (h.condition < m.wornAt ? m.worn : 0)
}
/** One row a year for the chart on its page. */
export function keepValue(h: Home, age: number) {
  const row: [number, number] = [age, round(h.value, 100)]
  const before: [number, number][] = h.values ?? [[h.boughtAge, h.paid]]
  h.values = [...before.filter(v => v[0] !== age), row]
}
/** What it gained since you bought it, past what you put in, and the average a year. */
export function gainOf(life: Life, h: Home): { gain: number; years: number; yearly: number } {
  const years = life.age - h.boughtAge
  const base = h.paid + h.put
  return { gain: h.value - base, years, yearly: years > 0 && base > 0 && h.value > 0 ? Math.pow(h.value / base, 1 / years) - 1 : 0 }
}
/** What prices rose a year before version 38. */
const OLD_TREND = 0.003
/** A new appraisal for a home from before well-kept ones grew this much: the years you have had it, at what it would have gained. */
export function reappraise(life: Life, h: Home) {
  const m = HOMES.market
  const years = Math.max(0, life.age - h.boughtAge)
  const before = h.value
  h.market = h.core * Math.pow(1 + m.trend - OLD_TREND, years)
  h.core *= Math.pow(1 + m.trend - OLD_TREND + m.own[h.care], years)
  h.value = homeValue(h)
  h.values = years ? [[h.boughtAge, h.paid], [life.age, round(h.value, 100)]] : [[life.age, round(h.value, 100)]]
  return h.value - before
}
export function homesYear(life: Life): { cost: number; rent: number } {
  const c = HOMES.costs
  const rng = stream(life, 'houses')
  let cost = 0
  let rent = 0
  for (const h of life.homes) {
    const type = homeType(h.typeId)
    const care = HOMES.care[h.care]
    h.age++
    if (h.use === 'live') h.lived++
    const street = yearMove(life, h.city, h.hood)
    h.market = (h.market ?? h.core) * (1 + life.world.homeGrowth) * street
    h.core *= Math.max(0.6, 1 + ownGrowth(life, h) + rng.normal(0, HOMES.market.noise2)) * street
    h.extra = Math.round(h.extra * c.extraFade)
    h.condition = clamp(h.condition + care.condition - (h.issue ? 3 : 0) - (h.use === 'rent' ? 0.8 : 0), 3, 100)
    const list = HOMES.issues.list.filter(i => type.grow || !i.house)
    if (!h.issue && h.age > 5 && rng.chance(c.problem + Math.max(0, 65 - h.condition) / 220)) {
      const issue = rng.pick(list)
      const price = round(h.core * issue.share * rng.range(0.5, 1.1), 100)
      if (h.care === 'full') {
        cost += price
        h.history.push({ age: life.age, text: `Fixed: ${issue.name.toLowerCase()}, ${money(price)}` })
        say(life, 'home', `${cap(theHome(h.name))} needed ${money(price)} of work this year: ${issue.name.toLowerCase()}.`)
      } else {
        h.issue = issue.id
        h.issueCost = price
        say(life, 'bad', `${cap(theHome(h.name))} has a problem. ${issue.line} About ${money(price)} to fix, and it gets worse every year you leave it.`)
      }
    }
    h.value = homeValue(h)
    keepValue(h, life.age)
    cost += costsOf(life, h).total
    if (h.use === 'rent') {
      let got = yearlyRent(h) * (1 - c.vacancy)
      if (rng.chance(c.tenantTrouble)) {
        got *= 0.45
        h.condition = clamp(h.condition - 7, 3, 100)
        say(life, 'bad', rng.pick([`The tenants at ${theHome(h.name)} stopped paying in spring. It took the rest of the year to get it back, and it needed paint.`, `${cap(theHome(h.name))} sat empty for months between tenants.`, `The tenants at ${theHome(h.name)} left in the night. They took the dishwasher.`]))
      }
      rent += got
    }
  }
  const main = liveHome(life) ?? life.homes[0]
  if (main && life.world.homeGrowth <= -0.055) tell(life, 4, 'bad', `Home prices fell ${Math.round(-life.world.homeGrowth * 100)}%, so ${theHome(main.name)} is worth about ${money(round(main.value, 1000))} now.`)
  if (main && life.world.homeGrowth >= 0.075) tell(life, 4, 'good', `Home prices jumped ${Math.round(life.world.homeGrowth * 100)}%, so ${theHome(main.name)} is worth about ${money(round(main.value, 1000))} now.`)
  return { cost, rent }
}
/** What your home adds to a good day. */
export function homeJoy(life: Life): number {
  const work = (h: Home) => Math.min(4, sum(Object.keys(h.work).map(id => HOMES.renovations.find(r => r.id === id)?.joy ?? 0)))
  const main = liveHome(life)
  const joy = main ? homeType(main.typeId).happy * 0.75 * clamp(main.condition / 75, 0.4, 1.05) + work(main) - (main.issue ? 2 : 0) : 0
  return joy + Math.min(4, sum(life.homes.filter(h => h.use === 'empty').map(h => homeType(h.typeId).happy * 0.2)))
}
export const homeLooks = (life: Life) => { const h = liveHome(life); return h ? homeType(h.typeId).looks : 0 }
