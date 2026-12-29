import { EVENTS, NAMES, PEOPLE, balance, carName, cityById, eventById } from '../data'
import { homeValue, liveHome, theHome } from './homes'
import type { Amount, EventChoice, Fx, GameEvent, Life, LogKind, Outcome } from '../types'
import { bump, clamp, inline, money, regret, round, say, uid, win } from '../util'
import { hash, Rng, stream } from '../rng'
import { hasHealthCover, meets } from '../cond'
import { addLoan } from './loans'
import { charge } from './wallet'
import { endJob, offerCard, openingStanding, promote } from './career'
import { accident } from './cars'
import { bankruptcy } from './money'

type Ctx = Record<string, string>

function amountOf(life: Life, a: Amount, rng: Rng, ctx: Ctx): number {
  if (typeof a === 'number') return a
  if (typeof a === 'string') {
    const m = /^(-?)(\w+)(?:\*([\d.]+))?$/.exec(a)
    if (!m || !(m[2] in ctx)) return 0
    return (m[1] ? -1 : 1) * Number(ctx[m[2]]) * (m[3] ? Number(m[3]) : 1)
  }
  if (Array.isArray(a)) return round(rng.range(a[0], a[1] ?? a[0]), Math.abs(a[0]) >= 2000 ? 100 : 10)
  const sheet = life.money.sheet
  const income = Math.max(life.career.job?.pay ?? 0, sheet ? sheet.salary + sheet.bonus + sheet.other : 0)
  const raw = (a.income ?? 0) * income + (a.cash ?? 0) * Math.max(0, life.money.cash) + (a.brokerage ?? 0) * life.money.brokerage
  return round(clamp(raw, a.min ?? 0, a.max ?? 1e9), 50)
}

/** Names and numbers that stay the same for the life of a story. */
function makeCtx(life: Life, event: GameEvent, rng: Rng, carried: Ctx = {}): Ctx {
  const alive = (roles: string[]) => life.people.filter(p => p.alive && roles.includes(p.role))
  const friends = alive(['friend']).sort((a, b) => b.rel - a.rel)
  const parents = alive(['mother', 'father']).sort((a, b) => b.rel - a.rel)
  const siblings = alive(['sibling'])
  const car = life.garage[0]
  const ctx: Ctx = {
    friend: friends[0]?.name.split(' ')[0] ?? 'an old friend', parent: parents[0] ? `your ${parents[0].role}` : 'your aunt', parentName: parents[0]?.name.split(' ')[0] ?? '',
    boss: life.career.job?.boss ?? 'your manager', bossFirst: life.career.job?.boss.split(' ')[0] ?? 'your manager', employer: life.career.job?.employer ?? 'work', city: cityById(life.city).name,
    school: life.edu.current?.schoolName ?? life.edu.k12?.name ?? 'school', sibling: siblings[0]?.name.split(' ')[0] ?? 'your cousin', car: car ? carName(car.modelId) : 'car', home: life.homes.length ? theHome((liveHome(life) ?? life.homes[0]).name).slice(4) : 'house', fictional: rng.pick(NAMES.fictional), fictionalHospital: rng.pick(NAMES.fictionalHospitals),
    coworker: rng.pick(['Dana', 'Marcus', 'Priya', 'Owen', 'Teresa', 'Kenji', 'Renee', 'Andre', 'Nora', 'Felix']), title: life.career.job ? inline(life.career.job.title) : '', ...carried,
  }
  for (const [key, amount] of Object.entries(event.amounts ?? {})) if (!(key in carried)) ctx[key] = String(amountOf(life, amount, rng, ctx))
  return ctx
}
export const fill = (text: string, ctx: Ctx) =>
  text.replace(/\{(\w+)\}/g, (_, key: string) => (key in ctx ? (/^-?\d+(\.\d+)?$/.test(ctx[key]) ? money(Number(ctx[key])) : ctx[key]) : key)).replace(/(^|[.!?]\s+)(your|an) /g, (_, a: string, b: string) => `${a}${b[0].toUpperCase()}${b.slice(1)} `)

