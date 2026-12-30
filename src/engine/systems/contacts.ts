// The people you work with: who they are, how their own careers go, and what they can do for you.
import { CHAINS, CONTACTS as C, FIRMS, LOVE, PEOPLE, WORLD, careerById } from '../data'
import { chainOf, leadsFrom, mainSeats, rowOf, seatFor, seatsAbove, seatsOf, stepUp, titleAt, usualYears, type Seat } from '../chain'
import { fitFor, freeSeat, named, rungsOf, spot, titleOf } from '../crew'
import { allFirms, firmOf, kindOf, mineOf, valueOf } from '../firms'
import { atLeast, judge, missingLine, must, whole, type Standing } from '../req'
import { hash, Rng, stream } from '../rng'
import type { Contact, Firm, Life, Member, Pronoun } from '../types'
import { fillIn, bump, clamp, fresh, inline, money, round, say, tell, uid, withArticle } from '../util'
import { entryStanding, onFastTrack, promotionStanding } from '../standing'
import { aeroSpot, isAero } from '../careers/aero'
import { isCoach } from '../careers/coach'
import { employerName, jobTitle, makeOpening, openingStanding, payBand } from './career'
import { firstName, them, traitOf } from './people'
import { sync } from './firm'

const L = C.lines
const put = fillIn
/** Lines of work nobody has a desk next to you in. */
const alone = (id: string) => !!careerById(id).selfEmployed
export const crewNow = (life: Life) => life.contacts.filter(c => c.now)
/** Everybody over you, from your own boss to the top. */
export const chainNow = (life: Life): Contact[] => {
  const job = life.career.job
  const list = life.contacts.filter(c => c.now && (c.how === 'boss' || c.how === 'above'))
  if (!job || list.length < 2) return list
  const seats = seatsOf(life, job.careerId, job.employer)
  return list.sort((a, b) => (seatFor(seats, a)?.i ?? 0) - (seatFor(seats, b)?.i ?? 0))
}
export const howWord = (c: Contact) => (C.how as Record<string, string>)[c.now ? c.how : `was${c.how}`]
export const contactDoing = (c: Contact) => put(C.doing, { title: c.title, at: c.at })
/** Your age when they got the job they hold. */
const sinceOf = (c: Contact) => c.since ?? c.met.age
const over = (c: Contact) => c.how === 'boss' || c.how === 'above'

