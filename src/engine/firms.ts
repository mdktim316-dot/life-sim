// The math of a business you own: what it sells, what is left for you, and what it takes to make it bigger. Changes nothing.
import { teamOf } from './crew'
import { STAFF, BUSINESS, FIRMS, EQUITY, FORMS, LICENSES, LOANS, careerById, type CareerDef, type FirmKind } from './data'
import { helpSave } from './world'
import type { Firm, Life, Loan, Owned, Person, PersonWork, FirmParts } from './types'
import { atLeast, judge, must, whole, type Need, type Standing } from './req'
import { monthlyPayment } from './systems/loans'
import { clamp, money, round } from './util'

export const FIRM_LOAN = 'Business loan'
export const kindOf = (careerId: string): FirmKind => FIRMS.kinds[careerId]
/** The business that is your job, or the one being looked at when a page or an action points at another. */
export const firmOf = (life: Life): Firm | null => life.career.job?.firm ?? null
/** Every business you own, your main one first. */
export const allFirms = (life: Life): Owned[] => [...(life.career.job?.firm ? [{ job: life.career.job, perf: life.career.perf }] : []), ...life.firms]
export const firmCount = (life: Life) => life.firms.length + (firmOf(life) ? 1 : 0)
/** The same life seen from one of your businesses, so every page and every sum works for any of them. Changes nothing. */
export function viewAs(life: Life, id?: string): Life {
  const own = id ? life.firms.find(o => o.job.firm!.id === id) : undefined
  if (!own) return life
  const c = life.career
  const rest = c.job?.firm ? life.firms.map(o => (o === own ? { job: c.job!, perf: c.perf } : o)) : life.firms.filter(o => o !== own)
  return { ...life, firms: rest, career: { ...c, job: own.job, perf: own.perf, effort: 'mid', ...(c.job?.firm ? {} : { away: true }) } }
}
/** Runs something on one of your other businesses as if it were your job, then puts your job back. */
export function withFirm<T>(life: Life, id: string | undefined, run: () => T): T {
  const own = id ? life.firms.find(o => o.job.firm!.id === id) : undefined
  if (!own) return run()
  const c = life.career
  const { job, perf, effort, retired, retiredAge, unemployedYears } = c
  const at = life.firms.indexOf(own)
  const main: Owned | null = job?.firm ? { job, perf } : null
  if (main) life.firms[at] = main
  else {
    life.firms.splice(at, 1)
    c.away = true
  }
  Object.assign(c, { job: own.job, perf: own.perf, effort: 'mid' })
  try { return run() } finally {
    const back = c.job?.firm?.id === id ? [{ job: c.job!, perf: c.perf }] : []
    if (main) life.firms.splice(life.firms.indexOf(main), 1, ...back)
    else life.firms.splice(at, 0, ...back)
    delete c.away
    Object.assign(c, { job, perf, effort, retired, retiredAge, unemployedYears })
  }
}
/** The loan on one business. Older saves had one loan and one business, so nothing on it says which. */
export const loanOf = (life: Life, f: Pick<Firm, 'id'> | null = firmOf(life)): Loan | undefined => (f ? life.money.loans.find(l => l.name === FIRM_LOAN && (l.firm === undefined || l.firm === f.id)) : undefined)
export const S = FIRMS.several
/** Businesses you run yourself, besides this one, and the job you keep on the side of them. */
export const otherDuties = (life: Life) => life.firms.filter(o => o.job.firm!.boss === 'you').length
/** Somebody has to be there. You cannot be while you work for somebody else or after you retire. */
export const awayFrom = (life: Life) => !!life.career.away
/** What the rest of what you own does for this one. The same kind shares costs, and some kinds send each other customers. */
export function tieOf(life: Life, f: Pick<Firm, 'id' | 'careerId'>): { customers: number; costs: number; from: { name: string; line: string }[] } {
  const out = { customers: 0, costs: 0, from: [] as { name: string; line: string }[] }
  for (const { job } of allFirms(life)) {
    const o = job.firm!
    if (o.id === f.id) continue
    const same = o.careerId === f.careerId
    const link = same ? S.same : S.links.find(l => l.kinds.includes(o.careerId) && l.kinds.includes(f.careerId))
    if (!link) continue
    out.customers += link.customers
    out.costs += link.costs
    out.from.push({ name: o.name, line: link.line })
  }
  return { ...out, customers: Math.min(S.most, out.customers), costs: Math.min(S.most, out.costs) }
}
export const bossOf = (f: Firm) => FIRMS.bosses.find(b => b.id === f.boss)!
export const staffing = (f: Firm) => FIRMS.staff.find(s => s.id === f.staff)!
export const keeping = (f: Firm) => FIRMS.keep.find(k => k.id === f.keep)!

