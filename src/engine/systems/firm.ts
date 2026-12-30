// Running a business: a year of it, opening more places, hiring somebody to run it, and family coming in.
import { helpFx, helpersFor, rivalFor } from '../world'
import { crewFx, findStaffer, named, shortHanded, teamOf } from '../crew'
import { EQUITY, PARTNERS, STAFF, BUSINESS, FIRMS, FORMS, LOANS, PEOPLE, TAXES, balance, careerById, type CareerDef } from '../data'
import type { Firm, FirmBid, FirmBook, FirmYear, Life, Person } from '../types'
import { Rng, stream } from '../rng'
import { missingLine } from '../req'
import { big, bump, clamp, fresh, inline, lerp, money, netWorth, news, regret, round, say, tell, uid, win, withArticle } from '../util'
import { FIRM_LOAN, S as SEVERAL, allFirms, bossFor, bossOf, bossStanding, brandOf, brandStep, cutOf, downOf, earnsOf, fillOf, partsOf, partOf, buyerRow, firmOf, gearFloor, gearOf, habitsOf, handStanding, joinStanding, kinCut, kinIn, kinOwners, kinPay, kindOf, levelFor, loanOf, otherDuties, payOut, formName, formOf, taxedAs, coverOf, tieOf, withFirm, mineOf, openCost, openStanding, ownerWork, placesWord, proceeds, rateOf, rushOdds, salesOf, seatOf, splitOf, staffing, stageOf, stockEach, stockOf, takeOf, titleFor, valueOf, wholeOf, yourCost, type FirmPay } from '../firms'
import { advise, changeCost, changeStanding, claimOdds, cpaDeal, fundsCan, partnerStanding, riskRow, samePick, type FormPick } from '../forms'
import { charge } from './wallet'
import { addLoan, monthlyPayment } from './loans'
import { closeFirm, endJob, partsWord, refreshOpenings, settleSale } from './career'
import { peFirms } from '../equity'
import { liftOf } from '../partners'
import { underTerms } from './equity'
import { fieldMood } from './economy'
import { doing, firstName, traitOf } from './people'

const L = FIRMS.lines
const K = FIRMS.kin
const put = (line: string, words: Record<string, string>) => line.replace(/\{(\w+)\}/g, (_, k: string) => words[k]).replace(/^the /, 'The ')

/** The day it opens. pay is what a normal first year would bring you. */
export function newFirm(def: CareerDef, name: string, pay: number, id = `biz-${def.id}`): Firm {
  const f: Firm = { id, careerId: def.id, name, places: 1, years: 0, base: pay, first: pay, rep: FIRMS.rep.start, staff: 'right', boss: 'you', keep: 'home', fund: 0, top: 0, most: 1 }
  f.base = f.first = Math.round(pay * (pay / takeOf({ ...f, base: Math.max(pay, 2000) })))
  // The money it opened with is on the shelves and in the equipment
  const [mine, bank] = [def.startCost ?? 0, def.startLoan ?? 0]
  f.stock = Math.round(Math.min(stockEach(def.id), (mine + bank) * 0.6))
  f.gear = mine + bank - f.stock
  f.brand = 0
  f.open = { cash: 0, loan: 0, built: mine + bank, borrowed: bank, putIn: mine, others: 0, lost: 0, bill: 0 }
  return f
}
const loanOn = (life: Life, f = firmOf(life)) => loanOf(life, f)?.balance ?? 0
/** This year's movements so far. A business from an older save starts keeping them now. */
export const ledger = (life: Life, f: Firm): FirmYear => (f.open ??= { cash: f.fund, loan: Math.round(loanOn(life, f)), built: 0, borrowed: 0, putIn: 0, others: 0, lost: 0, bill: 0 })
/** Your title and normal pay follow from the business, never the other way round. */
export function sync(life: Life) {
  const job = life.career.job!
  const f = job.firm!
  const def = careerById(f.careerId)
  const [team, lift] = [crewFx(f), liftOf(f)]
  const fx = team || lift ? { boost: (team?.boost ?? 0) + lift, extra: team?.extra ?? 0 } : null
  const help = helpersFor(life, f)
  if (help.length) f.help = helpFx(help)
  else delete f.help
  if (fx) f.crewFx = fx
  else delete f.crewFx
  job.pay = takeOf(f)
  job.level = levelFor(def, f.places)
  job.title = titleFor(def, f.places)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
}
/** Something outside the business changed what you make from it. */
export function repay(life: Life, pay: number) {
  const job = life.career.job!
  if (job.firm) {
    job.firm.base = Math.round(job.firm.base * clamp(pay / Math.max(1, job.pay), 0.2, 3))
    sync(life)
  } else job.pay = Math.round(pay)
}
export function borrow(life: Life, amount: number) {
  const months = BUSINESS.loanYears * 12
  const f = firmOf(life)
  const rate = f ? rateOf(f) : LOANS.practice.rate
  const loan = loanOf(life)
  if (f) ledger(life, f).borrowed += Math.round(amount)
  if (!loan) {
    const fresh = addLoan(life, 'practice', FIRM_LOAN, amount, rate, months)
    if (f) fresh.firm = f.id
    return
  }
  loan.rate = (loan.balance * loan.rate + amount * rate) / (loan.balance + amount)
  loan.balance += amount
  loan.original += amount
  loan.months = loan.monthsLeft = months
  loan.payment = monthlyPayment(loan.balance, loan.rate, months)
}
const some = (f: Firm, n: number) => (n === 1 ? `one more ${kindOf(f.careerId).place}` : `${n} more ${kindOf(f.careerId).places}`)

export function openPlaces(life: Life, n: number, pay: FirmPay): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (!Number.isInteger(n) || n < 1) return 'Pick how many to open.'
  const s = openStanding(life, n, pay)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const strangers = shortHanded(life, f, n)
  const down = downOf(f, n, pay)
  const inside = Math.min(f.fund, down)
  const [cost, yours] = [openCost(f, n), yourCost(f, n)]
  const owed = yours - down
  const book = ledger(life, f)
  f.fund -= inside
  life.money.cash -= down - inside
  if (owed > 0) borrow(life, owed)
  book.putIn += down - inside
  book.others -= cost - yours
  book.built += cost
  const shelves = Math.min(cost, stockEach(f.careerId) * n)
  f.stock = stockOf(f) + shelves
  f.gear = gearOf(f) + cost - shelves
  const [was, pays] = [life.career.job!.title, life.career.job!.pay]
  f.places += n
  // Past a point somebody else has to run the day to day, so they come with it
  const boss = bossFor(f, f.places)
  const hired = boss.id !== f.boss
  f.boss = boss.id
  f.opened = f.opened?.turn === life.turn ? { turn: life.turn, n: f.opened.n + n } : { turn: life.turn, n }
  sync(life)
  tell(life, 2, 'good', put(L.opened, { what: some(f, n), firm: f.name, cost: money(cost), loan: owed > 0 ? L.loan.replace('{amount}', money(owed)) : '', places: placesWord(f) }))
  if (strangers) {
    f.rep = clamp(f.rep - Math.min(8, (strangers / n) * 8), 5, 98)
    say(life, 'work', put(STAFF.lines.strangers as string, { n: String(strangers), firm: f.name }))
    sync(life)
  }
  if (hired) say(life, 'work', put(L.boss[f.boss], { firm: f.name }))
  bump(life, 'happiness', 3)
  stepUp(life, was, pays)
  return null
}
/** A bigger title is worth stopping for, the first time. */
function stepUp(life: Life, was: string, pays: number) {
  const job = life.career.job!
  const f = job.firm!
  const before = titleFor(careerById(f.careerId), f.most)
  f.most = Math.max(f.most, f.places)
  if (job.title === was || titleFor(careerById(f.careerId), f.most) === before) return
  tell(life, 2, 'good', put(L.level, { firm: job.employer, title: withArticle(job.title), pay: money(job.pay) }))
  big(life, { kind: 'grown', head: job.title, sub: job.employer, from: Math.round(pays), to: Math.round(job.pay) })
  win(life, `Became ${withArticle(job.title)}`, 30 + job.level * 12)
  bump(life, 'reputation', 5)
}

