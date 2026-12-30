import { leapCard, leapOver, meetCrew, resolveLeap } from './contacts'
import { lostPartners } from './partners'
import { dealBonus, dealsYear, ownYear, shut } from './equity'
import {
  AERO, PHRASES, STATE_SCHOOLS, EFFORTS, LADDERS, NAMES, SCHOOL_EDGE, knownFor, PATHS, PEOPLE, PICKABLE, PROMOTION, RESIDENT_PAY, SPECIALTIES, balance, careerById, plainTop, cityById, majorById, schoolType, specialtyById,
  BUSINESS, LOANS, INTERVIEWS, INTERNSHIPS, gradProgram, CHAINS, type CareerDef, type LevelDef, FIRMS, FORMS,
} from '../data'
import { placeMood } from './rentals'
import type { Firm, AeroKind, Effort, Job, Life, Opening, PendingOption } from '../types'
import { band, bandPosition, big, bump, clamp, cityPay, fresh, inline, lerp, money, regret, round, say, uid, win, withArticle, tell, news } from '../util'
import { stream, type Rng } from '../rng'
import { collegeDegree, currentGpa, isAero, isResident, meets } from '../cond'
import { judge, missingLine, must, type Need, type Standing } from '../req'
import { stageOf, suited } from '../ladder'
import { bestLevel, entryStanding, heldLevel, onFastTrack, promotionStanding, raiseStanding } from '../standing'
import { endPart } from './hiring'
import { helpedBy } from './intern'
import { askNext, bigStep, fill, markOf, starCard, type Sitting } from './interview'
import { costQuote, gradSchools, offersOpen, schoolBlock, schoolStanding, colleges } from './school'
import { schoolFits } from '../paths'
import { charge } from './wallet'
import { fieldMood } from './economy'
import { addLoan, startRepayment } from './loans'
import { landOn, leaveTown, moveOut } from './homes'
import { apprenticeYear, masterCard } from '../careers/trade'
import { partnerCard } from '../careers/accounting'
import { attendingCard } from '../careers/medicine'
import { firmId, firmYear, letGo, newFirm, setHolding, stepAway, sync } from './firm'
import { proYear } from './pro'
import { anyOpening, coachOpenings, coachRow, coachStanding, coachStep, coachTitle, coachYear, isCoach, joinCoach, leaveCoach } from '../careers/coach'
import { aeroKind, aeroNeeds, aeroOpenings, aeroPerf, aeroRow, aeroSpot, aeroStanding, aeroTitle, employerOf, ruleRow, stepAfter, chiefCard, joinAero, leaveAero, titleNote } from '../careers/aero'
import { FIRM_LOAN, S as SEVERAL, firmOf, firmPay, loanOf, otherDuties, proceeds, takeOf, valueOf } from '../firms'
import { fellowYear, fullTitle, keepTrack, trackCount, trackOf, trackPay, trackSeason } from './tracks'

/** An owner has the same hours to give, in an owner's words. */
const OWN_EFFORTS = Object.fromEntries(Object.entries(EFFORTS).map(([id, e]) => [id, { title: FIRMS.runs.title, options: e.options.map(o => ({ ...o, detail: (FIRMS.runs.effort as Record<string, string>)[o.id] ?? o.detail })) }]))
export const effortOptions = (careerId: string) => { const def = careerById(careerId); return (def.selfEmployed ? OWN_EFFORTS : EFFORTS)[def.effort] }
export const effortOf = (life: Life) => {
  const job = life.career.job
  return job ? effortOptions(job.careerId).options.find(o => o.id === life.career.effort)! : null
}

/** The pay range for a level, adjusted for city, major, specialty and school. */
export function payBand(life: Life, careerId: string, level: number, city: string, specialty?: string | null, employer?: string): [number, number, number] {
  const def = careerById(careerId)
  const lv = def.levels[level]
  let base = (isCoach(careerId) ? coachRow(life, level, employer) : isAero(careerId) ? aeroRow(life, careerId, level, employer) : lv.pay) as number[]
  if (lv.special === 'specialtyPay') {
    const pay = specialtyById(specialty ?? 'family').pay
    base = base.map(p => p * pay)
  }
  if (def.payFromMajor) {
    const major = majorById(collegeDegree(life)?.major ?? 'english')
    const anchor = lv.special === 'early' ? major.early : lv.special === 'between' ? (major.early + major.mid) / 2 : major.mid
    base = base.map(p => p * anchor)
  }
  // What you specialize in moves the whole range, once you are past training
  if (def.selfEmployed) base = firmPay(def, level)
  const track = lv.special === 'resident' || lv.special === 'apprentice' || life.career.training ? null : trackOf(life, careerId)
  if (track) base = base.map(p => p * trackPay(life, track))
  const place = 1 + (cityPay(city) - 1) * def.cityAdjust
  const degree = collegeDegree(life)
  const bumpable = ['accounting', 'finance', 'field', 'aerospace'].includes(def.group) && !def.selfEmployed && degree && life.career.expYears < 12
  const school = bumpable ? 1 + schoolType(degree.schoolType).tuning.payBump + (knownFor(degree.schoolName, degree.major) ? SCHOOL_EDGE.pay : 0) : 1
  return base.map(p => p * place * school) as [number, number, number]
}

export function jobTitle(life: Life, careerId: string, level: number, specialty?: string | null, years = 0, employer?: string): string {
  const def = careerById(careerId)
  if (isCoach(careerId)) return coachTitle(life, level)
  if (isAero(careerId)) return aeroTitle(life, careerId, level, employer)
  if (def.selfEmployed && life.career.job?.firm?.careerId === careerId && life.career.job.level === level) return life.career.job.title
  if (def.payFromMajor) return majorById(collegeDegree(life)?.major ?? 'english').jobs[level] ?? def.levels[level].title
  if (careerId === 'medicine' && specialty && level < 3) {
    const s = specialtyById(specialty)
    const sub = trackOf(life, careerId)
    if (level > 0 && sub?.title && sub.base!.includes(specialty)) return level === 1 ? sub.title : `Chief of ${inline(sub.name)}`
    return level === 0 ? `${LADDERS.medicine.stages![stageOf(years, s.years)]}, ${inline(s.name)}` : level === 1 ? s.title : `Chief of ${inline(s.name)}`
  }
  return def.levels[level].title
}

export function employerName(pool: string, city: string, rng: Rng): string {
  const town = (NAMES.local as unknown as Record<string, Record<string, string[]>>)[city]
  const here = town?.[pool] ?? (pool.endsWith('_corporate') ? town?.corporate : undefined)
  // Most hospitals are the ones in town, and about half the big offices are
  // A professor works at a school that is known for it, in state when there is one
  if (pool === 'university') {
    const known = STATE_SCHOOLS.filter(s => s.known.some(k => k === 'aerospace' || k === 'engineering'))
    const near = known.filter(s => s.state === cityById(city).state)
    return rng.pick(near.length ? near : known).name
  }
  const list = here && (pool === 'pro_team' || rng.chance(pool === 'hospital' ? 0.8 : 0.5)) ? here : NAMES.employers[pool as keyof typeof NAMES.employers]
  return rng.pick(list).replace('{city}', cityById(city).name)
}