/** About how old somebody is when they get this far. */
function ageFor(careerId: string, level: number, at: string): number {
  const start = { medicine: 27, dentist: 26, veterinarian: 26, pharmacist: 25, big_law: 25, law_firm: 25, public_law: 25, in_house: 27, professor: 29, tech_management: 30, aerospace_mgmt: 31, consulting: 23, private_equity: 26, corporate_development: 26 }[careerId] ?? (careerById(careerId).entries.some(e => e.when.edu?.includes('hs')) ? 20 : 22)
  let n = start
  for (let l = 0; l < level; l++) { const y = usualYears(careerId, l, at); n += Number.isFinite(y) ? y * CHAINS.pace.slow : 4 }
  return n
}
function somebody(life: Life, how: Contact['how'], level: number, rng: Rng, seat?: Seat, name?: string): Contact {
  const job = life.career.job!
  const careerId = seat?.careerId ?? job.careerId
  const pronoun: Pronoun = name ? (PEOPLE.first.she.includes(name.split(' ')[0]) ? 'she' : 'he') : careerById(careerId).anywhere && !seat ? (life.pronoun === 'she' ? 'she' : 'he') : rng.pick(['she', 'he'] as const)
  const used = new Set([...life.people, ...life.contacts].map(firstName).concat(life.first))
  const left = PEOPLE.first[pronoun].filter(n => !used.has(n))
  const usual = Math.round(ageFor(careerId, level, job.employer) + (seat?.over || seat?.named ? 4 : 0))
  const near = how === 'peer' ? life.age + rng.int(-5, 7) : how === 'under' ? life.age + rng.int(-12, -1) : usual + rng.int(0, 8)
  // Bosses are mostly older than you, and now and then they are not
  const age = clamp(Math.round(seat && near < life.age && rng.chance(0.75) ? life.age + rng.int(1, 9) : near), 19 + level, 63)
  const years = usualYears(careerId, level, job.employer)
  const title = seat ? seat.title : level === job.level ? job.title : titleAt(life, careerId, level, job.employer, job.title)
  const mid = seat?.pay ?? payBand(life, careerId, level, life.city, job.specialty, job.employer)[1]
  return {
    id: uid(life, 'con'), name: name ?? `${rng.pick(left.length ? left : PEOPLE.first[pronoun])} ${rng.pick(PEOPLE.last)}`, pronoun, age, rel: rng.int(C.rel[0], C.rel[1]), trait: rng.pick(LOVE.traits).id,
    skill: clamp(Math.round(rng.normal(seat ? 66 : 60, 13)), 25, 96), happy: rng.int(42, 82), careerId, level, title, at: job.employer,
    pay: round(how === 'peer' ? job.pay * rng.range(0.92, 1.1) : seat ? Math.max(mid * rng.range(0.9, 1.1), job.pay * 1.04) : Math.min(job.pay * 0.92, mid * rng.range(0.9, 1.1)), 500),
    how, met: { at: job.employer, age: life.age }, now: true, since: life.age - (how === 'peer' ? Math.max(0, job.yearsAtLevel + rng.int(-1, 1)) : rng.int(0, Math.min(6, Number.isFinite(years) ? Math.round(years * 0.8) : 6))),
    ...(seat?.named ? { seat: seat.title } : {}),
  }
}
/** Writes down where they were before anything about it changes. */
const log = (life: Life, c: Contact) => { c.was = [...(c.was ?? []), { title: c.title, at: c.at, to: life.age, pay: c.pay }].slice(-6) }
/** A new title always comes with new pay. */
function give(life: Life, c: Contact, to: { careerId: string; level: number; title: string; pay: number; named?: boolean }, rng: Rng) {
  log(life, c)
  Object.assign(c, { careerId: to.careerId, level: to.level, title: to.title, since: life.age, pay: round(Math.max(c.pay * 1.08, to.pay * rng.range(0.9, 1.06)), 500), happy: clamp(c.happy + 12, 0, 98) })
  if (to.named) c.seat = to.title
  else delete c.seat
}
/** What the next step up would be, on their own ladder. */
function nextFor(life: Life, c: Contact): { careerId: string; level: number; title: string; pay: number } | null {
  if (c.seat || careerById(c.careerId).anywhere) return null
  const level = stepUp(life, c.careerId, c.level, c.at)
  if (level === null) return null
  const def = careerById(c.careerId)
  const pays = def.levels[level].pay[1] / (def.levels[c.level].pay[1] || 1)
  return { careerId: c.careerId, level, title: titleAt(life, c.careerId, level, c.at, c.title), pay: c.pay * clamp(pays, 1.08, 1.9) }
}
/** Off to another employer, sometimes for a bigger job. */
function leave(life: Life, c: Contact, rng: Rng): string {
  const was = c.at
  const to = elsewhere(life, c, rng)
  const next = rng.chance(0.4) ? nextFor(life, c) : null
  const up = next && careerById(c.careerId).levels[next.level]?.summit && !rng.chance(CHAINS.pace.seat) ? null : next
  if (up) give(life, c, up, rng)
  else { log(life, c); c.pay = round(c.pay * rng.range(1.02, 1.12), 500); c.since = life.age }
  c.at = to !== was ? to : `another office of ${was}`
  c.happy = clamp(c.happy + 15, 0, 98)
  delete c.now
  delete c.passed
  return c.at
}
/** An event says where somebody from work went. Their page keeps the job they had before. */
export function sendOff(life: Life, c: Contact, to: { title?: string; at?: string; pay?: number; stays?: true }, rng: Rng) {
  if (c.now && !to.stays && !to.at) leave(life, c, rng)
  else log(life, c)
  c.since = life.age
  if (to.at) c.at = to.at
  if (to.title) { c.title = to.title; delete c.seat }
  if (to.pay) c.pay = round(c.pay * to.pay, 100)
  if (!to.stays) { delete c.now; delete c.passed }
}
export const gone = (life: Life, c: Contact) => { life.contacts = life.contacts.filter(x => x !== c) }
/** Moves somebody out of the way of whoever is coming up: into an empty seat further up, into retirement, or out the door. */
function moveOn(life: Life, c: Contact, seats: Seat[], row: number, rng: Rng, up = 0.6): [string, Record<string, string>] {
  const at = seatFor(seats, c)
  const ladder = seats.filter(s => !s.rare && s.of >= row && s.from <= row && s.i > (at?.i ?? -1))
  const held = new Set(chainNow(life).filter(x => x !== c).map(x => seatFor(seats, x)?.i))
  const open = ladder.slice(0, 2).find(s => !held.has(s.i))
  if (open && c.age < 61 && rng.chance(up)) { give(life, c, open, rng); return ['bossUp', { name: c.name, title: inline(c.title) }] }
  if (c.age >= CHAINS.retire[0]) { gone(life, c); return ['bossOut', { name: c.name }] }
  const from = c.at
  return ['bossFor', { name: c.name, at: from, new: leave(life, c, rng) }]
}
/** The person you answer to is always the closest one above you. When that changes, the log says why. */
function answer(life: Life, seats: Seat[], why?: [string, Record<string, string>]) {
  const job = life.career.job!
  const list = chainNow(life).sort((a, b) => (seatFor(seats, a)?.i ?? 0) - (seatFor(seats, b)?.i ?? 0))
  list.forEach((c, i) => { c.how = i ? 'above' : 'boss' })
  const boss = list[0]
  if (!boss || boss.name === job.boss) return
  job.boss = boss.name
  if (why) say(life, 'work', put(fresh(life, stream(life, 'newboss', life.count), (L as Record<string, string[]>)[why[0]]), { them: them(boss)[1], ...why[1], boss: boss.name, title: why[1].title ?? inline(boss.title) }))
}
/**
 * Makes sure the job you have comes with people, and that everybody over you really is over you.
 * Pass the level you are about to reach and they clear the way first. Safe to run as often as you like.
 * lower is for a step down, when the boss you had is now far above you and somebody closer runs your days.
 */