export function hireBoss(life: Life, value: Firm['boss']): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (!FIRMS.bosses.some(b => b.id === value)) return 'Pick one from the list.'
  if (f.boss === value) return 'That is how it works now.'
  const s = bossStanding(life, value)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  f.boss = value
  sync(life)
  say(life, 'work', put(L.boss[value], { firm: f.name }))
  return null
}
export function setStaff(life: Life, value: Firm['staff']): string | null {
  const f = firmOf(life)
  if (!f || !FIRMS.staff.some(s => s.id === value)) return 'You do not own a business.'
  f.staff = value
  sync(life)
  return null
}
export function setKeep(life: Life, value: Firm['keep']): string | null {
  const f = firmOf(life)
  if (!f || !FIRMS.keep.some(s => s.id === value)) return 'You do not own a business.'
  f.keep = value
  return null
}

/** Something you do every year to build the name, on or off. */
export function setHabit(life: Life, id: string, on: boolean): string | null {
  const f = firmOf(life)
  if (!f || !FIRMS.habits.some(h => h.id === id)) return 'You do not own a business.'
  f.habits = FIRMS.habits.map(h => h.id).filter(h => (h === id ? on : f.habits?.includes(h)))
  sync(life)
  return null
}

/** Money you saved in the business, back in your own pocket. The business already paid tax on it. */
export function drawOut(life: Life, amount: number): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  const n = Math.round(Math.min(amount, f.fund))
  if (!(n >= 1)) return 'There is nothing saved in the business.'
  ledger(life, f)
  f.fund -= n
  const tax = dividendTax(f, n)
  life.money.cash += n - tax
  say(life, 'money', `${put(L.draw, { amount: money(n), firm: f.name })}${tax ? ` ${put(FORMS.lines.dividend, { tax: money(tax) })}` : ''}`)
  return null
}
/** Yearly odds that a place like this has to close, before size spreads it out. */
export function riskOf(life: Life, f: Firm): number {
  const def = careerById(f.careerId)
  const eco = balance(life).economy.phases[life.world.phase]
  const C = FIRMS.close
  const crew = f.staff === 'lean' ? C.lean : f.staff === 'extra' ? C.extra : 1
  return clamp(def.layoff * eco.layoff * fieldMood(life, def.group).layoff * clamp(1.9 - life.career.perf / 62, 0.4, 2) * clamp(1.7 - f.rep / 70, 0.5, 1.5) * crew, 0, 0.5)
}
const strength = (f: Firm) => Math.pow(f.places, kindOf(f.careerId).fall ?? 1)