/** What a business is called: your name on the sign. */
export const brandOf = (life: Life, def: CareerDef) => def.brand!.replace('{first}', life.first).replace('{last}', life.last)

export function makeOpening(life: Life, def: CareerDef, level: number, rng: Rng, specialty: string | null = null, kind?: AeroKind, at?: ReturnType<typeof aeroSpot>): Opening {
  if (isCoach(def.id)) return anyOpening(life, level, rng)
  const spot = isAero(def.id) ? at ?? aeroSpot(life, def, level, rng, kind) : null
  // The same record is a different step at every aerospace company
  if (spot) level = spot.level
  // A summer that points straight at this job pays more, and sometimes the same company calls
  const helped = life.career.expYears < 2 ? helpedBy(life, def.id) : undefined
  const knew = helped && !spot ? def.pools.find(p => p.pool === INTERNSHIPS.list.find(t => t.id === helped.id)?.pool) : undefined
  const called = !!knew && rng.chance(INTERNSHIPS.known)
  const pool = spot ? spot.pool : called ? knew : def.levels[level].pool ? { pool: def.levels[level].pool!, weight: 1, shift: 0, stress: 0 } : rng.weighted(def.pools, p => p.weight)
  const city = spot ? spot.city : def.onlyCities && !def.onlyCities.includes(life.city) ? rng.pick(def.onlyCities) : life.city
  const pay = payBand(life, def.id, level, city, specialty, spot?.employer)
  const { career, edu } = life
  const fresh = career.expYears < 2
  const eco = balance(life).economy.phases[life.world.phase]
  let quality = fresh ? (currentGpa(life) - 3.2) * 0.14 + (helped ? INTERNSHIPS.edge : edu.internships.length ? 0.06 : -0.04) : (career.perf - 50) * 0.006 + (life.stats.reputation - 50) * 0.003
  // A slow economy, a record or a long gap costs you money, not the job
  const mood = fieldMood(life, def.group)
  quality += (eco.hire * mood.hire - 1) * 0.12 - ('record' in life.memory.flags ? 0.12 : 0) - Math.min(0.12, Math.max(0, career.unemployedYears - 1) * 0.03)
  let amount = band(pay, 0.5 + pool.shift + quality + rng.normal(0, 0.13))
  const current = career.job
  if (current && careerById(current.careerId).group === def.group && !def.selfEmployed) amount = Math.max(amount, Math.min(current.pay * rng.range(1.03, 1.14), pay[2] * 1.06))
  return {
    id: uid(life, 'o'), careerId: def.id, level, title: jobTitle(life, def.id, level, specialty, 0, spot?.employer), employer: spot ? spot.employer : called ? helped!.company : def.brand ? brandOf(life, def) : employerName(pool.pool, city, rng),
    pool: pool.pool, pay: round(amount, 250), city, stressShift: pool.stress, status: 'open', specialty,
  }
}
/** Years left on a military contract. */
export const contractLeft = (life: Life) => (life.career.job && careerById(life.career.job.careerId).contract ? Math.max(0, 4 - life.career.job.years) : 0)
/** What stands between you and any full-time job, whatever the job asks for. */
function tied(life: Life): Need | null {
  if (life.edu.k12) return must('High school', false, 'Still in class', 'Full-time work opens when you finish or leave.', 'Finished')
  if (life.edu.current && life.edu.current.level !== 'associate') return must('School', false, 'Still a full-time student', 'You can take this job once you finish or leave.', 'Finished')
  if (isResident(life)) return must('Residency', false, 'Still in it', 'Residency is a contract.', 'Finished')
  if (life.career.training) return must('Fellowship', false, 'Still in it', 'You can take this job when your training ends.', 'Finished')
  const left = contractLeft(life)
  return left ? must('Military contract', false, `${left} year${left === 1 ? '' : 's'} to go`, undefined, 'Finished') : null
}
export const openingStanding = (life: Life, o: Pick<Opening, 'careerId' | 'level' | 'via' | 'specialty'> & { pool?: string; employer?: string }): Standing => {
  // A current chief can transfer even though the first seat requires promotion.
  const job = life.career.job
  const def = careerById(o.careerId)
  const lateral = o.via === 'recruiter' && job?.careerId === o.careerId && job.level === o.level &&
    (o.careerId !== 'medicine' || job.specialty === o.specialty) && !def.selfEmployed &&
    !['partner', 'managing', 'apprentice'].includes(def.levels[o.level].special ?? '')
  const own = isCoach(def.id) ? coachStanding(life, o.level, o.employer) : isAero(def.id) ? aeroStanding(life, o) : entryStanding(life, def, o.level, lateral)
  const more = aeroNeeds(life, o)
  const s = more.length ? judge([...own.needs, ...more]) : own
  const stop = tied(life)
  return stop ? judge([stop, ...s.needs]) : s
}

/** This year's openings: every job you qualify for, the ones you are just short of, and a spread of ones you can't get yet, so you can see what is out there. */
export function refreshOpenings(life: Life) {
  const rng = stream(life, 'openings', life.edu.degrees.length)
  const job = life.career.job
  life.career.applied = 0
  if (life.career.retired || life.age < 16) {
    life.career.openings = []
    return
  }
  const cfg = PATHS.openings
  const out: Opening[] = []
  const extra: Opening[] = []
  /** Every aerospace company you could join. They are picked from their own page, so they do not crowd out the list */
  const flight: Opening[] = []
  // Businesses have their own screen. Nobody posts an opening for one
  const browse = suited(life)
  for (const def of browse) {
    if (def.selfEmployed) continue
    if (isAero(def.id)) {
      flight.push(...aeroOpenings(life, def, rng))
      continue
    }
    if (isCoach(def.id)) {
      out.push(...coachOpenings(life, rng))
      continue
    }
    const best = bestLevel(life, def)
    if (best.standing.status === 'no') continue
    const specialty = def.id === 'medicine' ? life.edu.specialty : null
    const same = job?.careerId === def.id
    // Same line of work: a move at your level or higher. Partners and one-of-a-kind roles don't get those.
    if (same && best.level < job!.level) {
      if (!def.levels[job!.level].special) out.push(makeOpening(life, def, job!.level, rng, job!.specialty ?? null))
      continue
    }
    out.push(makeOpening(life, def, best.level, rng, specialty))
    if (best.standing.status === 'close') {
      const lower = def.entries.map(e => e.level).filter(l => l < best.level && (!same || l >= job!.level) && entryStanding(life, def, l).status === 'ready').sort((a, b) => b - a)[0]
      if (lower !== undefined) out.push(makeOpening(life, def, lower, rng, specialty))
    }
    if (def.group !== 'banking' && def.pools.length > 1 && rng.chance(0.4)) extra.push(makeOpening(life, def, best.level, rng, specialty))
  }
  // Nobody with a career wants to scroll past every cashier job in town
  const floor = job ? job.pay * 0.5 : 0
  const worth = (o: Opening) => o.pay >= floor
  // What you trained for comes first, so a new teacher always sees teaching jobs. Then the best pay
  const mine = (o: Opening) => Number(careerById(o.careerId).entries.some(e => e.level === o.level && (e.when.license || e.when.major || e.when.degree || e.when.exp || e.when.internship) && meets(life, e.when)))
  const list = out.filter(worth).sort((a, b) => mine(b) - mine(a) || b.pay - a.pay).slice(0, cfg.most)
  // Good years put more jobs on the board, bad ones fewer
  const want = life.world.phase === 'recession' ? cfg.least : clamp(rng.int(cfg.least, cfg.most - 2) + (life.world.phase === 'boom' ? 2 : 0), cfg.least, cfg.most)
  for (const o of extra.filter(worth)) if (list.length < want - 5) list.push(o)
  // The rest of the market, closest to reach first, and never five from the same field
  const seen = new Set(list.map(o => `${o.careerId}:${o.level}`))
  const flies = new Set(flight.map(o => o.careerId))
  const rest = browse.filter(d => !d.selfEmployed && !flies.has(d.id)).flatMap(def => [...new Set(def.entries.map(e => e.level))].filter(level => !seen.has(`${def.id}:${level}`) && !(job?.careerId === def.id && level <= job.level)).map(level => ({ def, level, miss: entryStanding(life, def, level).needs.filter(n => !n.ok).length }))).filter(x => x.miss > 0)
  const count: Record<string, number> = {}
  const add = (id: string) => { count[LADDERS[id].field] = (count[LADDERS[id].field] ?? 0) + 1 }
  for (const o of list) add(o.careerId)
  while (list.length < want && rest.length) {
    const x = rng.weighted(rest, r => fieldMood(life, r.def.group).hire / (r.miss + 0.6) / (1 + (count[LADDERS[r.def.id].field] ?? 0) ** 2))
    rest.splice(rest.indexOf(x), 1)
    add(x.def.id)
    list.push(makeOpening(life, x.def, x.level, rng, x.def.id === 'medicine' ? rng.pick(SPECIALTIES).id : null))
  }
  life.career.openings = [...list, ...flight]
}

