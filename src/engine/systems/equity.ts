// Private equity, year by year: deals at work, a fund of your own, and life after you sell most of a business.
import { BUSINESSES, EQUITY as E, PEOPLE, WORLD, careerById } from '../data'
import { canBuy, feeOfFund, firstSize, fundStanding, nextSize, planOf, priceOf, raiseStanding, signOf, stakeInFund, worthOfDeal } from '../equity'
import { allFirms, firmOf, mineOf, proceeds, takeOf, withFirm, wholeOf } from '../firms'
import { missingLine } from '../req'
import { Rng, stream } from '../rng'
import type { FundDeal as Deal, Firm, Fund, Life } from '../types'
import { fillIn, bump, clamp, inline, money, news, round, say, sum, tell, uid, win } from '../util'
import { endJob, settleSale, takeJob } from './career'
import { meetCrew } from './contacts'
import { sync } from './firm'

const L = E.lines
const put = fillIn
const pct = (n: number) => `${Math.round(n * 100)}%`
const D = E.deal

// ---- Deals ----
/** Companies whose owners are ready to sell this year. Somebody you worked with may have brought one. */
function offersFor(life: Life, fund: Fund, rng: Rng): Deal[] {
  const used = new Set([...fund.deals, ...fund.done].map(d => d.name))
  const friend = life.contacts.filter(c => c.rel >= 60).sort((a, b) => b.rel - a.rel)[0]
  // One you built and sold can come up for sale again
  const mine = (life.sold ?? []).find(s => !s.share && life.turn - s.turn >= 3 && !used.has(s.name))
  const again = mine && rng.chance(WORLD.deal) ? mine : null
  return Array.from({ length: D.offers }, (_, i) => {
    const def = again && i === 1 ? careerById(again.careerId) : rng.pick(BUSINESSES.filter(b => b.brand))
    let name = again && i === 1 ? again.name : ''
    for (let n = 0; n < 6 && (!name || used.has(name)); n++) name = def.brand!.replace('{last}', rng.pick(PEOPLE.last)).replace('{first}', rng.pick(PEOPLE.first[rng.pick(['she', 'he'] as const)]))
    used.add(name)
    // A deal is a slice of the fund, so a bigger fund buys bigger companies
    const equity = round(fund.size * rng.range(0.13, 0.26), 100000)
    const times = Math.round(rng.range(D.times[0], D.times[1]) * 10) / 10
    const price = equity / (1 - D.debt)
    const by = i === 0 && friend && rng.chance(0.5) ? friend.name : undefined
    return { id: uid(life, 'deal'), name, careerId: def.id, since: life.turn, equity, debt: Math.round(price - equity), profit: Math.round(price / times), times, luck: Math.round(clamp(rng.normal(0, 0.8), -2, 2) * 100) / 100, plan: 'steady' as const, ...(by ? { by, known: true as const } : {}) }
  })
}
/** Your level at work, kept inside the lists in equity.json. */
const rankAt = (life: Life) => clamp(life.career.job?.level ?? 0, 0, E.work.size.length - 1)
const newFund = (life: Life, at: string, size: number): Fund => ({ at, size, total: size, left: size, since: life.turn, deals: [], done: [] })
/** One year for one company. False when the lenders end up with it. */
function dealYear(life: Life, d: Deal, rng: Rng): boolean {
  const plan = planOf(d)
  const age = life.turn - d.since
  const drift = plan.after !== undefined && age > 2 ? plan.after : plan.grow
  const step = D.grow + d.luck * D.luck + drift + ((d.skill ?? 55) - 55) / 800 + D.eco[life.world.phase as keyof typeof D.eco] + rng.normal(0, D.noise * plan.noise)
  d.was = d.profit
  d.profit = Math.round(Math.max(1000, d.profit * (1 + clamp(step, -0.4, 0.4))))
  d.times = Math.round(clamp(d.times + plan.times, 3, 12) * 100) / 100
  d.debt = Math.round(Math.max(0, d.debt - d.profit * D.pays))
  return d.debt < 1000 || d.profit * d.times > d.debt * D.bust
}
/** What a sale pays you: a slice of the gain at work, your carry and your own money back in your own firm. */
function paid(life: Life, fund: Fund, d: Deal, got: number): number {
  const gain = got - d.equity
  if (!fund.own) return Math.round(Math.max(0, gain) * E.work.carry[rankAt(life)])
  const O = E.own
  // Carry waits until everybody has their money back and a little more
  const back = sum(fund.done.map(x => x.got)), cost = sum(fund.done.map(x => x.paid))
  const now = back > cost * O.hurdle ? Math.max(0, Math.round((back - cost) * O.carry * O.team - (fund.carried ?? 0))) : 0
  fund.carried = (fund.carried ?? 0) + now
  life.money.cash += Math.round(got * (fund.put ?? 0) / fund.total)
  return now
}
function closeDeal(life: Life, fund: Fund, d: Deal, got: number): number {
  fund.deals = fund.deals.filter(x => x !== d)
  fund.done = [...fund.done, { name: d.name, careerId: d.careerId, paid: d.equity, got: Math.round(got), years: life.turn - d.since, age: life.age }].slice(-24)
  const w = { name: d.name, got: money(got), paid: money(d.equity), years: String(Math.max(1, life.turn - d.since)) }
  if (got < 1) {
    tell(life, 2, 'bad', put(L.bust, w))
    bump(life, 'reputation', fund.own ? -7 : -3)
    return 0
  }
  const mine = paid(life, fund, d, got)
  tell(life, 2, got >= d.equity ? 'good' : 'bad', `${put(L.sold, w)}${mine ? ` ${put(L.carry, { amount: money(mine) })}` : ''}`)
  const m = got / d.equity
  bump(life, 'reputation', m >= 2 ? 3 : m < 1 ? -4 : 1)
  if (mine > 500000) win(life, `Sold ${d.name} for ${money(got)}`, 72)
  return mine
}
/** Every company you look after has its year. Comes back with what sales paid you. */
export function dealsYear(life: Life): number {
  const job = life.career.job
  if (job?.careerId !== 'private_equity') { if (life.fund) shut(life); return 0 }
  if (life.fund && !life.fund.own && life.fund.at !== job.employer) delete life.fund
  const fund = (life.fund ??= newFund(life, job.employer, E.work.size[rankAt(life)]))
  const rng = stream(life, 'deals')
  let made = fund.paid ?? 0
  delete fund.paid
  for (const d of [...fund.deals]) {
    if (!dealYear(life, d, rng)) made += closeDeal(life, fund, d, 0)
    else if (life.turn - d.since >= (fund.own ? D.most : D.hold)) made += closeDeal(life, fund, d, worthOfDeal(d) * rng.range(D.sell[0], D.sell[1]))
  }
  // At work the firm's money never runs out
  if (!fund.own) { fund.size = fund.total = E.work.size[rankAt(life)]; fund.left = fund.size }
  fund.offers = offersFor(life, fund, rng)
  delete fund.studied
  // Somebody who never opens the page still gets asked now and then
  if (!fund.own && fund.deals.length < 3 && life.turn - (fund.last ?? -99) >= E.work.quiet && !life.pending.some(p => p.kind === 'deal')) {
    const C = E.cards.pick
    life.pending.push({
      id: uid(life, 'p'), kind: 'deal', title: C.title, text: C.text, data: {},
      options: [...fund.offers.map(d => ({ id: d.id, label: d.name, detail: `${money(priceOf(d))}, ${d.times} years of profit. ${signOf(d)}` })), { id: 'none', label: C.none }],
    })
    fund.last = life.turn
  }
  return made
}
/** How the deals you brought change the bonus at work. */
export function dealBonus(life: Life): number {
  const f = life.fund
  if (!f || f.own || !f.done.length) return 1
  const r = sum(f.done.slice(-4).map(d => d.got)) / Math.max(1, sum(f.done.slice(-4).map(d => d.paid)))
  return clamp(r / E.work.usual, E.work.bonus[0], E.work.bonus[1])
}
export function dealAct(life: Life, act: 'study' | 'buy' | 'plan' | 'lead' | 'sell', id: string, value?: string): string | null {
  const fund = life.fund
  if (!fund || life.career.job?.careerId !== 'private_equity') return 'You need a private equity job or a firm of your own.'
  const offer = fund.offers?.find(d => d.id === id)
  const d = fund.deals.find(x => x.id === id)
  if (act === 'study') {
    if (!offer) return 'That one is gone.'
    if (offer.known) return 'You already know what is in the books.'
    if ((fund.studied ?? 0) >= D.studies) return 'There is no time left this year to go through another one.'
    fund.studied = (fund.studied ?? 0) + 1
    offer.known = true
    say(life, 'work', put(L.study, { name: offer.name, sign: signOf(offer) }))
    return null
  }
  if (act === 'buy') {
    if (!offer) return 'That one is gone.'
    if (!canBuy(fund, offer)) return fund.deals.length >= E.own.deals ? 'You are looking after as many as you can.' : 'There is not enough left in the fund.'
    if (!fund.own && fund.bought === life.turn) return 'One deal a year is what the partners will hear.'
    fund.offers = fund.offers!.filter(x => x !== offer)
    fund.deals.push({ ...offer, since: life.turn })
    if (fund.own) fund.left -= offer.equity
    fund.last = fund.bought = life.turn
    say(life, 'work', put(fund.own ? L.bought : L.took, { name: offer.name, price: money(priceOf(offer)), at: fund.at }))
    return null
  }
  if (!d) return 'Your firm does not own that.'
  if (act === 'plan') {
    const plan = E.plans.find(p => p.id === value)
    if (!plan) return 'Pick a plan.'
    if (d.plan === plan.id) return 'That is already the plan.'
    d.plan = plan.id as Deal['plan']
    say(life, 'work', put(L.plan, { name: d.name, plan: inline(plan.label) }))
    return null
  }
  if (act === 'lead') {
    const c = life.contacts.find(x => x.id === value)
    if (!c || c.rel < 45) return 'They would need to know you better than that.'
    if (d.lead) return `${d.lead} already runs it.`
    const from = c.at
    c.was = [...(c.was ?? []), { title: c.title, at: c.at, to: life.age }].slice(-4)
    Object.assign(c, { at: d.name, title: 'Chief executive', happy: clamp(c.happy + 15, 0, 95), pay: Math.max(c.pay, 320000) })
    delete c.now
    d.lead = c.name
    d.skill = c.skill
    say(life, 'work', put(L.lead, { who: c.name, at: from, name: d.name }))
    return null
  }
  if (life.turn - d.since < D.least) return `Nobody pays more for something you bought ${life.turn === d.since ? 'this year' : 'last year'}. Give it ${D.least} years.`
  const mine = closeDeal(life, fund, d, worthOfDeal(d) * stream(life, `sell-${d.id}`).range(D.sell[0], D.sell[1]))
  // It comes with this year's pay, so the taxes work out
  fund.paid = (fund.paid ?? 0) + mine
  return null
}
export function resolveDeal(life: Life, option: string) { if (option !== 'none') dealAct(life, 'buy', option) }