const middleOf = (careerId: string) => careerById(careerId).levels[0].pay[1]
/** How many normal places' worth of customers this many places bring, and how much of the profit reaches you. */
const reach = (kind: FirmKind, n: number) => 1 + Math.pow(Math.max(0, n - 1), kind.bend ?? FIRMS.bend) / Math.pow(1 + (n - 1) / kind.market, (kind.bend ?? FIRMS.bend) - FIRMS.bend + FIRMS.crowd)
/** Once it is this big, new places start taking customers from your own. */
export const crowded = (f: Firm) => f.places > kindOf(f.careerId).market * 0.4
/** The first place pays you for being there. Every one after it earns its margin on what it sells. */
export const scaleOf = (careerId: string, n: number) => { const k = kindOf(careerId); return 1 + (k.margin * k.sales / middleOf(careerId)) * (reach(k, n) - 1) }
const buzz = (rep: number) => FIRMS.rep.low + rep / FIRMS.rep.per

// ---- The name ----
const B = FIRMS.brand
/** Points a year the name gains, or loses. */
export const brandStep = (rep: number, places: number) => (rep < B.under ? (rep - B.under) * B.drop : Math.max(0, rep - B.over) * B.gain + Math.log10(places) * B.size)
/** A business from before names were kept gets what its years would have built. */
export const brandOf = (f: Firm) => f.brand ?? clamp(f.years * Math.max(0, brandStep(f.rep, f.places)), 0, 90)
export const stageOf = (f: Firm) => B.stages.filter(s => brandOf(f) >= s.from && f.places >= s.places).at(-1)!
export const nextStage = (f: Firm) => B.stages[B.stages.indexOf(stageOf(f)) + 1] ?? null
export const habitsOf = (f: Firm) => FIRMS.habits.filter(h => f.habits?.includes(h.id))
export const mineOf = (f: Firm) => f.mine ?? 1