/** A year of it: what people said, what came in, what you kept and what did not make it. */
export function firmYear(life: Life, rng: Rng, extra: number): { salary: number; bonus: number; other: number; div?: number } {
  const job = life.career.job!
  const f = job.firm!
  const def = careerById(f.careerId)
  const { perf, effort } = life.career
  const eco = balance(life).economy.phases[life.world.phase]
  const mood = fieldMood(life, def.group)
  const [R, D] = [FIRMS.rep, FIRMS.drift]
  const book = ledger(life, f)
  delete f.bids

  // What people say, and how far the name goes
  const newest = f.opened && f.opened.turn >= life.turn - 1 ? Math.min(f.opened.n, f.places - 1) : 0
  const heading = staffing(f).rep + bossOf(f).rep + R.effort[effort] + (perf - 50) * R.perf + habitsOf(f).reduce((n, h) => n + h.rep, 0) + (kinIn(life).length ? R.kin : 0) + (f.hot ? FIRMS.hot.rep : 0) + (f.help?.rep ?? 0) - Math.log10(f.places) * R.size
  f.rep = Math.round(clamp(lerp(f.rep, heading, R.pull) + rng.normal(0, R.noise), 5, 98) * 10) / 10
  const stage = stageOf(f)
  f.brand = Math.round(clamp(brandOf(f) + brandStep(f.rep, f.places) + (f.hot ? FIRMS.hot.brand : 0), 0, 100) * 10) / 10
  if (stageOf(f) !== stage) spread(life, f, stage)
  const room = 1 - clamp((f.base / f.first - 1) / (D.most - 1), 0, 1)
  const better = lerp(D.low, D.high, clamp((perf - 40) / 40, 0, 1))
  f.base = Math.round(f.base * (1 + (better > 0 ? better * room * mood.raise * eco.raise : better)))
  f.years++
  sync(life)

  // What came in. New places take a while to fill up
  const wide = (def.swing ?? 0) * Math.max(FIRMS.swing.least, 1 - FIRMS.swing.size * Math.log10(f.places))
  const swing = clamp(1 + rng.normal(0, wide) + (life.world.phase === 'boom' ? 0.1 : life.world.phase === 'recession' ? -0.22 : 0) + (mood.hire - 1) * 0.3 + (perf - 50) / 250, 0.35, 1.8)
  const less = { ...f, places: f.places - newest }
  const [empty, quiet] = newest ? [Math.max(0, earnsOf(f) - earnsOf(less)) * (1 - fillOf(f)), (salesOf(f) - salesOf(less)) * (1 - fillOf(f)) * 0.7] : [0, 0]
  const made = Math.round(Math.max(500, (earnsOf(f) - empty) * swing * (1 + extra)))
  const parts = partsOf(f, swing * (1 + extra), empty)
  const split = splitOf(f, round((salesOf(f) - quiet) * (1 + (swing - 1) * 0.5), 1000), made)
  const { sales } = split
  const take = Math.round(made * mineOf(f) + seatOf(f))
  const out = payOut(f, take)
  const { kept, tax } = out
  const how = swing < 0.85 ? 'slow' : swing > 1.15 ? 'big' : 'steady'
  f.fund += out.stay
  const before = f.last
  f.last = { sales, take, how }
  tell(life, 3, how === 'slow' ? 'bad' : how === 'big' ? 'good' : 'work', put(fresh(life, rng, L.year[how]), { firm: f.name, sales: money(sales), take: money(take) }))
  if (allFirms(life).length === 1 && !life.career.away) yearCard(life, f.name, how, sales, take, before?.take)
  const passed = FIRMS.figures.filter(n => sales >= n && f.top < n).at(-1)
  if (passed) {
    tell(life, 2, 'good', put(L.record, { firm: f.name, amount: money(passed) }))
    big(life, { kind: 'sales', head: money(passed), sub: put(L.sales, { firm: f.name }), from: f.top, to: sales, net: Math.round(netWorth(life)) })
    win(life, `Built ${f.name} to ${money(passed)} in yearly sales`, 30 + FIRMS.figures.indexOf(passed) * 22)
  }
  f.top = Math.max(f.top, sales)
  const best = life.career.best
  life.career.best = { sales: Math.max(best?.sales ?? 0, sales), places: Math.max(best?.places ?? 0, f.places), name: !best || sales >= best.sales ? f.name : best.name }
  // Equipment wears out. Repairs, already in the running costs, keep it from going to nothing
  const worn = gearOf(f)
  f.gear = Math.round(Math.max(Math.min(worn, gearFloor(f)), worn * (1 - FIRMS.taxes.wear)))
  f.stock = stockOf(f)
  const wear = worn - f.gear
  const pay = { salary: out.salary, bonus: 0, other: out.dist + out.div, div: out.div }
  claimYear(life, f)

  if (!trouble(life, rng, f, newest)) return { salary: (out.salary + out.dist + out.div) * 0.4, bonus: 0, other: 0 }

  // The year goes in the books. The loan is filled in for real once your money for the year is settled
  const owed = book.loan + book.borrowed
  const paid = loanYear(life)
  const { profit: _, ...lines } = split
  const row: FirmBook = {
    age: life.age, places: f.places, ...lines, bill: book.bill, wear, lost: book.lost, interest: paid.interest, tax, built: book.built, borrowed: book.borrowed, principal: owed - paid.left, putIn: book.putIn,
    others: Math.round(made * (1 - mineOf(f))) + book.others, was: book.cash, cash: f.fund, stock: f.stock, gear: f.gear, loan: paid.left, kept, ...(out.corp ? { corp: out.corp } : {}), ...(book.moved ? { moved: book.moved } : {}), parts,
  }
  f.books = [...(f.books ?? []), row].slice(-6)
  f.open = { cash: f.fund, loan: paid.left, built: 0, borrowed: 0, putIn: 0, others: 0, lost: 0, bill: 0 }
  callYear(life, rng)
  return pay
}
const YEAR = { slow: 'biz_slow', steady: 'biz_steady', big: 'biz_big' }
/** The same card every year, so an owner always knows how it went. It hangs on the line just written. */
function yearCard(life: Life, what: string, how: 'slow' | 'steady' | 'big', sales: number, take: number, was?: number) {
  const Y = PARTNERS.year
  news(life, YEAR[how], { what })
  life.log.at(-1)!.big!.rows = [{ label: Y.sales, amount: sales, flat: true }, { label: Y.take, amount: take, flat: true }, ...(was === undefined ? [] : [{ label: Y.change, amount: take - was }])]
}
/** With more than one, a single card adds them up. */
export function allYears(life: Life) {
  const rows = allFirms(life).map(o => o.job.firm!).filter(f => f.last && f.books?.at(-1)?.age === life.age)
  if (allFirms(life).length < 2 || !rows.length) return
  const Y = PARTNERS.year
  const add = (pick: (f: Firm) => number) => rows.reduce((n, f) => n + pick(f), 0)
  const sales = add(f => f.last!.sales), take = add(f => f.last!.take)
  const luck = add(f => f.last!.take * (f.books!.at(-1)!.parts?.luck ?? 1)) / Math.max(1, take)
  const how = luck < 0.85 ? 'slow' : luck > 1.15 ? 'big' : 'steady'
  tell(life, 3, how === 'slow' ? 'bad' : how === 'big' ? 'good' : 'work', put(Y.all, { sales: money(sales), take: money(take) }))
  news(life, YEAR[how], { what: Y.many })
  life.log.at(-1)!.big!.rows = [...rows.slice(0, 5).map(f => ({ label: f.name.replace(/^[a-z]/, c => c.toUpperCase()), amount: f.last!.take })), { label: Y.sales, amount: sales, flat: true as const }]
}
/** A year of payments on the business loan, before they are made. */
function loanYear(life: Life) {
  const l = loanOf(life)
  if (!l) return { interest: 0, left: 0 }
  let [left, interest] = [l.balance, 0]
  for (let m = 0; m < 12 && left > 0.5; m++) { const i = left * l.rate / 12; interest += i; left = Math.max(0, left + i - l.payment) }
  return { interest: Math.round(interest), left: Math.round(left) }
}
/** Once the year's bills are paid, the books say what the bank says. */
export function closeBooks(life: Life) {
  closeOne(life)
  for (const { job } of [...life.firms]) withFirm(life, job.firm!.id, () => closeOne(life))
  holdYear(life)
}
function closeOne(life: Life) {
  const f = firmOf(life)
  const row = f?.books?.at(-1)
  if (!f || !row || row.age !== life.age) return
  const now = Math.round(loanOn(life))
  row.principal += row.loan - now
  row.loan = now
  if (f.open) f.open.loan = now
  nudge(life, f)
}
/** The name reached somewhere new, or lost it. */
function spread(life: Life, f: Firm, was: ReturnType<typeof stageOf>) {
  const now = stageOf(f)
  const up = now.from > was.from
  tell(life, 2, up ? 'good' : 'bad', put(up ? L.stage : L.slipped, { firm: f.name, stage: inline((up ? now : was).name), line: now.line }))
  if (up && FIRMS.brand.stages.indexOf(now) >= 3) win(life, `Made ${f.name} a ${inline(now.name)}`, now.id === 'national' ? 88 : 60)
}
/** Money the business has to find now: what is saved inside it first, then the bank. */
function owe(life: Life, f: Firm, amount: number) {
  const inside = Math.min(f.fund, amount)
  f.fund -= inside
  ledger(life, f).bill += Math.round(amount)
  if (amount - inside > 0) borrow(life, amount - inside)
}
/** Everything that can go wrong in a year. False means the doors are closed for good. */
function trouble(life: Life, rng: Rng, f: Firm, newest: number): boolean {
  const def = careerById(f.careerId)
  const job = life.career.job!
  const risk = riskOf(life, f)
  if (rng.chance(risk / strength(f))) {
    const need = Math.round(job.pay * FIRMS.cushion.years)
    if (f.fund < need) {
      closeFirm(life)
      return false
    }
    f.fund -= need
    ledger(life, f).bill += need
    tell(life, 2, 'bad', put(L.cushion, { firm: f.name, amount: money(need) }))
    bump(life, 'stress', 6)
    return true
  }
  const H = FIRMS.hot
  if (f.hot) {
    if (!--f.hot) {
      delete f.hot
      say(life, 'work', put(L.cooled, { firm: f.name }))
    }
  } else if (f.places >= H.from && rng.chance(clamp((f.rep - H.over) * H.odds, 0, H.most))) {
    f.hot = H.years
    tell(life, 1, 'good', put(L.hot, { firm: f.name }))
    news(life, 'hot', { firm: f.name })
  }
  // Opened more than it could look after
  const O = FIRMS.open
  const odds = newest ? rushOdds(f, newest, f.places - newest) : 0
  if (odds && rng.chance(odds)) {
    const n = clamp(Math.round(newest * rng.range(O.low, O.high)), 1, f.places - 1)
    const bill = Math.round(openCost(f, 1) * O.bill * n * mineOf(f))
    const share = n / f.places
    dropPlaces(life, f, n)
    owe(life, f, bill)
    f.rep = clamp(f.rep - O.buzz * clamp(share * 2, 0.3, 1), 5, 98)
    sync(life)
    tell(life, 1, 'bad', put(L.rushed, { n: String(n), places: `${newest} ${newest === 1 ? kindOf(f.careerId).place : kindOf(f.careerId).places}`, firm: f.name, bill: money(bill) }))
    news(life, 'shaken', { firm: f.name, n: `${n} ${n === 1 ? kindOf(f.careerId).place : kindOf(f.careerId).places}` })
    regret(life, `Opened ${newest} ${kindOf(f.careerId).places} faster than anybody could run them`, 24)
    bump(life, 'happiness', -5)
    bump(life, 'stress', 8)
    return true
  }
  if (odds > 0.25) {
    f.rep = clamp(f.rep - 6, 5, 98)
    sync(life)
    say(life, 'work', put(L.reviews, { firm: f.name }))
  }
  const S = FIRMS.shake
  if (f.places >= S.from && rng.chance(clamp((risk / def.layoff) * S.odds * stageOf(f).risk, 0, 0.6))) {
    const n = Math.max(2, Math.round(f.places * rng.range(S.low, S.high)))
    losePlaces(life, n, L.shaken, 1)
    news(life, 'shaken', { firm: f.name, n: `${n} ${kindOf(f.careerId).places}` })
    delete f.hot
    regret(life, `Closed ${n} ${kindOf(f.careerId).places} at once`, 20)
    return true
  }
  const lost = f.places > 1 ? Math.min(f.places - 1, Math.floor(f.places * risk * FIRMS.close.share * stageOf(f).risk + rng.next())) : 0
  if (lost) losePlaces(life, lost, life.world.phase === 'recession' ? L.slump : '')
  return true
}
/** Doors close, and what was behind them goes with them. */
function dropPlaces(life: Life, f: Firm, n: number) {
  const part = n / f.places
  const [stock, gear] = [Math.round(stockOf(f) * part), Math.round(gearOf(f) * part)]
  f.stock = stockOf(f) - stock
  f.gear = gearOf(f) - gear
  ledger(life, f).lost += stock + gear
  f.places -= n
  if (f.opened) f.opened.n = Math.min(f.opened.n, f.places)
}
export function losePlaces(life: Life, n: number, why = '', size: 1 | 2 = 2) {
  const f = firmOf(life)!
  dropPlaces(life, f, n)
  sync(life)
  tell(life, size, 'bad', put(L.closed, { what: n === 1 ? `one of your ${kindOf(f.careerId).places}` : `${n} of your ${kindOf(f.careerId).places}`, firm: f.name, why, places: placesWord(f) }))
  bump(life, 'happiness', -3)
  bump(life, 'stress', 4)
}