const AWAY = ['Moved on', 'Back to school', 'Retired', 'Quit']
export function endJob(life: Life, why: string, price?: number, soldTo?: string) {
  const job = life.career.job
  if (!job) return
  const firm = job.firm
  // Somebody else already runs it, so it stays yours while you do something else
  if (AWAY.includes(why) && price === undefined && stepAway(life, why)) return
  if (firm) keepBooks(life, firm)
  if (firm) {
    sellFirm(life, why, price, soldTo)
    letGo(life, firm.name)
  }
  if (isCoach(job.careerId)) leaveCoach(life)
  life.career.history.push({ title: fullTitle(life), employer: job.employer, careerId: job.careerId, from: job.startAge, to: life.age, lastPay: Math.round(job.pay), why, city: life.city, level: job.level })
  life.memory.flags[`held_${job.careerId}`] = Math.max(heldLevel(life, job.careerId), job.own ? plainTop(careerById(job.careerId)) : job.careerId === 'medicine' ? Math.min(job.level, 1) || -1 : ['partner', 'managing'].includes(careerById(job.careerId).levels[job.level].special ?? '') ? careerById(job.careerId).levels.findIndex(l => l.special === 'partner') - 1 : isAero(job.careerId) ? ruleRow(employerOf(job.employer), job.careerId, job.level) : job.level)
  life.career.job = null
  if (job.careerId === 'private_equity') shut(life)
  if (isAero(job.careerId)) leaveAero(life)
  for (const f of ['star', 'star_full', 'promised', 'promo_no']) delete life.memory.flags[f]
  if (job.careerId.startsWith('military')) {
    if (life.housing === 'barracks') landOn(life, 'roommates')
    if (job.years >= 3 && !('gi_bill' in life.memory.flags)) {
      life.memory.flags.gi_bill = life.turn
      life.memory.flags.gi_years = 4
      tell(life, 4, 'good', 'You earned the GI Bill: four years of tuition and a housing check if you go to school.')
    }
  }
  if (!firm && life.money.firmCapital > 0) {
    life.money.cash += life.money.firmCapital
    say(life, 'money', `The firm returned your ${money(life.money.firmCapital)} of partner capital.`)
    life.money.firmCapital = 0
  }
}

/** What came out of the price, for one sentence. */
export function partsWord(q: ReturnType<typeof proceeds>): string {
  const list = [q.fee && `${money(q.fee)} in fees`, q.tax && `${money(q.tax)} in taxes`, q.debt && `the ${money(q.debt)} loan`].filter(Boolean) as string[]
  return list.length > 1 ? `${list.slice(0, -1).join(', ')} and ${list.at(-1)}` : list[0] ?? 'nothing at all'
}
/** The price lands, and the bank gets paid first. */
export function settleSale(life: Life, q: ReturnType<typeof proceeds>) {
  const loan = loanOf(life)
  life.money.cash += q.keep
  if (!loan || !q.debt) return
  loan.balance -= q.debt
  if (loan.balance < 1) life.money.loans = life.money.loans.filter(l => l !== loan)
}
/** Leaving your own business means selling it, unless it already closed. */
/** The parent company keeps the old books of whatever leaves it, so past years still add up. */
function keepBooks(life: Life, f: Firm) {
  const h = life.holding
  if (h && f.books?.length) h.gone = [...(h.gone ?? []), { name: f.name, books: structuredClone(f.books) }].slice(-6)
}
function sellFirm(life: Life, why: string, price = firmOf(life) ? valueOf(firmOf(life)!, life.career.perf) : 0, soldTo?: string) {
  const job = life.career.job!
  if (!job.firm || why === 'Closed' || why.startsWith('Handed')) return
  if (price < 1) return void tell(life, 4, 'info', `You closed ${job.employer}. There was not enough there yet for anyone to buy.`)
  const q = proceeds(life, price)
  settleSale(life, q)
  life.sold = [...(life.sold ?? []), { name: job.employer, careerId: job.careerId, places: job.firm.places, to: soldTo ?? '', turn: life.turn, price: Math.round(price) }].slice(-8)
  tell(life, 2, 'good', FIRMS.lines.sold.replace('{firm}', job.employer).replace('{price}', money(q.price)).replace('{parts}', partsWord(q)).replace('{keep}', money(q.keep)))
  win(life, `Sold ${job.employer} for ${money(q.price)}`, price > 1000000 ? 90 : price > 200000 ? 55 : 25)
}
/** The money ran out. The loan did not. */
export function closeFirm(life: Life) {
  const job = life.career.job!
  const loan = loanOf(life)
  tell(life, 2, 'bad', `You had to close ${job.employer}. ${life.world.phase === 'recession' ? 'Customers stopped spending' : 'Two slow quarters in a row emptied the account'}${loan ? `, and you still owe ${money(loan.balance)} on the loan` : ''}.`)
  news(life, 'closed', { employer: job.employer })
  regret(life, `${job.employer} did not make it`, 35)
  bump(life, 'happiness', -13)
  bump(life, 'stress', 10)
  lostPartners(life, life.career.job!.firm!, FORMS.split.bill)
  endJob(life, 'Closed')
}