/** What the business makes in a normal year before whoever runs it and anything you give back. */
export const profitOf = (f: Firm) => f.base * scaleOf(f.careerId, f.places) * buzz(f.rep) * (1 + stageOf(f).customers) * staffing(f).take * (1 + (f.tie?.customers ?? 0) + (f.tie?.costs ?? 0)) * (1 + (f.crewFx?.boost ?? 0))
/** The same product, one named piece at a time, and what comes off it. */
export function partsOf(f: Firm, luck: number, empty: number): FirmParts {
  const n = (x: number) => Math.round(x * 10000) / 10000
  return {
    gross: [['each', f.base], ['places', n(scaleOf(f.careerId, f.places))], ['rep', n(buzz(f.rep) * (1 + stageOf(f).customers))], ['staff', n(staffing(f).take)], ['tie', n(1 + (f.tie?.customers ?? 0) + (f.tie?.costs ?? 0))], ['crew', n(1 + (f.crewFx?.boost ?? 0))]],
    less: [['boss', Math.round(bossCost(f) + seatOf(f))], ['habits', Math.round(habitCost(f))], ['extra', Math.round(extraOf(f) + (f.crewFx?.extra ?? 0))], ['fill', Math.round(empty)]], luck: n(luck),
  }
}
export const habitCost = (f: Firm, list = habitsOf(f)) => profitOf(f) * list.reduce((n, h) => n + h.cost, 0)
export const bossCost = (f: Firm, boss = bossOf(f)) => (boss.id === 'you' ? 0 : Math.max(boss.least, profitOf(f) * boss.share))
/** Once investors own more than half, they pay you a salary to keep running it. */
export const seatOf = (f: Firm) => { const s = FIRMS.sale.seat; return mineOf(f) < 0.5 ? clamp(profitOf(f) * s.share, s.least, s.most) : 0 }
// ---- What kind it is on paper ----
export const formOf = (f: Pick<Firm, 'form'>) => FORMS.list.find(x => x.id === (f.form ?? 'llc'))!
export const taxedAs = (f: Pick<Firm, 'form' | 'asS'>) => (formOf(f).id === 'llc' && f.asS ? 's' : formOf(f).tax)
export const formName = (f: Pick<Firm, 'form' | 'asS'>) => (formOf(f).id === 'llc' && f.asS ? FORMS.sTax.name : formOf(f).name)
export const formFee = (f: Pick<Firm, 'form' | 'asS'>) => formOf(f).fee + (formOf(f).id === 'llc' && f.asS ? FORMS.sTax.fee : 0)
export const coverOf = (f: Firm) => FORMS.cover.find(c => c.id === (f.cover ?? 'basic'))!
/** Filings and insurance past what a plain LLC with basic insurance pays, which the running costs already hold. */
/** Interest and payback on the debt a private equity owner put on it. */
export const peCost = (f: Firm) => (f.pe ? f.pe.debt * (EQUITY.sale.rate + EQUITY.sale.back) : 0)
export const savedOn = (f: Firm) => (f.help?.ids ?? []).reduce((n, id) => n + helpSave(id, salesOf(f)), 0)
export const extraOf = (f: Firm) => peCost(f) - savedOn(f) + formFee(f) - formOf({}).fee + (coverOf(f).cost ? salesOf(f) * coverOf(f).cost : 0)
/** A fair salary for the owner of a corporation. The rest of the year comes home another way. */
export const wageOf = (f: Firm, take = takeOf(f)) => Math.round(Math.min(take, Math.max(FORMS.wage.least, Math.min(FORMS.wage.most, take * FORMS.wage[f.boss]))))
/** Where your part of a year goes. salary owes payroll tax, dist is taxed like income without it, div is a dividend. tax is what the business pays, and stay is what is left inside after that. */
export function payOut(f: Firm, take = takeOf(f)) {
  const how = taxedAs(f)
  if (how === 'pass') {
    const kept = Math.round(take * keeping(f).share)
    const tax = Math.round(kept * FIRMS.taxes.rate)
    return { salary: take - kept, dist: 0, div: 0, kept, tax, corp: 0, stay: kept - tax }
  }
  const wage = wageOf(f, take)
  if (how === 's') {
    const kept = Math.min(take - wage, Math.round(take * keeping(f).share))
    const tax = Math.round(kept * FIRMS.taxes.rate)
    return { salary: wage, dist: take - wage - kept, div: 0, kept, tax, corp: 0, stay: kept - tax }
  }
  const corp = Math.round((take - wage) * FORMS.tax.corp)
  const kept = Math.min(take - wage - corp, Math.round(take * keeping(f).share))
  return { salary: wage, dist: 0, div: take - wage - corp - kept, kept, tax: corp, corp, stay: kept }
}
/** Profit in a normal year for everybody who owns it. */
export const earnsOf = (f: Firm) => Math.max(1000, profitOf(f) - bossCost(f) - habitCost(f) - seatOf(f) - extraOf(f) - (f.crewFx?.extra ?? 0))
/** What comes home in a normal year, once what you leave inside has stayed there. */
export const homeOf = (f: Firm) => { const p = payOut(f); return p.salary + p.dist + p.div }
/** Your part of a normal year. */
export const takeOf = (f: Firm) => Math.round(Math.max(1000, earnsOf(f) * mineOf(f) + seatOf(f)))
/** What customers pay in a normal year. A better run place sells more, and there is always something left for the staff. */
export function salesOf(f: Firm): number {
  const k = kindOf(f.careerId)
  const seen = k.sales * reach(k, f.places) * buzz(f.rep) * (1 + stageOf(f).customers) * (1 + (f.tie?.customers ?? 0)) * Math.sqrt(f.base / middleOf(f.careerId))
  return round(Math.max(seen, leastSales(f, profitOf(f))), 1000)
}
const leastSales = (f: Firm, before: number) => { const k = kindOf(f.careerId); return Math.max(before / Math.max(0.05, 1 - k.goods - k.other - 0.03), (before + fairWages(f)) / (1 - k.goods - k.other)) }
/** About what a full crew at every place costs at the going rate. The first shop gets by on you. */
function fairWages(f: Firm): number {
  const { rungs } = STAFF.kinds[f.careerId]
  const each = rungs.reduce((n, r) => n + r.per * (r.c ? careerById(r.c[0]).levels[r.c[1]].pay[1] : r.pay!), 0)
  const rest = Math.max(0, kindOf(f.careerId).staff * staffing(f).people - rungs.reduce((n, r) => n + r.per, 0))
  const first = rungs[0].c ? careerById(rungs[0].c[0]).levels[rungs[0].c[1]].pay[1] : rungs[0].pay!
  return (each + rest * first * STAFF.way.part) * STAFF.way.fair * (f.places - 1)
}
/** Where a year of sales went, down to the profit. The staff get what is left once everything else is counted. */
export function splitOf(f: Firm, sales = salesOf(f), earns = earnsOf(f)) {
  const k = kindOf(f.careerId)
  const boss = Math.round(bossCost(f) + seatOf(f))
  const habits = Math.round(habitCost(f))
  const profit = Math.round(earns)
  const extra = Math.round(extraOf(f))
  const total = Math.round(Math.max(sales, leastSales(f, profit + boss + habits + Math.max(0, extra))))
  const goods = Math.round(total * k.goods)
  const wages = Math.round(Math.max(total * 0.02, total * (1 - k.goods - k.other) - boss - habits - profit - extra))
  return { sales: total, goods, wages, boss, habits, profit, other: total - goods - wages - boss - habits - profit }
}
export const placesWord = (f: Pick<Firm, 'careerId' | 'places'>, n = f.places) => `${n} ${n === 1 ? kindOf(f.careerId).place : kindOf(f.careerId).places}`