// ---- Selling ----
const SALE = FIRMS.sale
const buyerOf = buyerRow
/** Everybody who could want it today, and roughly what they would pay for their part. */
function buyersFor(life: Life, f: Firm) {
  const mine = wholeOf(f, life.career.perf) * mineOf(f)
  const profit = takeOf({ ...f, mine: 1 })
  return SALE.buyers.filter(b => {
    if (b.part < 1 && (mineOf(f) < 1 || !fundsCan(f))) return false
    if (b.boss && f.boss === 'you') return false
    if (b.kin && !kinIn(life).length) return false
    return (b.most === undefined || mine <= b.most) && (b.least === undefined || profit >= b.least) && (b.places === undefined || f.places >= b.places)
  })
}
const bidFor = (life: Life, f: Firm, id: string, rng: Rng, by?: { name: string; tie?: string }): FirmBid => {
  const row = buyerOf(id)
  const b = { ...row, part: by && row.part < 1 ? rng.pick(EQUITY.sale.parts) : row.part }
  const price = wholeOf(f, life.career.perf) * mineOf(f) * b.part * rng.range(b.price[0], b.price[1]) * (b.part < 1 ? formOf(f).raise : 1) + (b.part === 1 ? f.fund : 0)
  // The competitor has a name, and keeps it
  if (id === 'rival') f.rival = rivalFor(life, f, kindOf(f.careerId).place)
  const known = id === 'rival' && !f.rival!.startsWith('the ') ? { by: f.rival! } : {}
  return { id, price: round(price, price > 1000000 ? 10000 : 500), ...known, ...(b.kin ? { who: kinIn(life)[0].id } : {}), ...(by ? { by: by.name, part: b.part, ...(by.tie ? { tie: by.tie } : {}) } : {}) }
}
/** Word gets around that it might be for sale. Once a year, and you can still say no to everybody. */
export function askBids(life: Life): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (f.bids?.turn === life.turn) return 'You already asked around this year.'
  if (!f.years) return 'Nobody buys a business in its first year.'
  const rng = stream(life, 'bids')
  const from = buyersFor(life, f)
  const names = peFirms(life)
  const list = (from.length ? from.map(b => b.id) : ['rival']).flatMap(id => {
    // Private equity firms bid against each other, each with its own idea of how much to buy
    if (id === 'equity') return names.slice(0, EQUITY.sale.firms).map(n => bidFor(life, f, `equity:${n.name}`, rng, n))
    if (id === 'buyout') return [bidFor(life, f, `buyout:${names[EQUITY.sale.firms].name}`, rng, names[EQUITY.sale.firms])]
    return [bidFor(life, f, id, rng)]
  }).filter(b => b.price > 0).sort((a, b) => b.price - a.price)
  if (!list.length) return 'Nobody made an offer. There is not enough there yet.'
  f.bids = { turn: life.turn, list }
  say(life, 'work', put(L.bids, { firm: f.name }))
  return null
}
const bidWho = (life: Life, b: FirmBid) => { const p = b.who && life.people.find(x => x.id === b.who); return p ? firstName(p) : b.by ?? buyerOf(b.id).name }
/** Ask for more. They move, they do not, or they leave. */
export function pushBid(life: Life, id: string): string | null {
  const f = firmOf(life)
  const bid = f?.bids?.list.find(b => b.id === id)
  if (!f || !bid) return 'That offer is gone.'
  if (bid.pushed) return 'You already asked for more once.'
  const rng = stream(life, `push-${id}`)
  const P = SALE.push
  bid.pushed = true
  const who = bidWho(life, bid)
  if (rng.chance(P.odds + (f.rep - 50) / 400)) {
    bid.price = round(bid.price * (1 + rng.range(P.up[0], P.up[1])), bid.price > 1000000 ? 10000 : 500)
    tell(life, 3, 'good', put(L.pushed, { who, price: money(bid.price) }))
  } else if (rng.chance(P.walk)) {
    f.bids!.list = f.bids!.list.filter(b => b !== bid)
    tell(life, 3, 'bad', put(L.walked, { who }))
  } else tell(life, 3, 'info', put(L.held, { who, price: money(bid.price) }))
  return null
}
/** Shake on it. All of it means you leave. Part of it means you stay and run it with partners. */
export function takeBid(life: Life, id: string): string | null {
  const f = firmOf(life)
  const bid = f?.bids?.list.find(b => b.id === id)
  if (!f || !bid) return 'That offer is gone.'
  const buyer = { ...buyerOf(id), part: partOf(bid) }
  if (buyer.part === 1) {
    const heir = bid.who ? life.people.find(p => p.id === bid.who) : null
    const theirs: Firm | null = heir ? structuredClone(f) : null
    endJob(life, bid.who ? `Sold it to ${bidWho(life, bid)}` : 'Sold it', bid.price, bidWho(life, bid))
    if (heir && theirs) {
      for (const k of ['bids', 'open', 'books'] as const) delete theirs[k]
      theirs.fund = 0
      heir.kid!.firm = { since: life.turn, at: theirs.name, before: null, paid: true }
      give(heir, theirs, bid.price * 0.8)
      heir.rel = clamp(heir.rel + 5, 0, 100)
    }
    refreshOpenings(life)
    return null
  }
  const q = proceeds(life, bid.price, buyer.part)
  settleSale(life, q)
  f.mine = Math.round(mineOf(f) * (1 - buyer.part) * 1000) / 1000
  delete f.bids
  if (id.startsWith('equity')) underTerms(life, f, bid.by ?? buyer.name)
  sync(life)
  tell(life, 1, 'good', put(L.soldPart, { firm: f.name, part: `${Math.round(buyer.part * 100)}%`, price: money(q.price), parts: partsWord(q), keep: money(q.keep) }))
  win(life, `Sold ${Math.round(buyer.part * 100)}% of ${f.name} for ${money(q.price)}`, q.price > 1000000 ? 88 : 50)
  bump(life, 'happiness', 6)
  return null
}
/** Now and then somebody calls first. Only about a business worth the flight. */
function callYear(life: Life, rng: Rng) {
  const f = firmOf(life)!
  const C = SALE.calls
  // One phone call a year is plenty, however many you own
  if (life.pending.some(p => p.kind === 'firmCall')) return
  if (f.pe || valueOf(f, life.career.perf) < C.from || life.turn - (f.called ?? -99) < C.gap || f.years < 3) return
  if (!rng.chance(C.odds + FIRMS.brand.stages.indexOf(stageOf(f)) * C.stage)) return
  const from = buyersFor(life, f).filter(b => b.id in L.call)
  if (!from.length) return
  f.called = life.turn
  const id = rng.pick(from).id, who = peFirms(life)[0]
  f.bids = { turn: life.turn, list: [id === 'equity' || id === 'buyout' ? bidFor(life, f, `${id}:${who.name}`, rng, who) : bidFor(life, f, id, rng)] }
  callCard(life, f, f.bids.list[0])
}
function callCard(life: Life, f: Firm, bid: FirmBid) {
  const b = { ...buyerOf(bid.id), name: bid.by ?? buyerOf(bid.id).name, part: partOf(bid) }
  const q = proceeds(life, bid.price, b.part)
  const C = L.call
  const man = `${PEOPLE.first.he[(f.called ?? 0) % PEOPLE.first.he.length]} ${PEOPLE.last[(life.turn * 7) % PEOPLE.last.length]}`
  life.pending.push({
    id: uid(life, 'p'), kind: 'firmCall', title: put(C.title, { firm: f.name }),
    text: bid.pushed ? put(C.again, { who: b.name, price: money(bid.price) }) : put((C as Record<string, string>)[bid.id.split(':')[0]], { firm: f.name, place: kindOf(f.careerId).place, price: money(bid.price), part: `${Math.round(b.part * 100)}%`, man }),
    options: [
      { id: 'sell', label: put(b.part === 1 ? C.sell : C.sellPart, { price: money(bid.price), part: `${Math.round(b.part * 100)}%` }), detail: put(b.part === 1 ? C.sellNote : C.partNote, { keep: money(q.keep) }) },
      ...(bid.pushed ? [] : [{ id: 'push', label: C.push, detail: C.pushNote }]),
      { id: 'no', label: C.no, detail: C.noNote },
    ],
    data: { bid: bid.id, firm: f.id },
  })
}
export const resolveCall = (life: Life, option: string, data: Record<string, unknown>) => withFirm(life, data.firm as string | undefined, () => answerCall(life, option, data))
function answerCall(life: Life, option: string, data: Record<string, unknown>) {
  const f = firmOf(life)
  const bid = f?.bids?.list.find(b => b.id === data.bid)
  if (!f || !bid) return
  if (option === 'sell') return void takeBid(life, bid.id)
  if (option === 'push') {
    pushBid(life, bid.id)
    if (f.bids?.list.includes(bid)) callCard(life, f, bid)
    return
  }
  delete f.bids
  say(life, 'choice', put(L.call.kept, { firm: f.name }))
}