export function meetCrew(life: Life, level = life.career.job?.level ?? 0, lower = false) {
  const job = life.career.job
  for (const c of life.contacts) if (c.now && (!job || c.at !== job.employer)) { delete c.now; delete c.passed }
  if (!job || alone(job.careerId)) return
  const rng = stream(life, 'crew', life.count)
  const want = rng.int(C.team.peers[0], C.team.peers[1])
  // Nobody is above you in a firm of your own
  if (job.own) {
    for (const c of crewNow(life)) c.how = 'under'
    for (let n = crewNow(life).length; n < 2; n++) life.contacts.push(somebody(life, 'under', Math.max(0, job.level - 1), rng))
    return
  }
  const seats = seatsOf(life, job.careerId, job.employer)
  const row = rowOf(job.careerId, level, job.employer)
  const above = seats.filter(s => s.from <= row && s.of >= row)
  const main = mainSeats(above)
  // Somebody you are about to catch up with moves on first
  let why: [string, Record<string, string>] | undefined
  const taken = new Set<number>()
  for (const c of chainNow(life).reverse()) {
    const s = seatFor(above, c)
    if (s && !taken.has(s.i)) { taken.add(s.i); continue }
    const news = moveOn(life, c, seats, row, rng)
    const next = c.now ? seatFor(above, c) : undefined
    if (next) taken.add(next.i)
    if (c.name === job.boss) why = news
  }
  const fill = (s: Seat, name?: string) => {
    // Somebody who already holds that seat here comes first
    const old = life.contacts.find(c => !c.now && c.at === job.employer && seatFor([s], c) && c.age < C.retire)
    if (old) Object.assign(old, { now: true, how: 'above' })
    else life.contacts.push(somebody(life, 'above', s.level, rng, s, name))
    taken.add(s.i)
  }
  if (!taken.size && main.length) {
    const rare = above.find(s => s.rare)
    fill(rare && rng.chance(CHAINS.rare) ? rare : main[0], life.contacts.some(c => c.name === job.boss) ? undefined : job.boss || undefined)
  }
  if (lower && main.length && Math.min(...taken) > main[0].i) {
    const last = chainNow(life).sort((a, b) => (seatFor(seats, a)?.i ?? 0) - (seatFor(seats, b)?.i ?? 0))[0]
    if (taken.size >= CHAINS.most && last) { taken.delete(seatFor(seats, last)?.i ?? -1); delete last.now }
    fill(main[0])
    why = ['bossNew', {}]
  }
  // Then everybody over them, the top first
  const low = Math.min(...taken)
  for (const s of [main.at(-1), ...main].filter(s => !!s)) if (taken.size < CHAINS.most && s.i > low && !taken.has(s.i)) fill(s)
  if (taken.size < Math.min(CHAINS.least, main.length)) for (const s of main) if (!taken.has(s.i) && taken.size < CHAINS.least) fill(s)
  answer(life, seats, why)
  // The rest of the room, by where they stand next to you
  const leads = level >= leadsFrom(job.careerId)
  for (const c of crewNow(life)) if (!over(c)) c.how = c.passed ? 'under' : c.careerId !== job.careerId ? (leads ? 'under' : 'peer') : c.level > level ? 'ahead' : c.level === level ? 'peer' : leads ? 'under' : 'peer'
  const beside = () => crewNow(life).filter(c => c.how === 'peer' || c.how === 'ahead').length
  for (const c of life.contacts) if (!c.now && beside() < want && c.at === job.employer && c.careerId === job.careerId && c.level === level && !c.seat) Object.assign(c, { now: true, how: 'peer' })
  while (beside() < C.team.peers[0]) life.contacts.push(somebody(life, 'peer', level, rng))
  if (leads && level > 0) for (let n = crewNow(life).filter(c => c.how === 'under').length; n < C.team.under; n++) life.contacts.push(somebody(life, 'under', level - 1, rng))
}
/** Old saves: seats that used to have only a title are steps on the ladder now, and whoever holds one stands on it. */
export function seatsToSteps(life: Life) {
  for (const c of life.contacts) {
    if (!c.seat) continue
    const held = c.seat.toLowerCase()
    if (chainOf(c.careerId)?.rungs.some(r => typeof r.t === 'string' && r.t.toLowerCase() === held)) continue
    const own = careerById(c.careerId).levels.findIndex(l => l.title.toLowerCase() === held)
    const tech = own < 0 && c.careerId === 'hardware_engineer' ? CHAINS.careers.hardware_engineer.rungs.find(r => r.c && r.l === c.level - 3) : undefined
    if (own >= 0) c.level = own
    else if (tech) { c.careerId = tech.c!; c.level = held === 'chief technology officer' ? 3 : tech.l }
    delete c.seat
    c.title = titleAt(life, c.careerId, c.level, c.at, c.title)
  }
}
/** Old saves: a boss who fell behind you gets the seat they should have, with the same name and the same history between you. */
export function catchUp(life: Life, c: Contact) {
  const job = life.career.job!
  if (job.own || alone(job.careerId)) return
  const above = seatsAbove(life, job.careerId, job.level, job.employer)
  if (seatFor(above, c)) return
  const seat = mainSeats(above)[0]
  if (!seat) return
  give(life, c, seat, stream(life, 'catchup'))
  // It was wrong before, so it is not a promotion that happened today
  c.was = c.was!.slice(0, -1)
  if (!c.was.length) delete c.was
  c.since = Math.max(c.met.age, life.age - 2)
}
/** A real employer that hires for this job. */
function hirer(life: Life, careerId: string, level: number, rng: Rng): string {
  const def = careerById(careerId)
  if (isAero(careerId)) return aeroSpot(life, def, level, rng).employer
  if (isCoach(careerId)) return makeOpening(life, def, level, rng).employer
  return employerName(def.levels[level]?.pool ?? rng.weighted(def.pools, p => p.weight).pool, life.city, rng)
}
function elsewhere(life: Life, c: Contact, rng: Rng): string {
  const def = careerById(c.careerId)
  if (def.selfEmployed || def.contract || def.anywhere || c.careerId === 'astronaut') return c.at
  for (let i = 0; i < 6; i++) {
    const at = hirer(life, c.careerId, c.level, rng)
    if (at !== c.at) return at
  }
  return c.at
}
/** Long enough at one level, for somebody this good and this hungry. */
function due(c: Contact, life: Life): boolean {
  const usual = usualYears(c.careerId, c.level, c.at)
  const p = CHAINS.pace
  return life.age - sinceOf(c) >= usual * clamp(p.slow - (c.skill - 60) * p.skill - (traitOf(c).drive - 0.55) * p.drive, 0.8, 2.4)
}
/** One year of everybody's own career. */
export function contactsYear(life: Life) {
  const rng = stream(life, 'contacts')
  const pace = CHAINS.pace.chance[life.world.phase]
  let told = false
  const line = (list: string[], w: Record<string, string>) => { if (!told) say(life, 'people', put(fresh(life, rng, list), w)); told = true }
  for (const c of [...life.contacts]) {
    c.age++
    const t = traitOf(c)
    const def = careerById(c.careerId)
    c.skill = clamp(Math.round(c.skill + rng.range(-1, 2.4) + t.drive - Math.max(0, c.skill - 78) * 0.15), 20, 98)
    c.happy = clamp(Math.round(c.happy + rng.range(-9, 8)), 5, 98)
    c.pay = round(c.pay * 1.012, 100)
    c.rel = clamp(Math.round((c.rel + (c.now ? C.near + t.calm + (life.career.perf - 50) / 30 - Math.max(0, c.rel - 60) * 0.06 : -C.fade + t.calm)) * 10) / 10, 0, 100)
    if (c.now && over(c)) continue
    if (c.age >= C.retire || (def.anywhere && c.age >= 38)) {
      if (c.rel >= C.news) line(L.retired, { name: c.name, at: c.at })
      gone(life, c)
      continue
    }
    // Up a step when they have put in the years. The last one on a ladder is for a few
    const up = due(c, life) ? nextFor(life, c) : null
    // One person at a time holds a seat past the usual end of the ladder. Where you work, that is the one above you
    const summit = !!up && !!careerById(c.careerId).levels[up.level]?.summit
    if (up && !(summit && c.now) && rng.chance(pace * (summit ? CHAINS.pace.seat : 1) * (stepUp(life, c.careerId, up.level, c.at) === null ? CHAINS.pace.seat : 1))) {
      give(life, c, up, rng)
      if (c.rel >= C.news) line(L.up, { name: c.name, title: inline(c.title) })
      continue
    }
    if (life.world.phase === 'recession' && !c.now && !def.selfEmployed && c.rel >= C.news && rng.chance(WORLD.slow.odds)) { c.happy = WORLD.slow.happy; line(WORLD.slow.lines, { name: c.name, at: c.at }) }
    if (!def.selfEmployed && !def.contract && !def.anywhere && rng.chance(C.move * (c.happy < 35 ? 2.2 : 1))) {
      const was = c.at
      const at = leave(life, c, rng)
      if (c.rel >= C.news) line(L.left, { name: c.name, at: was, new: at })
    }
  }
  chainYear(life, rng, pace)
  const past = life.contacts.filter(c => !c.now && c.rel >= C.gone).sort((a, b) => b.rel - a.rel).slice(0, C.keep)
  life.contacts = life.contacts.filter(c => c.now || past.includes(c))
  meetCrew(life)
}
/** A year for the people above you. They climb at the usual pace, a little ahead of you, and somebody takes over when one of them goes. */
function chainYear(life: Life, rng: Rng, pace: number) {
  const job = life.career.job
  if (!job || job.own || alone(job.careerId)) return
  const seats = seatsOf(life, job.careerId, job.employer)
  const row = rowOf(job.careerId, job.level, job.employer)
  const ladder = seats.filter(s => !s.rare && s.from <= row && s.of >= row)
  const step = promotionStanding(life)
  const close = step?.standing.status === 'ready' || 'ready_promo' in life.memory.flags
  let why: [string, Record<string, string>] | undefined
  const said = (c: Contact, news: [string, Record<string, string>]) => { if (c.name === job.boss) why = news }
  for (const c of chainNow(life).reverse()) {
    const s = seatFor(seats, c)
    if (!s) continue
    const [from, odds] = CHAINS.retire
    if (c.age >= C.retire || (c.age >= from && rng.chance(odds))) {
      if (c.rel >= C.news && c.name !== job.boss) say(life, 'people', put(fresh(life, rng, L.retired), { name: c.name, at: c.at }))
      said(c, ['bossOut', { name: c.name }])
      gone(life, c)
      continue
    }
    // You are about to reach their level, so they are about to leave it
    const chased = close && !s.named && s.careerId === job.careerId && s.level === step?.level
    if ((due(c, life) || chased) && rng.chance(chased ? 0.8 : pace)) {
      const next = ladder.find(x => x.i > s.i && (!x.over || !ladder.some(y => y.i > s.i && !y.over)))
      if (!next || (next.over && !rng.chance(CHAINS.pace.seat))) continue
      const there = chainNow(life).find(x => x !== c && seatFor(seats, x)?.i === next.i)
      if (there && !chased && (there.since === life.age || !rng.chance(CHAINS.crowd))) {
        if (rng.chance(CHAINS.stuck)) said(c, ['bossFor', { name: c.name, at: job.employer, new: leave(life, c, rng) }])
        continue
      }
      if (there) said(there, moveOn(life, there, seats, row, rng))
      give(life, c, next, rng)
      said(c, ['bossUp', { name: c.name, title: inline(c.title) }])
      if (c.name !== job.boss && c.rel >= C.news) say(life, 'people', put(fresh(life, rng, L.up), { name: c.name, title: inline(c.title) }))
    } else if (!careerById(c.careerId).contract && rng.chance(C.move * (c.happy < 35 ? 2.2 : 1) * 0.8)) {
      const news: [string, Record<string, string>] = ['bossFor', { name: c.name, at: job.employer, new: leave(life, c, rng) }]
      if (c.name === job.boss) why = news
      else if (c.rel >= C.news) say(life, 'people', put(fresh(life, rng, L.left), news[1]))
    }
  }
  // The seat right above you does not stay empty for long. Sometimes one of the people next to you gets it
  const base = mainSeats(seats.filter(s => s.from <= row && s.of >= row))[0]
  const low = chainNow(life).map(c => seatFor(seats, c)?.i ?? 99).sort((a, b) => a - b)[0]
  if (base && (low === undefined || low > base.i) && rng.chance(why ? CHAINS.refill : CHAINS.arrive)) {
    const best = close ? undefined : crewNow(life).filter(c => !over(c) && !c.passed && c.careerId === base.careerId && !base.named && c.level === base.level - 1 && c.level >= job.level && c.skill >= 62).sort((a, b) => b.skill - a.skill)[0]
    if (best && rng.chance(0.5)) { give(life, best, base, rng); best.how = 'above' }
    else {
      const ahead = base.named ? undefined : crewNow(life).find(c => c.how === 'ahead' && seatFor([base], c))
      if (ahead) ahead.how = 'above'
      else life.contacts.push(somebody(life, 'above', base.level, rng, base))
    }
    why ??= ['bossNew', {}]
  }
  answer(life, seats, why)
}