/** Titles come with size. The last ones are for a business the whole country knows. */
const steps = (def: CareerDef) => (kindOf(def.id).at ?? FIRMS.at).slice(0, def.levels.length)
export const levelFor = (def: CareerDef, places: number) => Math.max(0, steps(def).filter(n => places >= n).length - 1)
export const placesFor = (def: CareerDef, level: number) => steps(def)[level]
export const titleFor = (def: CareerDef, places: number) => (places >= FIRMS.national ? kindOf(def.id).national : def.levels[levelFor(def, places)].title)
/** What each step on the ladder pays, from the first one and the size it takes. */
export function firmPay(def: CareerDef, level: number): [number, number, number] {
  return level ? firmPayAt(def, placesFor(def, level)) : def.levels[0].pay
}
export function firmPayAt(def: CareerDef, places: number): [number, number, number] {
  const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= places)!
  const up = scaleOf(def.id, places) * (1 - boss.share)
  return def.levels[0].pay.map(p => round(p * up, 1000)) as [number, number, number]
}

/** A business we only know the title and pay of: one from an old save, or one a grown child already had. */
export function firmFrom(careerId: string, level: number, name: string, pay: number, years: number): Firm {
  const def = careerById(careerId)
  const places = placesFor(def, Math.min(level, def.levels.length - 1))
  const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= places)!.id
  const f: Firm = { id: `biz-${careerId}`, careerId, name, places, years, base: pay, first: pay, rep: 50, staff: 'right', boss, keep: 'home', fund: 0, top: 0, most: places }
  // Whoever runs it has a lowest price, so it takes a few tries to land on the same pay
  for (let i = 0; i < 12; i++) f.base = Math.max(1000, f.base * (pay / takeOf(f)))
  f.base = f.first = Math.round(f.base)
  f.top = salesOf(f)
  return f
}
// ---- What is inside it ----
export const stockEach = (careerId: string) => { const k = kindOf(careerId); return round(k.goods * k.sales * k.stock, 100) }
/** Shelves and equipment. Repairs keep the equipment from ever being worth nothing. */
export const stockOf = (f: Firm) => f.stock ?? stockEach(f.careerId) * f.places
const newGear = (f: Firm, n: number) => Math.max(0, kindOf(f.careerId).cost - stockEach(f.careerId)) * n
export const gearFloor = (f: Firm) => newGear(f, f.places) * 0.35
export const gearOf = (f: Firm) => f.gear ?? Math.round(newGear(f, f.places) * 0.55)