export function takeJob(life: Life, o: Pick<Opening, 'careerId' | 'level' | 'title' | 'employer' | 'pool' | 'pay' | 'city' | 'stressShift' | 'specialty'>, quiet = false) {
  const def = careerById(o.careerId)
  const rng = stream(life, 'boss', life.count)
  const before = life.career.job
  endJob(life, 'Moved on')
  if (life.edu.current && life.edu.current.level !== 'associate') life.edu.current = null
  if (def.startCost) charge(life, def.startCost)
  const biz = def.selfEmployed ? firmId(life, def.id) : ''
  if (def.startLoan) addLoan(life, 'practice', FIRM_LOAN, def.startLoan, LOANS.practice.rate, BUSINESS.loanYears * 12).firm = biz
  const moved = o.city !== life.city
  if (moved) {
    life.city = o.city
    leaveTown(life)
  }
  const who = rng.pick(['she', 'he'] as const)
  const boss = `${rng.pick(PEOPLE.first[who])} ${rng.pick(PEOPLE.last)}`
  const job: Job = {
    careerId: o.careerId, level: o.level, title: o.title, employer: o.employer, pool: o.pool, pay: o.pay, yearsAtLevel: 0, years: 0,
    startAge: life.age, boss, stressShift: o.stressShift, specialty: o.specialty ?? null,
  }
  life.career.job = job
  if (def.selfEmployed) {
    job.firm = newFirm(def, o.employer, o.pay, biz)
    sync(life)
  }
  keepTrack(life, o)
  if (o.careerId === 'military') moveOut(life, 'barracks')
  delete life.memory.flags.ready_promo
  life.career.retired = false
  life.career.unemployedYears = 0
  life.career.passedOver = 0
  life.career.perf = clamp(lerp(life.career.perf, 54, life.career.history.length ? 0.35 : 1), 30, 82)
  life.career.peakPay = Math.max(life.career.peakPay, o.pay)
  // A full-time job ends the part-time one. The other openings stay up until next year
  endPart(life)
  life.edu.hours = 'none'
  life.career.openings = life.career.openings.filter(x => !(x.careerId === o.careerId && x.employer === o.employer && x.level === o.level))
  if (!quiet && def.brand) {
    tell(life, 2, 'good', `You opened ${o.employer} with ${money(def.startCost!)} of your own${def.startLoan ? ` and a ${money(def.startLoan)} loan` : ''}. A normal year should bring you about ${money(o.pay)}.`)
    big(life, { kind: 'job', head: o.employer, sub: 'Open for business' })
  } else if (!quiet) tell(life, 2, 'good', `${def.selfEmployed ? `You went out on your own as ${withArticle(o.title)}` : `You started as ${withArticle(o.title)} at ${o.employer}`} for ${money(o.pay)}${moved ? `, and moved to ${cityById(o.city).name}` : ''}.`)
  meetCrew(life)
  if (isAero(o.careerId)) joinAero(life, before, quiet)
  if (isCoach(o.careerId)) joinCoach(life)
}

/** Opens another business and keeps what you already do. The new one is yours to run unless you have a job, and then a manager runs it. */
export function openAnother(life: Life, o: Opening, holding?: string): string | null {
  const c = life.career
  const working = !!c.job && !c.job.firm
  if (firmOf(life) || life.firms.length) {
    const cost = careerById(o.careerId).startCost ?? 0
    if (!life.holding && life.money.cash < SEVERAL.fee + cost) return `A second business needs a parent company. That is ${money(SEVERAL.fee)} on top of the ${money(cost)} to open.`
    const no = setHolding(life, holding ?? '')
    if (no) return no
  }
  // Opening it runs the whole first day of a job, and then everything about the job you have goes back the way it was
  const was = structuredClone(c)
  const { retired } = c
  const flags = { ...life.memory.flags }
  const crew = structuredClone(life.contacts)
  c.job = null
  takeJob(life, o)
  life.contacts = crew
  const own = { job: c.job! as Job, perf: 54 }
  for (const k of Object.keys(c)) delete (c as unknown as Record<string, unknown>)[k]
  Object.assign(c, was)
  life.memory.flags = flags
  life.firms.push(own)
  if (working || retired) {
    own.job.firm!.boss = 'manager'
    own.job.pay = takeOf(own.job.firm!)
  }
  return null
}

export function offerCard(life: Life, o: Opening) {
  life.pending.push({
    id: uid(life, 'p'), kind: 'offer', title: `${o.employer.replace(/^your/, 'Your')} made an offer`,
    text: `${o.title}, ${cityById(o.city).name}. ${money(o.pay)} a year${o.city !== life.city ? ', and you would have to move' : ''}.${life.career.job ? ` You make ${money(life.career.job.pay)} now.` : ''}${isAero(o.careerId) ? ` ${titleNote(life, o)}` : ''}`.trim(),
    options: [{ id: 'yes', label: 'Accept', detail: money(o.pay) }, { id: 'counter', label: 'Ask for more', detail: 'Usually works. Sometimes the offer goes away.' }, { id: 'no', label: 'Turn it down' }],
    data: { opening: { ...o } },
  })
}

export function resolveOffer(life: Life, option: string, o: Opening) {
  const w = balance(life).work
  if (option === 'no') return say(life, 'choice', `You turned down ${o.employer}.`)
  if (option === 'counter') {
    const rng = stream(life, 'counter', life.count)
    const roll = rng.next()
    const win = clamp(w.counterWin + (life.stats.reputation - 50) / 250 + (life.career.perf - 50) / 250, 0.25, 0.8)
    if (roll < win) {
      o.pay = round(o.pay * (1 + rng.range(w.counterBump[0], w.counterBump[1])), 250)
      say(life, 'good', `${o.employer} raised the offer to ${money(o.pay)}.`)
    } else if (roll > 1 - w.counterLose) {
      say(life, 'bad', `${o.employer} went with someone else after you asked for more.`)
      return
    } else say(life, 'info', `${o.employer} held firm at ${money(o.pay)}. You took it.`)
  }
  takeJob(life, o)
}