// ---- Your own firm ----
export function startFund(life: Life, name?: string): string | null {
  const s = fundStanding(life)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const names = E.names.map(n => n.replace('{last}', life.last))
  const at = name && names.includes(name) ? name : names[0]
  const size = firstSize(life)
  const mine = Math.round(size * E.own.put)
  const fund: Fund = { ...newFund(life, at, size), own: true, n: 1, put: mine }
  life.money.cash -= mine
  takeJob(life, { careerId: 'private_equity', level: careerById('private_equity').levels.length - 1, title: E.titles.own, employer: at, pool: 'private_equity', pay: feeOfFund(fund), city: life.city, stressShift: 0, specialty: null }, true)
  life.career.job!.own = true
  // Nobody is above you here, just the two people who came along
  life.contacts = life.contacts.filter(c => !c.now)
  meetCrew(life)
  life.fund = fund
  fund.offers = offersFor(life, fund, stream(life, 'deals', 1))
  tell(life, 2, 'good', put(L.started, { firm: at, size: money(size), put: money(mine) }))
  win(life, `Started ${at}`, 78)
  return null
}
export function raiseFund(life: Life): string | null {
  const fund = life.fund
  const s = raiseStanding(life)
  if (!fund || s.status !== 'ready') return `${missingLine(s)}.`
  const next = nextSize(fund)
  fund.asked = life.turn
  if (!next) {
    say(life, 'bad', L.refused)
    bump(life, 'stress', 5)
    return null
  }
  const mine = Math.round(next * E.own.put)
  life.money.cash -= mine
  Object.assign(fund, { n: (fund.n ?? 1) + 1, size: next, total: fund.total + next, left: fund.left + next, put: (fund.put ?? 0) + mine })
  life.career.job!.pay = feeOfFund(fund)
  tell(life, 2, 'good', put(L.raised, { size: money(next) }))
  bump(life, 'reputation', 3)
  return null
}
/** The year at a firm of your own: the fee pays you, and nobody can let you go. */
export function ownYear(life: Life): { salary: number; bonus: number; other: number } {
  const job = life.career.job!
  const bonus = dealsYear(life)
  if (life.fund) job.pay = feeOfFund(life.fund)
  return { salary: job.pay, bonus, other: 0 }
}
/** You are not there any more. At work the deals stay behind. In your own firm they go to other owners. */
export function shut(life: Life) {
  const f = life.fund
  // A sale from this year has not been paid out yet
  if (f?.paid) {
    const keep = Math.round(f.paid * (1 - E.own.tax))
    life.money.cash += keep
    tell(life, 3, 'money', put(L.settled, { amount: money(keep) }))
  }
  // Nobody can buy a company for a place they left
  life.pending = life.pending.filter(p => p.kind !== 'deal')
  if (f?.own) {
    const back = Math.round(stakeInFund(life) * E.own.leave)
    life.money.cash += back
    tell(life, 2, 'work', put(L.closed, { firm: f.at, amount: money(back) }))
  }
  delete life.fund
}