// ---- What a buyer would pay ----
const SALE = FIRMS.sale
/** 0 for a small one and 1 for a big one, by the money in it. */
const sizeOf = (n: number) => clamp(Math.log10(Math.max(1, n) / SALE.small) / Math.log10(SALE.large / SALE.small), 0, 1)
/** How sales have grown a year, over the years on the books. */
export function growthOf(f: Firm): number {
  const b = f.books ?? []
  return b.length < 2 ? 0 : Math.pow(b.at(-1)!.sales / Math.max(1, b[0].sales), 1 / (b.length - 1)) - 1
}
/** Everything that moves the price, each as a number to multiply by. */
export function priceParts(f: Firm, perf: number) {
  const k = kindOf(f.careerId)
  const [low, high] = SALE.growthRange
  // Debt that is almost paid off does not make it worth less
  f = f.pe ? { ...f, pe: undefined } : f
  return {
    profit: Math.max(0, takeOf({ ...f, mine: 1 })),
    times: k.times[0] + (k.times[1] - k.times[0]) * sizeOf(takeOf({ ...f, mine: 1 })),
    rep: SALE.rep[0] + (SALE.rep[1] - SALE.rep[0]) * (f.rep / 100),
    brand: 1 + SALE.brand * B.stages.indexOf(stageOf(f)),
    runs: SALE.runs[f.boss] * clamp(perf / 70, 0.8, 1.08),
    years: Math.min(1, (f.years + 0.5) / 3) * Math.min(SALE.yearsMost, 1 + SALE.years * f.years),
    growth: clamp(1 + growthOf(f) * SALE.growth, low, high),
  }
}
/** All of it, before debt, without what is saved inside. */
export function wholeOf(f: Firm, perf: number): number {
  // Nobody buys one in its first year
  if (!f.years) return 0
  const p = priceParts(f, perf)
  // Equipment and shelves are worth something even when the profit is not
  const things = gearOf(f) * SALE.gear + stockOf(f) * SALE.stock
  return Math.max(p.profit * p.times * p.rep * p.brand * p.runs * p.years * p.growth, things)
}
/** What your part of it would bring. */
export const valueOf = (f: Firm, perf: number) => round(wholeOf(f, perf) * mineOf(f) + f.fund, 100)
/** The price, and everything that comes out of it before it is yours. part is the share of what you own. */
export function proceeds(life: Life, price: number, part = 1) {
  const f = firmOf(life)!
  const fee = Math.round(price * (SALE.fee[0] + (SALE.fee[1] - SALE.fee[0]) * sizeOf(price)))
  const basis = (gearOf(f) + stockOf(f)) * mineOf(f) * part + (part === 1 ? f.fund : 0)
  const tax = Math.round(Math.max(0, price - fee - basis) * SALE.tax)
  const owed = loanOf(life)?.balance ?? 0
  // The bank wants to be paid when the business changes hands. A small investor changes nothing
  const debt = part < 0.5 ? 0 : Math.round(Math.min(owed, price - fee - tax))
  return { price: Math.round(price), fee, tax, debt, keep: Math.round(price) - fee - tax - debt }
}