const place = (o: Opening) => `${o.employer}, ${cityById(o.city).name}. ${money(o.pay)}`
/** The card you see right after a degree: every job you qualify for, plus more school if it fits. */
export function graduationCard(life: Life) {
  refreshOpenings(life)
  const ready = life.career.openings.filter(o => openingStanding(life, o).status === 'ready')
  const seen = new Set<string>()
  // Five sorts of aerospace employer are five different lives, so they each get a line
  const key = (o: Opening) => (isAero(o.careerId) ? `${o.careerId}:${o.pool}` : o.careerId)
  const jobs = ready.filter(o => !seen.has(key(o)) && seen.add(key(o)))
  const all = jobs.filter(o => !['retail', 'office', 'military', 'military_officer'].includes(o.careerId))
  // An aerospace degree is about aerospace first. Other engineers see it after their own field
  const flight = all.filter(o => isAero(o.careerId))
  const ground = all.filter(o => !isAero(o.careerId))
  const good = collegeDegree(life)?.major === AERO.majors[0] ? [...flight, ...ground] : [...ground.slice(0, 3), ...flight, ...ground.slice(3)]
  const many = flight.length > 2 ? 5 : 4
  const show = [...good.slice(0, many), ...jobs.filter(o => !good.includes(o))].slice(0, good.length > 2 ? many : 3)
  // Each type of aerospace company is one line here, and its companies are the next card
  const types = show.filter(o => isAero(o.careerId))
  const offers = [...show.filter(o => !isAero(o.careerId)), ...ready.filter(o => types.some(t => key(t) === key(o)))]
  const options: PendingOption[] = offersOpen(life).filter(o => gradProgram(o.programId)).map(o => ({ id: `seat:${o.id}`, label: `Start at ${o.schoolName}`, detail: o.programId === 'macc' ? 'Your seat is waiting' : `${gradProgram(o.programId)!.name}. Your seat is waiting` }))
  const line = (o: Opening) => ({ id: `job${offers.indexOf(o)}`, label: o.title, detail: place(o) })
  options.push(...offers.filter(o => !isAero(o.careerId)).map(line), ...types.map(t => {
    const all = offers.filter(o => key(o) === key(t))
    return all.length > 1 ? { id: `type:${key(t)}`, label: AERO.kinds[t.pool.slice(5) as AeroKind].name, detail: `${all.map(o => o.employer).join(', ')}. From ${money(Math.min(...all.map(o => o.pay)))}` } : { ...line(t), label: `${AERO.kinds[t.pool.slice(5) as AeroKind].short}: ${t.title}` }
  }))
  if (collegeDegree(life) && !options.some(o => o.id.startsWith('seat:'))) for (const school of gradSchools(life).reverse()) {
    if (!schoolFits(life, school.programId) || schoolBlock(life, school) || life.edu.degrees.some(d => d.schoolType === school.programId) || options.some(o => o.id.startsWith(`apply:${school.programId}`))) continue
    if (schoolStanding(life, school).status !== 'ready' || life.edu.tried[school.id] === life.turn) continue
    options.push({ id: `apply:${school.id}`, label: school.programId === 'macc' ? 'One more year: master\'s in accounting' : `${gradProgram(school.programId)!.name} at ${school.name}`, detail: `${school.programId === 'macc' ? 'Reaches the 150 credits for the CPA' : 'You meet everything they ask for'}. About ${money(costQuote(life, school.programId, school.name).you)} a year` })
  }
  if (life.edu.level === 'associate') for (const c of colleges(life).filter(c => c.programId !== 'community' && schoolStanding(life, c).status === 'ready').sort((a, b) => b.gpa - a.gpa).slice(0, 2)) options.push({ id: `apply:${c.id}`, label: `Transfer to ${c.name}`, detail: 'Your 60 credits come with you' })
  options.push({ id: 'none', label: 'Look around first', detail: 'Everything stays open under Career' })
  life.pending.push({
    id: uid(life, 'p'), kind: 'graduate', title: 'What now?',
    text: good.length ? 'These are the jobs you qualify for. Every one of them is yours if you want it.' : 'These doors are open today. More open with experience or more school.', options, data: { offers },
  })
}

/** The second half of picking an aerospace job: you chose the type, now the company. */
export function companyCard(life: Life, type: string, offers: Opening[]) {
  const list = offers.filter(o => `${o.careerId}:${o.pool}` === type)
  const kind = AERO.kinds[type.split(':aero_')[1] as AeroKind]
  life.pending.unshift({
    id: uid(life, 'p'), kind: 'graduate', title: kind.name, text: kind.blurb, data: { offers },
    options: [...list.map(o => ({ id: `job${offers.indexOf(o)}`, label: o.employer, detail: `${o.title}, ${cityById(o.city).name}. ${money(o.pay)}` })), { id: 'back', label: 'Look at the other types', detail: 'Nothing is decided yet' }],
  })
}

/** side is the part of other that comes from businesses besides your main job. It pays self-employment tax */
export interface WorkYear { salary: number; bonus: number; other: number; side?: number; /** The part of other that is dividends from a C-corporation */ div?: number }