/** Old saves: a managing partner's deals once had no prices, and your own firm once had a promotion to ask for. */
export function mendFund(life: Life) {
  const job = life.career.job, f = life.fund
  const real = (n: unknown) => typeof n === 'number' && Number.isFinite(n)
  if (job?.careerId !== 'private_equity') return
  if (job.own) {
    job.level = careerById(job.careerId).levels.length - 1
    job.title = E.titles.own
    delete job.seat
    if (f) job.pay = feeOfFund(f)
    life.pending = life.pending.filter(p => !(p.kind === 'interview' && p.data?.for === 'up'))
  }
  if (!f) return
  if (!f.own) f.size = f.total = f.left = E.work.size[rankAt(life)]
  f.deals = f.deals.filter(d => real(d.equity) && real(d.profit))
  f.done = f.done.filter(d => real(d.paid) && real(d.got))
  if (f.offers) f.offers = f.offers.filter(d => real(d.equity) && real(d.profit))
  if (!real(f.paid)) delete f.paid
}

// ---- After you sell most of it ----
/** The new owners put debt on it and a number to hit. */
export function underTerms(life: Life, f: Firm, by: string) {
  const A = E.after
  const profit = takeOf({ ...f, mine: 1 })
  f.pe = { by, since: life.turn, from: profit, debt: Math.round(profit * E.sale.debt), due: life.turn + stream(life, `pe-${f.id}`).int(A.years[0], A.years[1]), missed: 0 }
  sync(life)
}
export const targetOf = (life: Life, f: Firm) => Math.round(f.pe!.from * Math.pow(1 + E.after.target, Math.max(1, life.turn - f.pe!.since)))
/** What it earns before the new owners' debt. The number they watch. */
export const earnedFor = (f: Firm) => takeOf({ ...f, mine: 1, pe: undefined })
export function equityYear(life: Life) {
  if (life.fund && life.career.job?.careerId !== 'private_equity') shut(life)
  for (const { job } of [...allFirms(life)]) if (job.firm!.pe) withFirm(life, job.firm!.id, () => peYear(life))
  for (const s of [...(life.sold ?? [])]) {
    if (!s.share) continue
    const rng = stream(life, `kept-${s.name}`)
    s.worth = Math.round(s.worth! * (1 + clamp(rng.normal(0.03, 0.09), -0.3, 0.3)))
    if (life.turn < s.due!) continue
    const amount = Math.round(s.worth * s.share)
    const tax = Math.round(amount * 0.2)
    life.money.cash += amount - tax
    tell(life, 2, 'good', put(L.second, { firm: s.name, price: money(s.worth), share: pct(s.share), amount: money(amount) }))
    delete s.share; delete s.worth; delete s.due
  }
}
function peYear(life: Life) {
  const f = firmOf(life)
  const p = f?.pe
  if (!f || !p || life.turn <= p.since) return
  const A = E.after
  p.debt = Math.round(Math.max(0, p.debt * (1 - E.sale.back)))
  const [made, goal] = [earnedFor(f), targetOf(life, f)]
  if (made < goal * A.slack) {
    p.missed++
    if (p.missed > A.miss) return void replaced(life, f)
    tell(life, 3, 'bad', put(L.slow, { firm: f.name }))
    bump(life, 'stress', 5)
  } else {
    if (made >= goal && p.missed === 0 && life.turn < p.due) tell(life, 4, 'good', put(L.good, { firm: f.name }))
    p.missed = Math.max(0, p.missed - 1)
  }
  if (life.turn >= p.due && !life.pending.some(x => x.kind === 'peExit')) exitCard(life, f, made / goal)
  sync(life)
}
function exitCard(life: Life, f: Firm, how: number) {
  const A = E.after, C = E.cards.exit
  const word = how >= 1 ? 'hit' : how >= A.slack ? 'near' : 'short'
  const price = round(wholeOf(f, life.career.perf) * A[word], 10000)
  const amount = Math.round(price * mineOf(f))
  const w = { firm: f.name, price: money(price), share: pct(mineOf(f)), amount: money(amount), how: C[word] }
  const keep = (part: number) => money(proceeds(life, amount * part, part).keep)
  life.pending.push({
    id: uid(life, 'p'), kind: 'peExit', title: C.title, text: put(C.text, w), data: { firm: f.id, price },
    options: [{ id: 'go', label: C.go, detail: put(C.goNote, { keep: keep(1) }) }, { id: 'stay', label: C.stay, detail: put(C.stayNote, { keep: keep(0.499) }) }],
  })
}
export function resolveExit(life: Life, option: string, data: Record<string, unknown>) {
  withFirm(life, String(data.firm), () => {
    const f = firmOf(life)
    if (!f?.pe) return
    const amount = Math.round(Number(data.price) * mineOf(f))
    if (option === 'go') return void endJob(life, 'Sold it', amount)
    const q = proceeds(life, amount / 2, 0.499)
    settleSale(life, q)
    f.mine = Math.round(mineOf(f) * 500) / 1000
    underTerms(life, f, f.pe.by)
    tell(life, 1, 'good', put(L.second, { firm: f.name, price: money(Number(data.price)), share: pct(f.mine), amount: money(amount / 2) }))
  })
}
/** Too many bad years. The stake is still yours, the job is not. */
function replaced(life: Life, f: Firm) {
  const A = E.after
  const [share, worth] = [mineOf(f), Math.round(wholeOf(f, life.career.perf))]
  tell(life, 1, 'bad', put(L.replaced, { firm: f.name, share: pct(share) }))
  news(life, 'peReplaced', { firm: f.name })
  bump(life, 'happiness', A.mood)
  life.money.cash += f.fund
  life.sold = [...(life.sold ?? []), { name: f.name, careerId: f.careerId, places: f.places, to: f.pe!.by, turn: life.turn, price: 0, share, worth, due: life.turn + A.wait }].slice(-8)
  endJob(life, 'Handed over')
}