// ---- Family ----
const child = (life: Life, who: string) => life.people.find(p => p.id === who && p.alive && p.role === 'child' && p.age >= 18 && p.kid)
export function bringIn(life: Life, who: string): string | null {
  const f = firmOf(life)
  const p = child(life, who)
  if (!f || !p) return 'That only works with a grown child and a business of your own.'
  if (p.kid!.firm) return `${firstName(p)} already works there.`
  if (p.kid!.retiredAt) return `${firstName(p)} is retired.`
  const s = joinStanding(life, p)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  p.kid!.firm = { since: life.turn, at: f.name, before: p.work ?? null }
  p.work = { careerId: f.careerId, level: 0, pay: kinPay(f), title: `Manager at ${f.name}` }
  const chair = named(life, f).find(m => m.kin === p.id)
  if (chair) f.crew = [...(f.crew ?? []).filter(m => m.kin !== p.id), chair]
  sync(life)
  const seated = findStaffer(life, f, chair?.id)
  if (seated) p.work = { ...p.work, pay: seated.pay, title: `${seated.title} at ${f.name}` }
  delete p.was
  p.rel = clamp(p.rel + 5, 0, 100)
  tell(life, 2, 'people', put(L.joined, { name: firstName(p), firm: f.name }))
  bump(life, 'happiness', 5)
  return null
}
/** The business is gone, so whoever worked in it needs something else. */
export function letGo(life: Life, name: string) {
  for (const p of life.people) if (p.kid?.firm?.at === name && !p.kid.firm.owns) leave(life, p, name)
}
function leave(life: Life, p: Person, name: string) {
  const { before } = p.kid!.firm!
  delete p.kid!.firm
  p.work = before
  if (!before) p.was = { careerId: 'office', level: 0, pay: 45000 }
  else if (p.alive) say(life, 'people', put(L.back, { firm: name, name: firstName(p), job: withArticle(inline(doing(p))) }))
}
/** It is theirs now, and so is what is left of the loan. */
export function handOver(life: Life, who: string): string | null {
  const f = firmOf(life)
  const p = child(life, who)
  if (!f || !p?.kid!.firm || p.kid!.firm.owns) return 'Bring them into the business first.'
  const s = handStanding(life, p)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const loan = loanOf(life)
  give(p, f, loan?.balance ?? 0)
  life.money.loans = life.money.loans.filter(l => l !== loan)
  const name = firstName(p)
  delete life.career.job!.firm
  endJob(life, `Handed it to ${name}`)
  if (life.age >= K.retire && !life.firms.length) {
    life.career.retired = true
    life.career.retiredAge = life.age
  }
  refreshOpenings(life)
  p.rel = clamp(p.rel + 8, 0, 100)
  tell(life, 1, 'good', put(L.handed, { firm: f.name, name, cut: `${Math.round(K.cut * 100)}%` }))
  life.memory.flags.handed_down = life.age
  win(life, `Handed ${f.name} down to ${name}`, 85)
  bump(life, 'happiness', 8)
  bump(life, 'stress', -12)
  return null
}
export function give(p: Person, f: Firm, debt: number) {
  for (const k of ['bids', 'open', 'books', 'called', 'crew', 'crewFx', 'turned', 'hands', 'pe', 'help'] as const) delete f[k]
  p.kid!.firm!.owns = f
  p.kid!.firm!.debt = Math.round(debt)
  p.work = ownerWork(f)
}
/** A year for a grown child in the business, whoever owns it. True when that was their working life this year. */
export function kinYear(life: Life, p: Person): boolean {
  const mine = p.kid?.firm
  if (!mine || !p.work) return false
  if (!mine.owns) {
    // Brothers and sisters keep their jobs for as long as somebody in the family owns it
    if (!allFirms(life).some(o => o.job.firm!.name === mine.at) && !kinOwners(life).some(o => o.kid!.firm!.owns!.name === mine.at)) {
      leave(life, p, mine.at)
      return true
    }
    if (!allFirms(life).some(o => o.job.firm!.name === mine.at)) p.work.pay = Math.min(K.most, round(p.work.pay * (1 + K.raise), 100))
    return true
  }
  const f = mine.owns
  const rng = stream(life, `kin-firm-${p.id}`)
  const name = firstName(p)
  const slump = life.world.phase === 'recession'
  const drive = traitOf(p).drive * 0.5 + p.kid!.stats.discipline / 200
  const n = Math.max(1, Math.round(f.places * K.step))
  f.years++
  f.rep = Math.round(clamp(lerp(f.rep, 44 + drive * 30, 0.2) + rng.normal(0, FIRMS.rep.noise), 10, 95))
  mine.debt = Math.max(0, Math.round((mine.debt ?? 0) - (mine.debt ?? 0) * K.debt - 500))
  if (rng.chance(slump ? K.slump : K.slip)) {
    if (f.places - n < 1) {
      const small = f.places === 1 && !rng.chance(0.35)
      if (!small) {
        p.was = mine.before ?? { careerId: 'office', level: 0, pay: 45000 }
        p.work = null
        delete p.kid!.firm
        tell(life, 2, 'bad', put(L.kinGone, { firm: f.name, name }))
        news(life, 'kinGone', { name })
        bump(life, 'happiness', -7)
        regret(life, `${f.name} closed after you handed it down`, 30)
        return true
      }
    } else {
      f.places -= n
      say(life, 'people', put(L.kinDown, { name, firm: f.name, places: placesWord(f) }))
    }
  } else if (!slump && rng.chance(K.grow + drive * K.drive)) {
    f.places += n
    const boss = FIRMS.bosses.find(b => b.limit === null || b.limit >= f.places)!
    if (boss.id !== 'you' && (bossOf(f).limit ?? 1e9) < f.places) f.boss = boss.id
    say(life, 'people', put(L.kinUp, { name, firm: f.name, places: placesWord(f, f.places) }))
  }
  give(p, f, mine.debt)
  return true
}
/** What your kids send you from the business you handed down. */
export function kinMoney(life: Life): number {
  for (const p of kinOwners(life)) say(life, 'money', put(L.cut, { name: firstName(p), amount: money(cutOf(p)), firm: p.kid!.firm!.owns!.name }))
  return kinCut(life)
}
/** The words for somebody taking over: how many places and people. */
export const takeOverWords = (f: Firm) => ({ firm: f.name, places: placesWord(f), staff: String(teamOf(f)) })