// ---- The promotion over your boss ----
/** Only for somebody climbing unusually fast, once in a life: the job your boss has, and your boss in the way. */
export function leapOver(life: Life, step: { level: number }): Contact | null {
  const job = life.career.job!
  const boss = chainNow(life)[0]
  const X = CHAINS.leap
  if ('leap' in life.memory.flags || !boss || boss.seat || boss.careerId !== job.careerId || boss.level !== step.level || life.career.effort !== 'high') return null
  const fast = onFastTrack(life)
  if (!fast && (life.career.perf < X.perf || job.yearsAtLevel > careerById(job.careerId).levels[job.level].minYears + 1)) return null
  return stream(life, 'leap').chance(fast ? X.fast : X.rest) ? boss : null
}
const leapWords = (life: Life, c: Contact) => ({ boss: c.name, first: firstName(c), First: firstName(c), employer: life.career.job?.employer.replace(/^[a-z]/, x => x.toUpperCase()) ?? c.at })
export function leapCard(life: Life, boss: Contact, title: string, pay: number) {
  const X = CHAINS.leap
  life.memory.flags.leap = life.turn
  const top = chainNow(life).at(-1)!
  const w = { ...leapWords(life, boss), title: withArticle(title), pay: money(pay), top: top === boss ? 'Somebody from the head office' : `${top.name}, ${withArticle(top.title)},` }
  life.pending.push({ id: uid(life, 'p'), kind: 'leap', title: put(X.title, w), text: put(X.text, w), options: (['take', 'aside', 'no'] as const).map(id => ({ id, label: put(X.options[id][0], w), detail: put(X.options[id][1], w) })), data: { who: boss.id } })
}
/** True when you take the job. The boss either works for you now or is gone. */
export function resolveLeap(life: Life, option: string, who: string): boolean {
  const X = CHAINS.leap
  const c = life.contacts.find(x => x.id === who && x.now)
  if (!c) return option !== 'no'
  const w = leapWords(life, c)
  const rng = stream(life, 'leapt')
  if (option === 'no') {
    c.rel = clamp(c.rel + 12, 0, 100)
    say(life, 'choice', put(X.lines.no, w))
    return false
  }
  if (option === 'aside') {
    c.rel = clamp(c.rel + 3, 0, 100)
    say(life, 'choice', put(X.lines.aside, w))
    return true
  }
  // Someone calm shakes your hand. Someone proud does not
  const t = traitOf(c)
  const sore = clamp(0.5 + t.drive * 0.5 - t.calm * 0.6, 0, 1)
  c.rel = clamp(c.rel - Math.round(X.hit[0] * (sore > 0.35 ? 1 : 0) + (X.hit[1] - X.hit[0]) * sore), 0, 100)
  c.happy = clamp(c.happy - Math.round(40 * sore), 5, 98)
  if (rng.chance(X.leave * sore * 1.6)) say(life, 'choice', put(X.lines.left, { ...w, new: leave(life, c, rng) }))
  else {
    c.how = 'under'
    c.passed = true
    say(life, 'choice', put(X.lines.take, w))
  }
  return true
}