export function applyFx(life: Life, fx: Fx, rng: Rng, ctx: Ctx) {
  for (const [key, by] of Object.entries(fx.stats ?? {})) bump(life, key as keyof Life['stats'], by as number)
  if (fx.cash !== undefined) {
    const n = amountOf(life, fx.cash, rng, ctx)
    if (n >= 0) life.money.cash += n
    else {
      const how = charge(life, -n)
      if (how === 'card') say(life, 'money', `${money(-n)} was more than you had in the bank, so part of it went on the card.`)
      if (how === 'investments') say(life, 'money', 'You sold investments to cover it.')
      if (how === 'retirement') say(life, 'money', 'It came out of your retirement savings.')
    }
  }
  if (fx.medical !== undefined) {
    const bill = Math.abs(amountOf(life, fx.medical, rng, ctx))
    const cap = balance(life).healthInsurance.outOfPocketMax
    const covered = hasHealthCover(life)
    const pay = covered ? Math.min(cap, 400 + bill * 0.2) : bill
    say(life, 'money', covered ? `The bill was ${money(bill)}. Insurance left you with ${money(pay)}.` : `You had no insurance. All ${money(bill)} was yours.`)
    if (!covered && bill > 8000) regret(life, 'Went without health insurance the year you needed it', 35)
    charge(life, pay, 'Medical debt')
  }
  if (fx.loan !== undefined) {
    const n = amountOf(life, fx.loan, rng, ctx)
    life.money.cash += n
    addLoan(life, 'personal', 'Personal loan', n, 0.119, 60)
  }
  if (fx.toBrokerage !== undefined) {
    const n = amountOf(life, fx.toBrokerage, rng, ctx)
    life.money.brokerage += n
    life.money.basis += n
  }
  for (const [who, by] of Object.entries(fx.rel ?? {})) {
    const list = life.people.filter(p => p.alive && (who === 'all' || (who === 'friend' ? p.role === 'friend' : who === 'sibling' ? p.role === 'sibling' : p.role === 'mother' || p.role === 'father')))
    const targets = who === 'friend' ? list.sort((a, b) => (b.name.startsWith(ctx.friend) ? 1 : 0) - (a.name.startsWith(ctx.friend) ? 1 : 0)).slice(0, 1) : list
    for (const p of targets) p.rel = clamp(p.rel + (by as number), 0, 100)
  }
  for (const f of fx.flag ?? []) life.memory.flags[f] = life.turn
  for (const f of fx.unflag ?? []) delete life.memory.flags[f]
  life.tally.impact += fx.impact ?? 0
  life.career.perf = clamp(life.career.perf + (fx.perf ?? 0), 0, 100)
  life.edu.network = clamp(life.edu.network + (fx.network ?? 0), 0, 100)
  life.credit = clamp(life.credit + (fx.credit ?? 0), 300, 850)
  if (fx.payPct && life.career.job) {
    life.career.job.pay = Math.round(life.career.job.pay * (1 + fx.payPct))
    life.career.peakPay = Math.max(life.career.peakPay, life.career.job.pay)
  }
  if (fx.brokeragePct && life.money.brokerage > 0) life.money.brokerage = Math.max(0, life.money.brokerage * (1 + fx.brokeragePct))
  if (fx.endFriend) life.people = life.people.filter(p => !(p.role === 'friend' && p.name.startsWith(ctx.friend)))
  const car = life.garage[0]
  if (car) {
    if (fx.carCondition) car.condition = clamp(car.condition + fx.carCondition, 5, 100)
    if (fx.carNote) car.history.push({ age: life.age, text: fill(fx.carNote, ctx) })
    if (fx.accident) accident(life, car, true, rng.range(0.2, 0.95), '')
  }
  const home = liveHome(life) ?? life.homes[0]
  if (home && (fx.homeCondition || fx.homeValuePct)) {
    home.condition = clamp(home.condition + (fx.homeCondition ?? 0), 3, 100)
    home.core *= 1 + (fx.homeValuePct ?? 0)
    home.value = homeValue(home)
  }
  if (fx.promote && life.career.job) promote(life)
  if (fx.losejob) endJob(life, fx.losejob)
  if (fx.mix) life.money.mix = fx.mix
  if (fx.newFriend) meetSomeone(life, rng)
  if (fx.offer) someoneKnewSomeone(life)
  if (fx.bankruptcy) bankruptcy(life)
  const books = life.edu.current ?? life.edu.k12
  if (fx.gpa && books) books.gpaSum = clamp(books.gpaSum + fx.gpa * Math.max(1, books.gpaYears), 0, 4 * Math.max(1, books.gpaYears))
  if (fx.trouble) life.tally.trouble = Math.max(0, life.tally.trouble + fx.trouble)
  if (fx.win) win(life, fill(fx.win, ctx), 40)
  if (fx.regret) regret(life, fill(fx.regret, ctx), 40)
}

/** Friends come and go. This is how new ones arrive. */
export function meetSomeone(life: Life, rng: Rng) {
  if (life.people.filter(p => p.role === 'friend' && p.alive).length >= 5) return
  const used = new Set(life.people.map(p => p.name.split(' ')[0]).concat(life.first))
  const pronoun = rng.weighted(['she', 'he', 'they'] as const, p => (p === 'they' ? 0.12 : 1))
  const first = rng.pick(PEOPLE.first[pronoun].filter(n => !used.has(n)))
  life.people.push({ id: uid(life, 'per'), role: 'friend', name: `${first} ${rng.pick(PEOPLE.last)}`, pronoun, age: life.age < 23 ? Math.max(0, life.age + rng.int(-1, 1)) : Math.max(18, life.age + rng.int(-5, 6)), rel: rng.int(46, 60), alive: true })
  say(life, 'people', `You have a new friend, ${first}.`)
}