// ---- Getting bigger ----
export type FirmPay = 'cash' | 'loan'
const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? '' : 's'}`
/** What n more cost. A good name gets better leases and better prices. */
export const openCost = (f: Firm, n: number) => round(kindOf(f.careerId).cost * (1 - (f.help?.open ?? 0)) * (1 - stageOf(f).cost - (f.rep - FIRMS.rep.start) * FIRMS.rep.cost), 100) * n
/** Your part of that. Whoever owns the rest pays theirs. */
export const yourCost = (f: Firm, n: number) => Math.round(openCost(f, n) * mineOf(f))
export const downOf = (f: Firm, n: number, pay: FirmPay) => (pay === 'cash' ? yourCost(f, n) : Math.round(yourCost(f, n) * stageOf(f).down))
export const bossFor = (f: Firm, places: number) => { const now = bossOf(f); return now.limit === null || now.limit >= places ? now : FIRMS.bosses.find(b => b.limit === null || b.limit >= places)! }
const openedNow = (life: Life, f: Firm) => (f.opened?.turn === life.turn ? f.opened.n : 0)
/** How many a year it can open and still look after, before it starts to be a gamble. */
export function safePace(f: Firm, before = f.places): number {
  const o = FIRMS.open
  const share = clamp(o.calm + (f.rep - FIRMS.rep.start) * o.safe, 0.05, o.most) + stageOf(f).safe
  return Math.max(1, Math.round(before * share * (f.hot ? FIRMS.hot.safe : 1)))
}
/** Odds that some of the new ones fail, for this many in one year. */
export const rushOdds = (f: Firm, n: number, before = f.places) => { const over = n / safePace(f, before) - 1; return over <= 0 ? 0 : clamp(over * FIRMS.open.odds * stageOf(f).risk, 0.05, 0.92) }
export type RushWord = 'Steady' | 'A stretch' | 'Risky' | 'Reckless'
/** Everything about opening n more, before you say yes. */
export function growPlan(life: Life, n: number, pay: FirmPay) {
  const f = firmOf(life)!
  const done = openedNow(life, f)
  const boss = bossFor(f, f.places + n)
  const then: Firm = { ...f, places: f.places + n, boss: boss.id }
  const odds = rushOdds(f, n + done, f.places - done)
  const down = downOf(f, n, pay)
  const loan = yourCost(f, n) - down
  const word: RushWord = odds === 0 ? 'Steady' : odds < 0.25 ? 'A stretch' : odds < 0.6 ? 'Risky' : 'Reckless'
  return {
    cost: openCost(f, n), yours: yourCost(f, n), down, loan, yearly: loan > 0 ? firmLoanYear(life, loan, rateOf(f)) - firmLoanYear(life) : 0,
    people: teamOf(then) - teamOf(f), boss: boss.id === f.boss ? null : boss, safe: safePace(f, f.places - done), odds, word,
    lose: odds ? [Math.max(1, Math.round((n + done) * FIRMS.open.low)), Math.max(1, Math.round((n + done) * FIRMS.open.high))] as const : null,
    bill: Math.round(openCost(f, 1) * FIRMS.open.bill), now: takeOf(f), take: takeOf(then), fill: fillOf(f),
  }
}
/** How much of a normal year a new place makes in its first one. */
export const fillOf = (f: Firm) => (f.hot ? 1 : clamp(FIRMS.open.fill + (f.rep - FIRMS.rep.start) * FIRMS.open.fillRep + stageOf(f).fill, 0.05, 1))
/** The most you can pay for or borrow for today. */
export function mostOpen(life: Life, pay: FirmPay): number {
  const ok = (n: number) => openStanding(life, n, pay).status === 'ready'
  if (!firmOf(life) || !ok(1)) return 0
  let [low, high] = [1, 2]
  while (high < 100000 && ok(high)) [low, high] = [high, high * 2]
  while (high - low > 1) { const mid = Math.floor((low + high) / 2); if (ok(mid)) low = mid; else high = mid }
  return low
}
/** The rate a new business loan would get. */
export const rateOf = (f: Firm) => LOANS.practice.rate - stageOf(f).rate - (f.help?.rate ?? 0)
/** Yearly payments on the business loan, with this much more borrowed and the clock started over. */
export function firmLoanYear(life: Life, more = 0, rate = LOANS.practice.rate): number {
  const now = loanOf(life)
  if (!more) return (now?.payment ?? 0) * 12
  const all = (now?.balance ?? 0) + more
  return monthlyPayment(all, ((now?.balance ?? 0) * (now?.rate ?? 0) + more * rate) / all, BUSINESS.loanYears * 12) * 12
}
/** Payments for a year on a business loan of this size. */
export const firmLoanCost = (amount: number) => monthlyPayment(amount, LOANS.practice.rate, BUSINESS.loanYears * 12) * 12
/** What it takes to open n more: the money, and a bank that says yes. Nothing else stops you. */
export function openStanding(life: Life, n: number, pay: FirmPay): Standing {
  const f = firmOf(life)!
  const o = FIRMS.open
  const down = downOf(f, n, pay)
  const loan = yourCost(f, n) - down
  const needs: Need[] = [atLeast(pay === 'cash' ? 'The money' : 'Your part of the money', down, f.fund + life.money.cash, 0, money, f.fund ? `${money(f.fund)} of it is in the business already.` : 'Your cash, or what you saved in the business.')]
  if (loan > 0) {
    needs.push(atLeast('Credit score', o.credit, life.credit, 0, whole, 'Paying everything on time raises it.'))
    const now = takeOf(f)
    const later = takeOf({ ...f, places: f.places + n, boss: bossFor(f, f.places + n).id })
    needs.push(atLeast('A normal year, for the bank', firmLoanYear(life, loan, rateOf(f)) * o.cover, now + Math.max(0, later - now) / 2, 0, money, `They want it to cover the payments ${o.cover} times over, and they count half of what the new ones will make.`))
  }
  return judge(needs)
}
/** An owner gets no review. This is how the place runs, from the same number a boss would grade. */
export const runWord = (perf: number) => FIRMS.runs.words.find(w => perf >= w.from)!.word
/** Hiring someone to run it has to leave you something. */
export function bossStanding(life: Life, id: Firm['boss']): Standing {
  const f = firmOf(life)!
  const boss = FIRMS.bosses.find(b => b.id === id)!
  const left = takeOf({ ...f, boss: id })
  const needs: Need[] = []
  if (boss.limit !== null && boss.limit < f.places) needs.push(must('Size', false, placesWord(f), 'Too big for that now.', `${boss.limit} or fewer`))
  if (id === 'you' && awayFrom(life)) needs.push(must('Your time', false, life.career.retired ? 'You are retired' : 'You have a job', 'Somebody has to be there while you are not.', 'Free for it'))
  if (id !== 'you') needs.push(atLeast('Left for you in a normal year', awayFrom(life) || life.firms.length ? S.least : FIRMS.keepLeast.amount, left, 0, money, 'A bigger or better run business can pay for it.'))
  return judge(needs)
}
export const yearsWord = (n: number) => plural(n, 'year')
/** Fewer hours and less on your mind once somebody else opens up in the morning. */
export function firmLoad(life: Life): { hours: number; stress: number } {
  const f = firmOf(life)
  const out = f ? { hours: bossOf(f).hours, stress: bossOf(f).stress + staffing(f).stress } : { hours: 0, stress: 0 }
  // The others take time too, far more when nobody runs them for you
  for (const { job } of life.firms) {
    const run = job.firm!.boss === 'you'
    out.hours += run ? S.hours : S.watch
    out.stress += run ? S.stress : 0
  }
  return out
}

// ---- Family in the business ----
/** The licenses a job like this one takes, by the level they reached. */
export function licensesFor(careerId: string, level: number): string[] {
  const def = careerById(careerId)
  const first = Math.min(...def.entries.map(e => e.level))
  const doors = def.entries.filter(e => e.level === first)
  const every = level >= first ? (doors[0].when.license ?? []).filter(l => doors.every(d => d.when.license?.includes(l))) : []
  return [...new Set([...every, ...def.levels.slice(0, level + 1).flatMap(l => (l.needs?.license as string[] | undefined) ?? [])])]
}
/** What the job a person had says they are licensed to do. A journeyman can run the family's trucks. */
const holds = (p: Person, license: string) => {
  const work = p.kid?.firm?.before ?? p.work ?? p.was
  const have = work ? licensesFor(work.careerId, work.level) : []
  return have.includes(license) || (license === 'master_electrician' && have.includes('journeyman'))
}
const asked = (def: CareerDef) => licensesFor(def.id, 0)
export const mayRun = (p: Person, f: Firm) => asked(careerById(f.careerId)).every(l => holds(p, l))
const K = FIRMS.kin
export const kinPay = (f: Firm) => round(clamp(f.base * K.pay * Math.pow(f.places, 0.3), K.least, K.most), 500)
/** Kids who work for you, longest first. */
export const kinIn = (life: Life) => life.people.filter(p => p.alive && p.role === 'child' && p.kid?.firm && !p.kid.firm.owns && p.kid.firm.at === firmOf(life)?.name).sort((a, b) => a.kid!.firm!.since - b.kid!.firm!.since)
/** Kids who own what you handed them. */
export const kinOwners = (life: Life) => life.people.filter(p => p.alive && p.role === 'child' && p.kid?.firm?.owns)
export function joinStanding(life: Life, p: Person): Standing {
  const f = firmOf(life)!
  const needs: Need[] = [must('Done with school', !p.kid?.school, p.kid?.school ? 'Still a student' : 'Yes'), atLeast('Closeness', K.close, p.rel, 0, whole, 'Time together raises it.')]
  for (const l of asked(careerById(f.careerId))) needs.push(must(LICENSES[l], holds(p, l), holds(p, l) ? 'Yes' : 'No', 'You can not teach this one at the kitchen table.'))
  if (p.work) needs.push(atLeast('Pay they would come for', round(p.work.pay * 0.9, 500), kinPay(f), 0, money, 'A bigger business can pay more.'))
  return judge(needs)
}
export function handStanding(life: Life, p: Person): Standing {
  return judge([
    atLeast('Your age', K.age, life.age, 0, whole), atLeast('Years in the business', K.years, life.turn - (p.kid?.firm?.since ?? life.turn), 0, whole, 'They have to know where everything is.'),
    atLeast('Closeness', K.hand, p.rel, 0, whole, 'Time together raises it.'),
  ])
}
/** The job of somebody who owns this. */
export function ownerWork(f: Firm): PersonWork {
  const def = careerById(f.careerId)
  return { careerId: f.careerId, level: levelFor(def, f.places), pay: takeOf(f), title: titleFor(def, f.places) }
}
/** Who takes over if you die while it is still yours. Nobody in the business means it gets sold. */
export const successorOf = (life: Life): Person | null => (firmOf(life) ? kinIn(life)[0] ?? null : null)
const loanOn = (life: Life) => loanOf(life)?.balance ?? 0
/** The part of the business that is really yours, once its loan is paid. */
export const equityOf = (life: Life) => (firmOf(life) ? Math.max(0, valueOf(firmOf(life)!, life.career.perf) - loanOn(life)) : 0)
/** Every business that already has a child of yours working in it, and what it is worth to them. */
export const firmTakers = (life: Life) => allFirms(life).flatMap(({ job }) => {
  const at = viewAs(life, job.firm!.id)
  const who = successorOf(at)
  return who ? [{ who, firm: job.firm!, equity: equityOf(at), loan: Math.round(loanOf(at)?.balance ?? 0), perf: at.career.perf }] : []
})
export const cutOf = (p: Person) => p.kid!.firm!.paid ? 0 : round(takeOf(p.kid!.firm!.owns!) * K.cut, 100)
export const kinCut = (life: Life) => kinOwners(life).reduce((n, p) => n + cutOf(p), 0)

/** The one a page should show: the one asked for, or your main one. */
export const pickFirm = (life: Life, id?: string): Life | null => {
  const own = allFirms(life)
  const hit = id ? own.find(o => o.job.firm!.id === id) : own[0]
  return hit ? viewAs(life, hit.job.firm!.id) : null
}
/** What a new one would bring home in a normal year with a manager in it from the first day. */
export function withManager(careerId: string, pay: number) {
  const f = { careerId, base: pay, places: 1, rep: FIRMS.rep.start, staff: 'right', keep: 'home', boss: 'you' } as Firm
  f.base = pay * pay / Math.max(1, takeOf(f))
  return takeOf({ ...f, boss: 'manager' })
}

/** A buyer's row, for a bid that carries the name of the firm behind it. */
export const buyerRow = (id: string) => SALE.buyers.find(b => b.id === id.split(':')[0])!
export const partOf = (b: { id: string; part?: number }) => b.part ?? buyerRow(b.id).part