// ---- What they can do for you ----
const jobFor = (life: Life, c: Contact) => {
  const def = careerById(c.careerId)
  if (def.selfEmployed || c.now) return null
  const levels = [...new Set(def.entries.map(e => e.level))].filter(l => entryStanding(life, def, l).status === 'ready').sort((a, b) => b - a)
  return levels.length ? { def, level: levels[0] } : null
}
export function referStanding(life: Life, c: Contact): Standing {
  const at = life.turn - (c.asked ?? -99)
  return judge([atLeast('Closeness', C.ask.rel, c.rel, 0, whole, 'Lunch now and then keeps people close.'), must('Works somewhere else', !c.now, c.now ? 'You work together' : 'Yes'), must('Not asked lately', at >= C.ask.every, at >= C.ask.every ? 'Yes' : 'You asked not long ago', `Once every ${C.ask.every} years is fair.`), must('Work you qualify for', !!jobFor(life, c), jobFor(life, c) ? 'Yes' : 'Not in their line of work')])
}
export function leadsStanding(life: Life, c: Contact): Standing {
  const at = life.turn - (c.leads ?? -99)
  return judge([atLeast('Closeness', C.leads.rel, c.rel, 0, whole, 'Lunch now and then keeps people close.'), must('A business of your own', !!firmOf(life), firmOf(life) ? 'Yes' : 'No'), must('Not asked lately', at >= C.leads.every, at >= C.leads.every ? 'Yes' : 'You asked not long ago')])
}
export function contactAct(life: Life, act: 'lunch' | 'refer' | 'leads', who: string): string | null {
  const c = life.contacts.find(x => x.id === who)
  if (!c) return 'You lost touch.'
  const rng = stream(life, `contact-${act}-${c.id}`)
  if (act === 'lunch') {
    if (c.lunch === life.turn) return `You already caught up with ${firstName(c)} this year.`
    c.lunch = life.turn
    c.rel = clamp(c.rel + C.catch.rel, 0, 100)
    bump(life, 'happiness', C.catch.happy)
    say(life, 'people', put(fresh(life, rng, L.catch), { name: firstName(c), doing: contactDoing(c) }))
    return null
  }
  if (act === 'leads') {
    const s = leadsStanding(life, c)
    if (s.status !== 'ready') return `${missingLine(s)}.`
    const f = firmOf(life)!
    c.leads = life.turn
    c.rel = clamp(c.rel - 3, 0, 100)
    f.rep = clamp(f.rep + C.leads.rep / Math.max(1, Math.log10(f.places) + 0.6), 5, 98)
    sync(life)
    say(life, 'work', put(L.leads[0], { name: firstName(c), n: ['two', 'three', 'four', 'five'][rng.int(0, 3)], firm: f.name }))
    return null
  }
  const s = referStanding(life, c)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const j = jobFor(life, c)!
  c.asked = life.turn
  c.rel = clamp(c.rel - C.ask.cost, 0, 100)
  const o = makeOpening(life, j.def, j.level, rng, life.career.job?.specialty ?? life.edu.specialty)
  const top = payBand(life, o.careerId, o.level, o.city, o.specialty ?? null, c.at)[2]
  Object.assign(o, { employer: c.at, title: jobTitle(life, o.careerId, o.level, o.specialty, 0, c.at), pay: round(Math.min(o.pay * rng.range(C.ask.pay[0], C.ask.pay[1]), Math.max(o.pay, top)), 250), via: 'referral', who: c.name })
  if (openingStanding(life, o).status !== 'ready') { say(life, 'people', put(L.askNo[0], { name: c.name, at: c.at })); return null }
  life.career.openings.push(o)
  say(life, 'work', put(L.ask[0], { name: c.name, at: c.at, title: inline(o.title) }))
  return null
}