/** One year of work: pay, bonus, review, layoffs, promotion and raise. */
export function workYear(life: Life): WorkYear {
  const { career } = life
  const w = balance(life).work
  const eco = balance(life).economy.phases[life.world.phase]
  const mood = fieldMood(life, career.job ? careerById(career.job.careerId).group : '')
  const job = career.job
  const track = trackOf(life)
  const season = trackSeason(life, track)
  if (!job) {
    if (!life.edu.current && !career.retired && !career.part) career.unemployedYears++
    return { salary: 0, bonus: 0, other: 0 }
  }
  const def = careerById(job.careerId)
  const lv: LevelDef = def.levels[job.level]
  const rng = stream(life, 'work')
  const effort = effortOf(life)!

  // Effort sets where performance is heading. Each year moves about halfway there.
  career.perf = clamp(lerp(career.perf, perfTarget(life), w.perfPull) + rng.normal(0, 2.5), 0, 100)
  life.edu.network = clamp(life.edu.network + (life.edu.network < 75 ? 1.2 : 0.3) + (career.effort === 'high' ? 1 : 0), 0, 100)
  career.expYears++
  career.exp[def.group] = (career.exp[def.group] ?? 0) + 1
  if (career.effort === 'high') career.hard[def.group] = (career.hard[def.group] ?? 0) + 1
  job.years++
  job.yearsAtLevel++
  trackCount(life)

  if (def.maxAge && life.age >= def.maxAge) {
    tell(life, 1, 'work', def.out!)
    news(life, 'ageLimit')
    const half = job.pay * 0.5
    endJob(life, 'Reached the age limit')
    return { salary: half, bonus: 0, other: 0 }
  }

  if (def.anywhere) return proYear(life)
  if (isCoach(def.id)) return coachWork(life)
  if (job.firm) {
    const year = firmYear(life, rng, effort.pay)
    if (life.career.job?.careerId === 'electrical_contractor') masterCard(life)
    return year
  }

  if (job.own) return ownYear(life)

  // This year's pay
  let salary = job.pay * (1 + effort.pay)
  let bonus = 0
  if (def.swing) {
    const swing = clamp(1 + rng.normal(0, def.swing) + (life.world.phase === 'boom' ? 0.1 : life.world.phase === 'recession' ? -0.22 : 0) + (mood.hire - 1) * 0.3 + (career.perf - 50) / 250, 0.35, 1.8)
    salary *= swing
    tell(life, 3, swing < 0.85 ? 'bad' : swing > 1.15 ? 'good' : 'work', `You had ${swing < 0.85 ? 'a slow year' : swing > 1.15 ? 'a big year' : 'a steady year'} and you cleared ${money(salary)}.`)
  }
  if (lv.bonus) {
    const rank = clamp((career.perf - 38) / 42 + rng.normal(0, 0.14), 0, 1)
    const share = lerp(lv.bonus[0], lv.bonus[1], rank) * eco.bonus * (0.5 + mood.raise / 2) * season * (job.careerId === 'private_equity' ? dealBonus(life) : 1)
    bonus = round(job.pay * share, 1000)
    const bucket = rank > 0.68 ? 'in the top group' : rank > 0.32 ? 'in the middle group' : 'in the bottom group'
    const deals = ['banking', 'consulting', 'sales'].includes(def.group)
    tell(life, 4, rank > 0.68 ? 'good' : rank > 0.32 ? 'work' : 'bad', `Your ${def.group === 'sales' ? 'commission' : 'bonus'} was ${money(bonus)}, ${bucket}${!deals ? '' : life.world.phase === 'recession' ? ' in a bad year for deals' : life.world.phase === 'boom' ? ' in a hot market' : ''}.`)
    if (bonus > 400000) win(life, `A ${money(bonus)} bonus`, 70)
  } else if (career.perf >= 68 && !['retail', 'trade', 'teaching', 'medicine', 'police', 'fire', 'military', 'nursing', 'property', 'food'].includes(def.group)) bonus = round(job.pay * 0.04, 100)

  // The gain on a sale is paid out with the bonus
  if (job.careerId === 'private_equity') bonus += dealsYear(life)

  const fellow = fellowYear(life)
  if (fellow !== null) return { salary: fellow, bonus: 0, other: 0 }
  if (lv.special === 'apprentice') return apprenticeYear(life, rng, salary)
  if (isResident(life)) {
    job.pay = RESIDENT_PAY[Math.min(job.years, RESIDENT_PAY.length - 1)]
    const years = specialtyById(job.specialty!).years
    job.title = jobTitle(life, 'medicine', 0, job.specialty, job.years)
    if (job.years >= years) {
      career.licenses.push('physician')
      job.level = 1
      startRepayment(life)
      job.level = 0
      tell(life, 1, 'good', `You finished residency. ${years} years of ${inline(specialtyById(job.specialty!).name)} training, and you are finally the one who signs the chart.`)
      big(life, { kind: 'license', head: specialtyById(job.specialty!).title, sub: `${years} years of residency, done` })
      win(life, `Became ${withArticle(specialtyById(job.specialty!).title)}`, 95)
      bump(life, 'reputation', 8)
      attendingCard(life)
    }
    return { salary, bonus, other: 0 }
  }

  // Layoffs and firings
  const kind = isAero(job.careerId) ? aeroKind(life) : null
  const layoff = def.layoff * (kind ? AERO.kinds[kind].layoff : 1) * eco.layoff * mood.layoff * w.layoffScale * clamp(1.6 - career.perf / 85, 0.35, 1.6) * (track && !career.training ? track.layoff * (2 - Math.max(0.4, season)) : 1)
  if (career.perf < w.firePerf && rng.chance(0.45)) {
    tell(life, 2, 'bad', `You were fired from ${job.employer}. ${job.boss} said your work had not been there for a while, and you could not really argue.`)
    news(life, 'fired', { employer: job.employer })
    regret(life, `Fired from ${job.employer}`, 35)
    bump(life, 'happiness', -12)
    bump(life, 'reputation', -7)
    endJob(life, 'Fired')
    return { salary: salary * 0.7, bonus: 0, other: 0 }
  }
  if (rng.chance(layoff)) {
    const severance = round(job.pay * w.severance, 100)
    const ui = Math.min(18000, job.pay * w.unemploymentPay)
    tell(life, 2, 'bad', `You were laid off from ${job.employer} with ${money(severance)} in severance. They cut ${life.world.phase === 'recession' ? 'a tenth of the company' : 'your whole team'}.`)
    news(life, 'laidOff', { employer: job.employer })
    bump(life, 'happiness', -10)
    bump(life, 'stress', 10)
    endJob(life, 'Laid off')
    return { salary: salary * 0.6, bonus: 0, other: severance + ui }
  }

  // Promotion: meet everything and it happens, whether you ask for it now or they get to it next year
  const flags = life.memory.flags
  const step = promotionStanding(life)
  const over = step?.standing.status === 'ready' && canOffer(life, step) ? leapOver(life, step) : null
  if (over) {
    delete flags.ready_promo
    leapCard(life, over, step!.title, stepPay(life, step!.level))
  } else if (step?.standing.status === 'ready') {
    if ('ready_promo' in flags || (lv.maxYears && job.yearsAtLevel >= lv.maxYears)) {
      delete flags.ready_promo
      // Next year they come to you. A seat somebody else hands out, or a firm that is up or out, does not wait for an answer
      if (!(lv.maxYears && job.yearsAtLevel >= lv.maxYears) && canOffer(life, step)) bossOffer(life, step)
      else if (moveUp(life, step)) return { salary, bonus, other: 0 }
    } else if (canOffer(life, step) && stream(life, 'tapped').chance(onFastTrack(life) ? INTERVIEWS.star.offer : INTERVIEWS.offer.chance)) bossOffer(life, step)
    else if (!turnedDown(life)) {
      flags.ready_promo = life.turn
      const nudge = step.seat ? `You have everything they ask of ${withArticle(step.title)}, so put your name in.` : `You have everything it takes for ${step.title}, so ask for the promotion.`
      // Said once. After that the Career tab keeps the reminder
      if (!life.log.some(e => e.text === nudge)) say(life, 'work', nudge)
    }
  } else {
    delete flags.ready_promo
    const license = step?.standing.needs.find(n => !n.ok && n.label.includes('license'))
    if (license && step!.standing.needs.filter(n => !n.ok).length === 1) {
      if (!career.passedOver) say(life, 'work', `You are ready for ${step!.title} in every way but one: the ${license.label}.`)
      career.passedOver++
    }
  }
  if (lv.maxYears && job.yearsAtLevel >= lv.maxYears && step?.standing.status !== 'ready') {
    const severance = round(job.pay * 0.25, 1000)
    tell(life, 2, 'bad', `You were not promoted at ${job.employer}, and it was up or out. ${step ? `${missingLine(step.standing)}. ` : ''}They paid you ${money(severance)} to leave quietly.`)
    news(life, 'laidOff', { employer: job.employer })
    bump(life, 'happiness', -8)
    endJob(life, 'Not promoted')
    return { salary, bonus, other: severance }
  }

  fastYear(life)
  starCard(life)
  // Raise: 2% to 5% when performing, slowing near the top of the range
  const range = payBand(life, job.careerId, job.level, life.city, job.specialty)
  const position = bandPosition(range, job.pay)
  const quality = clamp((career.perf - 40) / 38, 0, 1)
  const rate = (career.perf < 40 ? 0.004 : lerp(w.raise[0], w.raise[1], quality)) * eco.raise * mood.raise * Math.max(0.6, season) * (1 - w.raiseTopSlow * Math.pow(position, 1.6))
  job.pay = Math.round(job.pay * (1 + rate))
  career.peakPay = Math.max(career.peakPay, job.pay)
  if (job.careerId === 'electrician') masterCard(life)
  return { salary, bonus, other: 0 }
}

/** A coach's year is a season. Between seasons, the next step up works the way it does anywhere. */
function coachWork(life: Life): WorkYear {
  const job = life.career.job!
  const flags = life.memory.flags
  const step = promotionStanding(life)
  if (step?.standing.status === 'ready' && 'ready_promo' in flags) {
    delete flags.ready_promo
    moveUp(life, step)
  }
  const year = coachYear(life)
  if (life.career.job !== job) return year
  if (promotionStanding(life)?.standing.status === 'ready') flags.ready_promo = life.turn
  else delete flags.ready_promo
  return year
}