/** What an event did to the business. */
export function firmFx(life: Life, fx: { rep?: number; places?: number; base?: number }, fund: number) {
  const f = firmOf(life)
  if (!f) return
  if (fx.rep) f.rep = clamp(f.rep + fx.rep, 5, 98)
  if (fx.base) f.base = Math.round(f.base * (1 + fx.base))
  if (fund) {
    const was = f.fund
    const book = ledger(life, f)
    f.fund = Math.max(0, Math.round(f.fund + fund))
    book.bill -= f.fund - was
  }
  if ((fx.places ?? 0) < 0 && f.places > 1) dropPlaces(life, f, Math.min(f.places - 1, -fx.places!))
  else if (fx.places) {
    const [stock, gear] = [stockEach(f.careerId) * fx.places, Math.round((kindOf(f.careerId).cost - stockEach(f.careerId)) * fx.places * 0.6)]
    const book = ledger(life, f)
    f.stock = stockOf(f) + stock
    f.gear = gearOf(f) + gear
    book.lost -= stock + gear
    f.places += fx.places
    f.boss = bossFor(f, f.places).id
  }
  const [was, pays] = [life.career.job!.title, life.career.job!.pay]
  sync(life)
  if ((fx.places ?? 0) > 0) stepUp(life, was, pays)
}