// ---- Bringing them in ----
/** Why they would or would not come: how close you are, the money, how the business is doing, and what you were like to work for. */
export function recruitStanding(life: Life, c: Contact, f: Firm, as: 'staff' | 'partner' = 'staff'): Standing {
  const fit = fitFor(f, c)
  const offer = round(Math.max(fit.base, c.pay * C.recruit.raise), 500)
  const needs = [
    atLeast('Closeness', C.recruit.rel - (c.happy < C.recruit.happy ? 8 : 0), c.rel, 0, whole, 'Lunch now and then keeps people close.'),
    atLeast('What people say about the business', C.recruit.rep, f.rep, 0, whole, 'Nobody leaves a good job for a place in trouble.'),
    must('Would they listen', c.happy < 88, c.happy >= 88 ? 'Too happy where they are' : c.happy < 45 ? 'Ready to go' : 'Yes, for the right job'),
  ]
  if (c.how === 'under') needs.push(atLeast('How they remember you as a boss', C.recruit.boss, (c.rel + life.stats.reputation) / 2, 0, whole))
  if (as === 'partner') {
    const cost = partnerPrice(life, f)
    needs.push(must('A type that takes owners', !(f.form === 'gp'), f.form === 'gp' ? 'Not a general partnership' : 'Yes'), atLeast('What they have saved', cost, savedBy(c), 0, money), must('Room for another owner', mineOf(f) > 0.5, mineOf(f) > 0.5 ? 'Yes' : 'You own half or less'))
  } else needs.push(must('Pay', (f.crewFx?.extra ?? 0) + offer < valueOf(f, life.career.perf), `${money(offer)} a year`))
  return judge(needs)
}
export const partnerShare = 0.1
export const partnerPrice = (life: Life, f: Firm) => round(valueOf(f, life.career.perf) * partnerShare, 500)
/** About what somebody who earns that has put away. */
export const savedBy = (c: Contact) => round(c.pay * clamp((c.age - 24) * 0.09, 0.1, 3) * (0.5 + traitOf(c).drive), 500)
export function recruit(life: Life, who: string, as: 'staff' | 'partner'): string | null {
  const c = life.contacts.find(x => x.id === who)
  const f = firmOf(life)
  if (!c || !f) return 'That takes a business and somebody to bring in.'
  const s = recruitStanding(life, c, f, as)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const fit = fitFor(f, c)
  const seat = fit.rung === null ? `d.${life.count + 1}.0` : freeSeat(f, fit.rung, new Set(named(life, f).map(m => m.seat)))
  const offer = Math.max(fit.base, c.pay * C.recruit.raise)
  const m: Member = {
    id: c.id, name: c.name, pronoun: c.pronoun, age: c.age, seat, years: 0, perf: c.skill, pot: clamp(c.skill + 8, 20, 99), happy: clamp(c.happy + 20, 40, 96), trait: c.trait, over: Math.round((offer / fit.base) * 1000) / 1000, from: 'coworker',
    ...(fit.rung === null ? { title: fit.title, base: fit.base } : {}), worked: c.met.at,
    steps: [...(c.was ?? []).map(w => ({ title: w.title, at: w.at, age: w.to })), { title: c.title, at: c.at, age: life.age }],
  }
  if (as === 'partner') {
    const cost = partnerPrice(life, f)
    m.share = partnerShare
    f.owners = [...(f.owners ?? []), { id: c.id, name: c.name, share: Math.round(mineOf(f) * partnerShare * 1000) / 1000, kind: 'member', put: cost, since: life.age }]
    f.mine = Math.round(mineOf(f) * (1 - partnerShare) * 1000) / 1000
    if (life.holding) life.holding.cash += cost
    else life.money.cash += cost
  }
  f.crew = [...(f.crew ?? []), m]
  life.contacts = life.contacts.filter(x => x !== c)
  sync(life)
  tell(life, 2, 'good', put(L.join[0], { name: c.name, at: c.at, firm: f.name, title: withArticle(titleOf(f, m)) }))
  if (as === 'partner') say(life, 'money', put(L.partner[0], { name: firstName(c), put: money(partnerPrice(life, f)), share: `${Math.round(partnerShare * 100)}%`, firm: f.name }))
  return null
}
/** Somebody who left you, or whom you let go, goes back to being a person you used to work with. */
export function backToContact(life: Life, f: Firm, m: Member, at?: string) {
  if (m.kin) return
  const rng = new Rng(hash(`${life.seed}|back|${m.id}|${life.turn}`))
  const at_ = spot(m)
  const [careerId, level] = (at_.place >= 0 ? rungsOf(f)[at_.rung].c : undefined) ?? ['office', Math.min(3, Math.floor(m.perf / 26))]
  const def = careerById(careerId)
  life.contacts.push({
    id: m.id.startsWith('g:') ? uid(life, 'con') : m.id, name: m.name, pronoun: m.pronoun, age: m.age, rel: clamp(Math.round(m.happy * 0.8), 20, 80), trait: m.trait, skill: m.perf, happy: 60, careerId, level,
    title: titleOf(f, m), at: at ?? hirer(life, careerId, level, rng), pay: round(def.levels[level].pay[1] || 60000, 500), how: 'under', met: { at: f.name, age: life.age - m.years },
  })
}
/** The businesses you sold keep going under somebody else. */
export function soldYear(life: Life) {
  const rng = stream(life, 'soldon')
  let told = false
  for (const s of life.sold ?? []) {
    if (s.share || life.turn - s.turn > WORLD.sold.years || life.turn === s.turn || !FIRMS.kinds[s.careerId]) continue
    const kind = kindOf(s.careerId)
    const how = life.world.phase === 'recession' && s.places > 1 && rng.chance(0.5) ? 'down' : rng.chance(WORLD.sold.grow) ? 'up' : 'same'
    if (!rng.chance(WORLD.sold.odds)) continue
    const n = Math.max(1, Math.round(s.places * 0.06))
    if (how !== 'same') s.places += how === 'up' ? n : -n
    if (!told) say(life, 'work', put(fresh(life, rng, WORLD.sold[how]), { name: s.name, place: kind.place, places: `${s.places} ${s.places === 1 ? kind.place : kind.places}` }))
    told = true
  }
}
/** Now and then one of them calls you first. No card, just a line with a name you can tap. */
export function reachOut(life: Life) {
  if (!allFirms(life).length || !stream(life, 'reach').chance(C.recruit.reach * 3)) return
  const f = firmOf(life)
  if (!f) return
  // Somebody who worked for you before, whether they left or were let go
  const old = life.contacts.find(x => !x.now && x.how === 'under' && x.met.at === f.name && x.rel >= 30 && x.happy < 70)
  if (old && stream(life, 'back').chance(WORLD.back.odds * 2)) {
    const [they] = them(old)
    old.happy = Math.min(old.happy, 50)
    old.rel = clamp(old.rel + 15, 0, 100)
    return tell(life, 3, 'people', put(WORLD.back.lines[old.age % 2], { name: old.name, They: they.replace(/^./, x => x.toUpperCase()), are: they === 'they' ? 'are' : 'is', at: old.at, firm: f.name }))
  }
  const c = life.contacts.filter(x => !x.now && x.rel >= C.recruit.close && x.happy < 50).sort((a, b) => b.rel - a.rel)[0]
  if (!c || recruitStanding(life, c, f).status !== 'ready') return
  const [they] = them(c)
  tell(life, 3, 'people', put(L.reach[0], { name: c.name, They: they.replace(/^./, x => x.toUpperCase()), are: they === 'they' ? 'are' : 'is', at: c.at, firm: f.name }))
}