type Step = NonNullable<ReturnType<typeof promotionStanding>>
const turnedDown = (life: Life) => life.turn - (life.memory.flags.promo_no ?? -99) < INTERVIEWS.offer.wait
const partnerSeat = (life: Life, step: Step) => careerById(life.career.job!.careerId).levels[step.level].special === 'partner'
const canOffer = (life: Life, step: Step) => (!step.seat || step.seat.odds >= 1) && !partnerSeat(life, step) && !turnedDown(life)
/** Sometimes the boss brings it up first. No questions, because they have seen the work. */
function bossOffer(life: Life, step: Step) {
  const job = life.career.job!
  const O = INTERVIEWS.offer
  const rng = stream(life, 'bossoffer')
  const pay = stepPay(life, step.level)
  const words = { boss: job.boss, title: step.title, pay: money(pay), now: money(job.pay) }
  const option = (id: 'take' | 'ask' | 'no') => ({ id, label: O[id][0], detail: fill(O[id][1], words) })
  life.pending.push({ id: uid(life, 'p'), kind: 'bossOffer', title: fill(fresh(life, rng, O.titles), words), text: fill(fresh(life, rng, O.texts), words), options: [option('take'), option('ask'), option('no')] })
}
export function resolveBossOffer(life: Life, option: string) {
  const job = life.career.job
  const O = INTERVIEWS.offer
  // Laid off or moved on by another card in the same stack
  const step = job && promotionStanding(life)
  if (!step) return
  if (option === 'no') {
    life.memory.flags.promo_no = life.turn
    say(life, 'choice', fill(O.stay, { boss: job.boss }))
    bump(life, 'stress', -6)
    return
  }
  let extra = 0
  if (option === 'ask') {
    const rng = stream(life, 'askmore')
    const won = rng.chance(clamp(O.odds + (life.career.perf - 60) / 150, 0.3, 0.8))
    if (won) extra = rng.range(O.more[0], O.more[1])
    say(life, won ? 'good' : 'info', fill(won ? O.won : O.held, { boss: job.boss }))
  }
  promote(life, extra)
}
/** They asked you to take the job your boss has. */
export function answerLeap(life: Life, option: string, who: string) {
  const step = life.career.job && promotionStanding(life)
  if (!step || !resolveLeap(life, option, who)) return
  delete life.memory.flags.ready_promo
  promote(life, option === 'take' ? CHAINS.leap.pay : 0)
  if (option === 'take') win(life, 'Promoted over the boss', 58)
}
/** The end of a fast track: it ran its years, or the work slowed down. */
function fastYear(life: Life) {
  const { flags } = life.memory
  if (flags.star === undefined) return
  const job = life.career.job!
  const slowed = life.career.effort !== 'high' || life.career.perf < INTERVIEWS.star.drop
  if (!slowed && onFastTrack(life)) {
    if (flags.star_full) bump(life, 'stress', INTERVIEWS.star.stress)
    return
  }
  delete flags.star
  delete flags.star_full
  tell(life, 2, slowed ? 'bad' : 'good', fill(slowed ? INTERVIEWS.star.lost : INTERVIEWS.star.over, { title: withArticle(job.title) }))
}
export function resolveStar(life: Life, option: string) {
  const S = INTERVIEWS.star
  const { flags } = life.memory
  if (option === 'no') { bump(life, 'reputation', 5); bump(life, 'happiness', 4) }
  else {
    flags.star = life.turn + (option === 'go' ? S.last : S.short) + 1
    if (option === 'go') flags.star_full = 1
    win(life, 'Put on the fast track', 60)
  }
  say(life, option === 'no' ? 'choice' : 'good', fill(S.said[option as 'go'], { boss: life.career.job?.boss ?? 'Your boss' }))
}

/** Three answers are in, or they went by the record. */
function settle(life: Life, s: Omit<Sitting, 'q'>, skipped: boolean, said?: { ok: boolean; text: string }) {
  const mark = INTERVIEWS.marks[skipped ? 1 : s.right]
  const L = INTERVIEWS.say
  const words = { n: String(s.right), boss: life.career.job?.boss ?? s.who, title: s.title, employer: s.who }
  const out = [said?.text ?? '', fill(skipped ? L.record : s.right === 3 ? L.great : s.right === 2 ? L.fine : L.weak, words)].filter(Boolean)
  if (s.for === 'job') {
    const o = s.opening!
    const standing = openingStanding(life, o)
    if (standing.status === 'ready' || stream(life, 'apply', life.count++).chance(clamp(standing.odds + (skipped ? 0 : mark.odds), 0.05, 0.95))) {
      o.pay = round(o.pay * (1 + (skipped ? 0 : mark.pay)), 250)
      offerCard(life, o)
      const card = life.pending.pop()!
      life.pending.unshift({ ...card, said: { ok: said?.ok ?? true, text: out.join(' ') } })
      return
    }
    const listed = life.career.openings.find(x => x.id === o.id)
    if (listed) listed.status = 'rejected'
    say(life, 'info', fill(L.lost, { ...words, missing: missingLine(standing) }))
    note(life, out)
    return
  }
  const step = promotionStanding(life)
  if (!step) return
  const flags = life.memory.flags
  const bar = careerById(life.career.job!.careerId).levels[life.career.job!.level].ready ?? 60
  const clear = life.career.perf - bar
  const ready = step.standing.status === 'ready'
  // Borderline and a poor interview: one more year, promised. Anybody clearly over the line goes up whatever they answered
  if (ready && !skipped && s.right < 2 && clear < INTERVIEWS.edge && !step.seat && flags.promised === undefined && !onFastTrack(life)) {
    flags.promised = life.turn
    flags.ready_promo = life.turn
    say(life, 'work', fill(L.wait, words))
    note(life, out)
    return
  }
  if (!ready && !stream(life, 'promo').chance(clamp(step.standing.odds + (skipped ? 0 : mark.odds), 0.05, 0.95))) {
    say(life, 'work', fill(L.close, { ...words, missing: missingLine(step.standing) }))
    bump(life, 'happiness', -2)
    note(life, out)
    return
  }
  delete flags.ready_promo
  delete flags.promised
  if (step.seat && !skipped) step.seat.odds = Math.min(1, step.seat.odds + mark.seat)
  // Three for three is either money or a head start
  const head = s.right === 3 && stream(life, 'headstart').chance(0.5)
  const extra = skipped ? (clear >= INTERVIEWS.record.over ? INTERVIEWS.record.pay : 0) : head ? 0 : mark.raise
  const cards = life.pending.length
  const up = moveUp(life, step, extra)
  if (up && head) life.career.job!.yearsAtLevel = 1
  if (up && head) out.push(L.head)
  else if (up && extra) out.push(fill(L.raise, { pct: `${Math.round(extra * 100)}%` }))
  // A partner's offer is a card of its own, so it comes next
  if (!up && life.pending.length > cards) { const card = life.pending.pop()!; life.pending.unshift({ ...card, ...(said ? { said } : {}) }) }
  note(life, out)
}
/** What the room made of it, for the pop-up that follows. */
const note = (life: Life, out: string[]) => { life.career.room = out.join(' ') }
export function sitDown(life: Life, s: Pick<Sitting, 'for' | 'careerId' | 'title' | 'who' | 'opening'>) {
  // Somebody there already told them about you
  const start = s.opening?.via === 'referral' ? { ...s, n: 1, right: 1 } : { ...s, n: 0, right: 0 }
  if (!askNext(life, start)) settle(life, start, true)
}
export function resolveInterview(life: Life, option: string, data: Sitting) {
  const { q, ...s } = data
  if (option === 'skip') return settle(life, s, true)
  const said = markOf(q, option)
  const next = { ...s, n: s.n + 1, right: s.right + (said.ok ? 1 : 0) }
  if (next.n < INTERVIEWS.ask && askNext(life, next, said)) return
  settle(life, next, false, said)
}