/** Networking works: the best opening you could plausibly get turns into an offer. */
function someoneKnewSomeone(life: Life) {
  const pay = life.career.job?.pay ?? 0
  const best = life.career.openings.filter(o => o.status === 'open' && openingStanding(life, o).status !== 'no').sort((a, b) => b.pay - a.pay)[0]
  if (best && best.pay > pay) offerCard(life, best)
}

function pickOutcome(life: Life, outcomes: Outcome[], boost: EventChoice['boost'], rng: Rng): Outcome {
  if (outcomes.length === 1) return outcomes[0]
  let shift = 0
  for (const [key, per] of Object.entries(boost ?? {})) shift += (life.stats[key as keyof Life['stats']] - 50) * (per as number)
  const first = clamp((outcomes[0].p ?? 1 / outcomes.length) + shift, 0.03, 0.97)
  if (rng.chance(first)) return outcomes[0]
  return rng.weighted(outcomes.slice(1), o => o.p ?? 1)
}

const toneKind: Record<string, LogKind> = { good: 'good', bad: 'bad', mixed: 'info' }
function runOutcome(life: Life, event: GameEvent, o: Outcome, ctx: Ctx, rng: Rng, pick = '') {
  say(life, o.kind ?? (pick ? 'choice' : toneKind[event.tone]), fill(o.text, ctx), fill(event.title, ctx), pick)
  if (o.fx) applyFx(life, o.fx, rng, ctx)
  if (o.follow) life.memory.scheduled.push({ event: o.follow.event, turn: life.turn + rng.int(o.follow.in[0], o.follow.in[1]), ctx })
}

function fire(life: Life, event: GameEvent, carried: Ctx = {}) {
  const rng = new Rng(hash(`${life.seed}|${life.turn}|event|${event.id}`))
  const ctx = makeCtx(life, event, rng, carried)
  life.memory.seen[event.id] = life.turn
  if (!event.choices) return runOutcome(life, event, pickOutcome(life, event.outcomes ?? [], undefined, rng), ctx, rng)
  const options = event.choices.map((c, i) => {
    const cost = c.cost !== undefined ? Math.abs(amountOf(life, c.cost, rng, ctx)) : 0
    const broke = cost > 0 && cost > life.money.cash + Math.max(0, life.money.brokerage * 0.85)
    const blocked = c.when && !meets(life, c.when)
    return { id: String(i), label: fill(c.label, ctx), detail: c.detail ? fill(c.detail, ctx) : cost ? money(cost) : undefined, ...(broke ? { disabled: `You need ${money(cost)}` } : blocked ? { disabled: 'Not open to you' } : {}) }
  })
  life.pending.push({ id: uid(life, 'p'), kind: 'event', eventId: event.id, title: fill(event.title, ctx), text: fill(event.text, ctx), options, ctx })
}

export function resolveEvent(life: Life, eventId: string, option: string, ctx: Ctx) {
  const event = eventById(eventId)
  const choice = event.choices![Number(option)]
  const rng = new Rng(hash(`${life.seed}|${life.turn}|resolve|${event.id}|${option}`))
  runOutcome(life, event, pickOutcome(life, choice.outcomes, choice.boost, rng), ctx, rng, fill(choice.label, ctx))
}

/** Old choices come back first, then up to two new events that fit your life. */
export function eventsYear(life: Life) {
  const due = life.memory.scheduled.filter(s => s.turn <= life.turn)
  life.memory.scheduled = life.memory.scheduled.filter(s => s.turn > life.turn)
  let shown = 0
  for (const item of due) {
    const event = eventById(item.event)
    if (!meets(life, event.when)) continue
    fire(life, event, item.ctx)
    shown++
  }
  const cfg = balance(life).events
  const rng = stream(life, 'events')
  const roll = rng.next()
  let count = roll < cfg.count[0] ? 0 : roll < cfg.count[0] + cfg.count[1] ? 1 : 2
  count = Math.max(0, Math.min(count, cfg.maxPerYear - shown - life.pending.length))
  for (let i = 0; i < count; i++) {
    const open = EVENTS.filter(e => {
      if (e.scheduled) return false
      // Grown-up events never reach a kid unless they say so
      if (life.age < 18 && !(e.when.age && e.when.age[0] < 18)) return false
      const last = life.memory.seen[e.id]
      if (last !== undefined && (!e.repeat || life.turn - last < e.repeat)) return false
      return meets(life, e.when)
    })
    if (!open.length) return
    const weight = (e: GameEvent) => e.weight * (e.tone === 'bad' ? cfg.badWeight : e.tone === 'good' ? cfg.goodWeight : 1) * (e.when.group || e.when.career || e.when.program ? 2.2 : 1)
    fire(life, rng.weighted(open, weight))
  }
}