// ---- What kind it is on paper ----
const X = FORMS.lines
/** Money that leaves a C-corporation for its owner is a dividend, and gets taxed once more. */
const dividendTax = (f: Firm, n: number) => (taxedAs(f) === 'c' ? Math.round(n * TAXES.capitalGains.rate) : 0)
/** Now and then somebody gets hurt or loses money, and it lands on whoever stands behind the business. */
function claimYear(life: Life, f: Firm) {
  const C = FORMS.claims
  const rng = stream(life, `claim-${f.id}`)
  if (f.years < 1 || !rng.chance(claimOdds(f))) return
  const mate = f.form === 'gp' && f.owners?.length && rng.chance(C.partner) ? f.owners[0] : null
  const total = round(rng.range(C.size[0], C.size[1]) * (rng.chance(C.big) ? C.times : 1), 1000)
  const why = put(mate ? FORMS.partnerLine : rng.pick(riskRow(f.careerId).lines), { firm: f.name, partner: mate?.name.split(' ')[0] ?? '' })
  // A deal gone bad is not something insurance covers
  const paid = mate ? 0 : round(total * coverOf(f).pays, 100)
  let left = total - paid
  const said = [put(X.claim, { why, total: money(total) }).trim(), paid ? put(X.insured, { paid: money(paid) }).trim() : mate ? '' : X.none]
  const book = ledger(life, f)
  const inside = Math.min(left, f.fund)
  if (inside > 0) { f.fund -= inside; book.bill += inside; left -= inside; said.push(put(X.firm, { firm: f.name, amount: money(inside) }).trim()) }
  const room = Math.max(0, valueOf(f, life.career.perf) * C.borrow - loanOn(life))
  const lent = round(Math.min(left, room), 100)
  if (lent > 0) { borrow(life, lent); book.bill += lent; left -= lent; said.push(put(X.loan, { amount: money(lent) }).trim()) }
  if (left > 1) {
    const h = life.holding
    if (formOf(f).protect) said.push(put(X.wall, { amount: money(left) }))
    else if (h) {
      const from = Math.min(left, h.cash)
      h.cash -= from
      h.open.moved -= from
      book.moved = (book.moved ?? 0) + from
      book.bill += from
      said.push(put(X.hold, { holding: h.name, amount: money(from) }))
    } else {
      charge(life, left)
      book.putIn += left
      book.bill += left
      said.push(put(X.you, { form: formOf(f).name.toLowerCase(), amount: money(left) }))
      regret(life, `Lost your own savings over ${f.name}`, 30)
      bump(life, 'happiness', -8)
    }
  }
  tell(life, 1, 'bad', said.filter(Boolean).join(' '))
  f.rep = clamp(f.rep - 4, 5, 98)
  sync(life)
  bump(life, 'stress', 7)
}
/** Somebody comes in with money for a part of it. */
export function joinOwners(life: Life, f: Firm, id: string, share: number, put_: number) {
  const p = life.people.find(x => x.id === id)!
  const kind = formOf(f).partner ?? 'member'
  f.owners = [...(f.owners ?? []), { id, name: p.name, share: Math.round((1 - share) * 1000) / 1000, kind, put: put_, since: life.age }]
  f.mine = Math.round((f.mine ?? 1) * share * 1000) / 1000
  if (p.work && put_ > 0 && p.own) p.own.saved = Math.max(0, p.own.saved - put_)
  say(life, 'work', put(X.with, { partner: p.name, amount: money(put_), share: `${Math.round((1 - share) * 100)}%` }))
}
export function setForm(life: Life, to: FormPick, partner?: string, share = FORMS.split.options[0]): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  if (samePick(f, to)) return 'It is already that.'
  const s = changeStanding(life, f, to, partner)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const { fee, tax } = changeCost(life, f, to)
  const joins = formOf(to).partner && !f.owners?.length ? partner : undefined
  const put_ = joins ? round(valueOf(f, life.career.perf) * (1 - share), 100) : 0
  if (joins) {
    const ok = partnerStanding(life, life.people.find(p => p.id === joins), put_)
    if (ok.status !== 'ready') return `${missingLine(ok)}.`
  }
  life.money.cash -= fee + tax
  if (taxedAs(f) === 's' && taxedAs(to) !== 's') f.leftS = life.turn
  f.form = to.form
  if (to.asS) f.asS = true
  else delete f.asS
  f.formed = life.turn
  // They buy their part from you, so the money is yours
  if (joins) { joinOwners(life, f, joins, share, put_); life.money.cash += put_ }
  for (const o of f.owners ?? []) o.kind = formOf(f).partner ?? 'member'
  sync(life)
  tell(life, 2, 'work', put(tax ? X.changedTax : X.changed, { firm: f.name, form: formName(f), fee: money(fee), tax: money(tax) }).replace(/ a (S-|LLC)/, ' an $1'))
  return null
}
export function setCover(life: Life, value: NonNullable<Firm['cover']>): string | null {
  const f = firmOf(life)
  if (!f) return 'You do not own a business.'
  f.cover = value
  sync(life)
  return null
}
/** Somebody who knows goes through every kind with you, for the business you have or one you are about to open. */
export function hireCpa(life: Life, careerId?: string): string | null {
  const f = careerId ? null : firmOf(life)
  if (!f && !(careerId && FIRMS.kinds[careerId])) return 'Pick a business first.'
  const { fee, who, mine } = cpaDeal(life)
  if (life.money.cash < fee) return `That costs ${money(fee)}. You have ${money(life.money.cash)}.`
  life.money.cash -= fee
  if (f) f.advice = life.turn
  else life.advice = { ...life.advice, [careerId!]: life.turn }
  say(life, 'money', put(mine ? X.cpaFree : who ? X.cpaFriend : X.cpa, { fee: money(fee), who: who?.name ?? '' }))
  return null
}
/** Once in a long while the CPA who looked at it calls, when changing would be worth real money. */
function nudge(life: Life, f: Firm) {
  const C = FORMS.cpa
  if (f.advice === undefined || life.turn - Math.max(f.advice, f.nudged ?? -99) < C.gap || f.years < 3) return
  const a = advise(life, f)
  if (a.more < C.more || samePick(f, a.best.pick)) return
  f.nudged = life.turn
  tell(life, 3, 'money', put(X.nudge, { firm: f.name, form: `${/^(LLC|S-)/.test(a.best.name) ? 'an' : 'a'} ${a.best.name}`, amount: money(round(a.more, 1000)) }))
}