/** Take the step you have earned. A top job also needs somebody to say yes. True when you moved up. */
function moveUp(life: Life, step: Step, extra = 0): boolean {
  const { career } = life
  const job = career.job!
  if (step.seat) {
    const won = step.seat.odds >= 1 || stream(life, 'seat').chance(step.seat.odds)
    job.seat = { tries: step.seat.tries + (won ? 0 : 1), won }
    if (!won) {
      const last = step.seat.left <= 1
      tell(life, 2, 'bad', `${step.seat.passed}${last ? ' That was the third time, and nobody here will bring it up again. Another employer would start fresh with you.' : ''}`)
      career.passedOver++
      bump(life, 'happiness', last ? -8 : -5)
      return false
    }
  }
  if (careerById(job.careerId).levels[step.level].special === 'partner') {
    partnerCard(life)
    return false
  }
  promote(life, extra)
  return true
}
/** What the next level pays you: a real step over what you make now, or where your work puts you in its range. */
function stepPay(life: Life, level: number): number {
  const job = life.career.job!
  const range = payBand(life, job.careerId, level, life.city, job.specialty)
  const t = clamp(0.22 + (life.career.perf - 50) / 130, 0.05, 0.55)
  const floor = 1 + (level >= INTERVIEWS.from ? INTERVIEWS.bigFloor : INTERVIEWS.floor)
  return round(Math.max(job.pay * floor, band(range, t)) * (onFastTrack(life) ? 1 + INTERVIEWS.star.raise : 1), 250)
}

export function promote(life: Life, extra = 0) {
  const job = life.career.job!
  const def = careerById(job.careerId)
  if (job.level >= def.levels.length - 1) return
  const before = job.pay
  const old = job.employer
  const level = isCoach(job.careerId) ? coachStep(life)?.level ?? job.level : isAero(job.careerId) ? stepAfter(employerOf(job.employer), job.careerId, job.level)?.level ?? job.level : job.level + 1
  if (level === job.level) return
  const pay = stepPay(life, level)
  // Whoever has that level now moves on first, unless the next step is at another employer
  if (!def.levels[level].pool || def.levels[level].pool === job.pool) meetCrew(life, level)
  job.level = level
  job.yearsAtLevel = 0
  delete job.seat
  job.title = jobTitle(life, job.careerId, job.level, job.specialty)
  const pool = def.levels[job.level].pool
  if (pool && pool !== job.pool) {
    job.pool = pool
    job.employer = employerName(pool, life.city, stream(life, 'hired'))
    job.years = 0
  }
  job.pay = round(pay * (1 + extra), 250)
  life.career.peakPay = Math.max(life.career.peakPay, job.pay)
  life.career.passedOver = 0
  tell(life, 2, 'good', old !== job.employer ? `You got hired as ${withArticle(job.title)} at ${job.employer}!` : `You were promoted to ${inline(job.title)} at ${job.employer}!`)
  big(life, { kind: 'promotion', head: job.title, sub: job.employer, from: Math.round(before), to: Math.round(job.pay) })
  win(life, `Made ${inline(job.title)}`, 25 + job.level * 9)
  chiefCard(life)
  bump(life, 'happiness', 6)
  bump(life, 'reputation', 4)
}

/** Where this year's choices are taking your performance. */
export function perfTarget(life: Life, effortId: Effort = life.career.effort): number {
  const job = life.career.job
  if (!job) return life.career.perf
  const eff = effortOptions(job.careerId).options.find(o => o.id === effortId)!
  const s = life.stats
  const carless = !life.garage.length && !cityById(life.city).transit && !job.careerId.startsWith('military') ? balance(life).transit.noCarPerf : 0
  return clamp(eff.perf + (s.smarts - 55) * 0.1 + (s.discipline - 50) * 0.08 - Math.max(0, s.stress - 80) * 0.25 + carless + placeMood(life).perf + aeroPerf(life) - (job.firm ? otherDuties(life) * SEVERAL.drag * 0.6 : 0), 5, 99)
}
export function askPromotion(life: Life): string | null {
  const step = promotionStanding(life)
  if (!step) return 'There is no next step at this job.'
  if (life.memory.flags.asked_promo === life.turn) return 'You already asked this year.'
  const { standing } = step
  if (standing.status === 'no') return `Not yet. ${missingLine(standing)}.`
  life.memory.flags.asked_promo = life.turn
  const job = life.career.job!
  if (bigStep(job.careerId, step.level, job.employer)) {
    sitDown(life, { for: 'up', careerId: job.careerId, title: step.title, who: job.boss })
    return null
  }
  if (standing.status === 'ready' || stream(life, 'promo').chance(standing.odds)) {
    delete life.memory.flags.ready_promo
    moveUp(life, step)
  } else {
    say(life, 'work', `You asked about ${step.title}. ${life.career.job!.boss} said you were close: ${missingLine(standing)}.`)
    bump(life, 'happiness', -2)
  }
  return null
}
export const payTop = (life: Life) => {
  const job = life.career.job!
  return payBand(life, job.careerId, job.level, life.city, job.specialty)[2]
}
export function askRaise(life: Life): string | null {
  const job = life.career.job
  if (!job) return 'You are not working.'
  const def = careerById(job.careerId)
  if (def.selfEmployed) return 'You set your own prices.'
  if (job.own) return 'It is your firm. The yearly fee pays you.'
  if (def.levels[job.level].special === 'resident' || def.levels[job.level].special === 'apprentice' || def.group === 'military') return 'Pay is set by a schedule here.'
  if (life.memory.flags.asked_raise === life.turn) return 'You already asked this year.'
  const standing = raiseStanding(life, payTop(life))!
  if (standing.status === 'no') return `Not yet. ${missingLine(standing)}.`
  life.memory.flags.asked_raise = life.turn
  const rng = stream(life, 'askraise')
  if (standing.status === 'ready' || rng.chance(standing.odds)) {
    const [lo, hi] = PROMOTION.raise
    job.pay = round(Math.min(payTop(life), job.pay * (1 + lerp(lo, hi, clamp((life.career.perf - PROMOTION.raiseNeed) / 30, 0, 1)))), 50)
    life.career.peakPay = Math.max(life.career.peakPay, job.pay)
    say(life, 'good', fresh(life, rng, PHRASES.raise).replaceAll('{boss}', job.boss))
    bump(life, 'happiness', 3)
  } else {
    say(life, 'work', fresh(life, rng, PHRASES.raiseNo).replaceAll('{boss}', job.boss))
    bump(life, 'happiness', -2)
  }
  return null
}
export const reviewWord = (perf: number) => (perf >= 72 ? 'Outstanding' : perf >= 58 ? 'Exceeds expectations' : perf >= 42 ? 'Meets expectations' : perf >= 28 ? 'Below expectations' : 'On thin ice')
export const cityOptions = () => [...PICKABLE].sort((a, b) => a.name.localeCompare(b.name))