// ---- More than one ----
const H = SEVERAL.holding
/** What they add to each other, worked out again whenever one opens, closes or is sold. */
export function retie(life: Life) {
  const all = allFirms(life)
  for (const { job } of all) {
    const f = job.firm!
    const { customers, costs } = tieOf(life, f)
    const was = f.tie
    if ((was?.customers ?? 0) === customers && (was?.costs ?? 0) === costs) continue
    if (customers || costs) f.tie = { customers, costs }
    else delete f.tie
    if (life.career.job === job) sync(life)
    else withFirm(life, f.id, () => sync(life))
  }
}
/** A name nobody in your family of businesses has yet. */
export function nameFirm(life: Life, brand: string, city: string): string {
  const taken = new Set([...allFirms(life).map(o => o.job.firm!.name), ...kinOwners(life).map(p => p.kid!.firm!.owns!.name)])
  const [one, ...rest] = brand.split(' ')
  return [brand, `${life.first} ${brand}`, `${city} ${brand}`, `${one} and ${one} ${rest.join(' ')}`, ...Array.from({ length: 40 }, (_, i) => `${brand} ${i + 2}`)].find(n => !taken.has(n))!
}
export function firmId(life: Life, careerId: string): string {
  const taken = new Set([...allFirms(life).map(o => o.job.firm!.id), ...life.money.loans.map(l => l.firm)])
  for (let i = 0; ; i++) if (!taken.has(`biz-${careerId}-${life.turn}-${i}`)) return `biz-${careerId}-${life.turn}-${i}`
}
export const holdName = (life: Life) => put(H.name, { last: life.last })
/** The parent company, set up on the day the second business opens. */
export function setHolding(life: Life, name: string): string | null {
  if (life.holding) return null
  if (life.money.cash < SEVERAL.fee) return `Setting up a parent company costs ${money(SEVERAL.fee)}. You have ${money(life.money.cash)}.`
  const clean = name.trim().slice(0, 32) || holdName(life)
  life.money.cash -= SEVERAL.fee
  life.holding = { name: clean, since: life.age, cash: 0, open: noHold(life, 0), books: [] }
  life.holding.open.putIn = life.holding.open.fee = SEVERAL.fee
  tell(life, 3, 'work', put(H.made, { name: clean, fee: money(SEVERAL.fee) }))
  return null
}
const noHold = (life: Life, cash: number) => ({ age: life.age, was: cash, cash, moved: 0, putIn: 0, out: 0, fee: 0 })
/** The parent company's own year: the yearly filings, and its page in the books. */
function holdYear(life: Life) {
  const h = life.holding
  if (!h) return
  const fee = SEVERAL.yearly
  const inside = Math.min(h.cash, fee)
  h.cash -= inside
  life.money.cash -= fee - inside
  h.open.putIn += fee - inside
  h.open.fee += fee
  h.books = [...h.books, { ...h.open, age: life.age, cash: h.cash }].slice(-6)
  h.open = noHold(life, h.cash)
}
/** Money between your pocket ('me'), the parent company ('holding') and any of your businesses. Every move lands in both sets of books. */
export function moveMoney(life: Life, from: string, to: string, amount: number): string | null {
  const h = life.holding
  const firm = (id: string) => allFirms(life).find(o => o.job.firm!.id === id)?.job.firm
  const [a, b] = [firm(from), firm(to)]
  const ok = (id: string, f?: Firm) => id === 'me' || (id === 'holding' ? !!h : !!f)
  if (from === to || !ok(from, a) || !ok(to, b)) return 'Pick where it comes from and where it goes.'
  if (a && b && !h) return 'That takes a parent company.'
  const have = Math.floor(from === 'me' ? life.money.cash : a ? a.fund : h!.cash)
  const n = Math.round(amount)
  if (!(n >= 1)) return 'Pick an amount.'
  if (n > have) return `There is ${money(Math.max(0, have))} there.`
  const mine = from === 'me' || to === 'me'
  if (from === 'me') life.money.cash -= n
  else if (a) { const y = ledger(life, a); a.fund -= n; if (!mine) y.moved = (y.moved ?? 0) - n }
  else { h!.cash -= n; if (mine) h!.open.out += n; else h!.open.moved -= n }
  const tax = a ? dividendTax(a, n) : 0
  if (tax && to !== 'me') life.money.cash -= tax
  if (to === 'me') life.money.cash += n - tax
  else if (b) { const y = ledger(life, b); b.fund += n; if (mine) y.putIn += n; else y.moved = (y.moved ?? 0) + n }
  else { h!.cash += n; if (mine) h!.open.putIn += n; else h!.open.moved += n }
  const name = (id: string, f?: Firm) => (id === 'holding' ? h!.name : f?.name ?? '')
  say(life, 'money', put(from === 'me' ? H.in : to === 'me' ? H.out : H.moved, { amount: money(n), from: name(from, a), to: name(to, b) }) + (tax ? ` ${put(FORMS.lines.dividend, { tax: money(tax) })}` : ''))
  return null
}
/** Where a business that is not your job is heading: who runs it, and how thin you are spread. */
function sideTarget(life: Life, f: Firm) {
  return (f.boss === 'you' ? SEVERAL.you - SEVERAL.drag * otherDuties(life) : SEVERAL[f.boss]) + (life.stats.smarts - 55) * 0.05
}
/** A year at every business that is not your main job. What it pays you comes back as one number. */
export function sidesYear(life: Life): { salary: number; other: number; div: number } {
  const home = { salary: 0, other: 0, div: 0 }
  for (const { job } of [...life.firms]) {
    const id = job.firm!.id
    withFirm(life, id, () => {
      const c = life.career
      const rng = stream(life, `side-${id}`)
      c.perf = clamp(lerp(c.perf, sideTarget(life, job.firm!), 0.5) + rng.normal(0, 2.5), 0, 100)
      job.years++
      job.yearsAtLevel++
      const y = firmYear(life, rng, 0)
      home.salary += y.salary + y.bonus
      home.other += y.other
      home.div += y.div ?? 0
    })
  }
  return home
}
/** Leaving for something else. Whatever somebody runs for you stays yours, and the rest has to be sold. */
export function stepAway(life: Life, why: string): boolean {
  for (const { job } of [...life.firms]) if (job.firm!.boss === 'you') withFirm(life, job.firm!.id, () => endJob(life, why))
  const job = life.career.job
  if (!job?.firm || job.firm.boss === 'you') return false
  life.firms.unshift({ job, perf: life.career.perf })
  life.career.job = null
  say(life, 'work', put(SEVERAL.kept, { firm: job.firm.name, boss: FIRMS.bosses.find(b => b.id === job.firm!.boss)!.name }))
  return true
}
/** Which of them gets most of your week. */
export function setMain(life: Life, id: string): string | null {
  const at = life.firms.findIndex(o => o.job.firm!.id === id)
  if (at < 0) return 'That one already gets most of your week.'
  if (life.career.job && !life.career.job.firm) return 'You have a job. Leave it first.'
  if (life.career.retired) return 'You are retired.'
  const own = life.firms[at]
  const was = life.career.job
  life.firms.splice(at, 1, ...(was ? [{ job: was, perf: life.career.perf }] : []))
  life.career.job = own.job
  life.career.perf = own.perf
  say(life, 'work', put(SEVERAL.main, { firm: own.job.firm!.name }))
  return null
}
/** Once a business is gone, the next one takes your week, and a parent company with nothing under it closes. */
export function settleFirms(life: Life) {
  if (life.dead) return
  if (life.firms.length && !life.career.job && !life.career.retired && !life.edu.current) {
    const at = Math.max(0, life.firms.findIndex(o => o.job.firm!.boss === 'you'))
    const [own] = life.firms.splice(at, 1)
    life.career.job = own.job
    life.career.perf = own.perf
    refreshOpenings(life)
  }
  const h = life.holding
  if (h && !allFirms(life).length) {
    life.money.cash += h.cash
    delete life.holding
    say(life, 'work', put(H.gone, { name: h.name }))
  }
  retie(life)
}
/** The one thing about a business you should look at, if there is one. */
export function attention(life: Life): keyof typeof SEVERAL.flags | null {
  const f = firmOf(life)
  if (!f) return null
  const b = f.books?.at(-1)
  return f.bids?.turn === life.turn && f.bids.list.length ? 'offer' : f.rep < 34 ? 'word' : life.career.perf < 38 ? 'run' : b && b.interest + b.principal > takeOf(f) * 0.6 ? 'debt' : f.last?.how === 'slow' ? 'slow' : null
}
