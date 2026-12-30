// The people you work with: who they are, how their own careers go, and what they can do for you.
import { CONTACTS as C, FIRMS, LOVE, PEOPLE, WORLD, careerById } from '../data'
import { fitFor, freeSeat, named, rungsOf, spot, titleOf } from '../crew'
import { allFirms, firmOf, kindOf, mineOf, valueOf } from '../firms'
import { atLeast, judge, missingLine, must, whole, type Standing } from '../req'
import { hash, Rng, stream } from '../rng'
import type { Contact, Firm, Life, Member, Pronoun } from '../types'
import { fillIn, bump, clamp, fresh, inline, money, round, say, tell, uid, withArticle } from '../util'
import { entryStanding } from '../standing'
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
export const howWord = (c: Contact) => (C.how as Record<string, string>)[c.now ? c.how : `was${c.how}`]
export const contactDoing = (c: Contact) => put(C.doing, { title: c.title, at: c.at })

function somebody(life: Life, how: Contact['how'], rng: Rng, name?: string): Contact {
  const job = life.career.job!
  const def = careerById(job.careerId)
  const top = def.levels.length - 1
  const level = how === 'boss' ? Math.min(top, job.level + 1) : how === 'peer' ? job.level : Math.max(0, job.level - 1)
  const pronoun: Pronoun = name ? (PEOPLE.first.she.includes(name.split(' ')[0]) ? 'she' : 'he') : rng.pick(['she', 'he'] as const)
  const used = new Set([...life.people, ...life.contacts].map(firstName).concat(life.first))
  const left = PEOPLE.first[pronoun].filter(n => !used.has(n))
  const age = clamp(Math.round(life.age + (how === 'boss' ? rng.int(4, 16) : how === 'peer' ? rng.int(-5, 7) : rng.int(-12, -1))), 19 + level * 2, 64)
  const ahead = how === 'boss' ? 1.35 : how === 'peer' ? rng.range(0.92, 1.1) : 0.78
  return {
    id: uid(life, 'con'), name: name ?? `${rng.pick(left.length ? left : PEOPLE.first[pronoun])} ${rng.pick(PEOPLE.last)}`, pronoun, age, rel: rng.int(C.rel[0], C.rel[1]), trait: rng.pick(LOVE.traits).id,
    skill: clamp(Math.round(rng.normal(60, 14)), 25, 96), happy: rng.int(42, 82), careerId: job.careerId, level,
    title: how === 'boss' && job.level >= top ? C.exec : how === 'peer' && job.level === level ? job.title : jobTitle(life, job.careerId, level, job.specialty, 0, job.employer),
    at: job.employer, pay: round(job.pay * ahead, 500), how, met: { at: job.employer, age: life.age }, now: true,
  }
}
/** Makes sure the job you have comes with people. The boss you see in the news is one of them. */
export function meetCrew(life: Life) {
  const job = life.career.job
  for (const c of life.contacts) if (c.now && (!job || c.at !== job.employer)) delete c.now
  if (!job || alone(job.careerId)) return
  const rng = stream(life, 'crew', life.count)
  const now = crewNow(life)
  const boss = now.find(c => c.how === 'boss')
  // Nobody is above you in a firm of your own
  if (job.own) for (const c of now) c.how = 'under'
  else if (!boss) {
    const old = life.contacts.find(c => c.name === job.boss && c.at === job.employer)
    if (old) Object.assign(old, { now: true, how: 'boss' })
    else life.contacts.push(somebody(life, 'boss', rng, job.boss))
  }
  const want = rng.int(C.team.peers[0], C.team.peers[1])
  if (!job.own) for (let n = now.filter(c => c.how === 'peer').length; n < want; n++) life.contacts.push(somebody(life, 'peer', rng))
  if (job.level >= C.team.from) for (let n = now.filter(c => c.how === 'under').length; n < (job.own ? 2 : C.team.under); n++) life.contacts.push(somebody(life, 'under', rng))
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
  if (def.selfEmployed) return c.at
  for (let i = 0; i < 6; i++) {
    const at = hirer(life, c.careerId, c.level, rng)
    if (at !== c.at) return at
  }
  return c.at
}
/** One year of everybody's own career. */
export function contactsYear(life: Life) {
  const job = life.career.job
  const rng = stream(life, 'contacts')
  let told = false
  const line = (list: string[], w: Record<string, string>) => { if (!told) say(life, 'people', put(fresh(life, rng, list), w)); told = true }
  for (const c of [...life.contacts]) {
    c.age++
    const t = traitOf(c)
    const def = careerById(c.careerId)
    c.skill = clamp(Math.round(c.skill + rng.range(-1, 2.4) + t.drive), 20, 98)
    c.happy = clamp(Math.round(c.happy + rng.range(-9, 8)), 5, 98)
    c.pay = round(c.pay * 1.012, 100)
    c.rel = clamp(Math.round((c.rel + (c.now ? C.near + t.calm + (life.career.perf - 50) / 30 - Math.max(0, c.rel - 60) * 0.06 : -C.fade + t.calm)) * 10) / 10, 0, 100)
    if (c.age >= C.retire) {
      if (c.rel >= C.news) line(L.retired, { name: c.name, at: c.at })
      if (c.now && c.how === 'boss' && job) newBoss(life, c, rng)
      life.contacts = life.contacts.filter(x => x !== c)
      continue
    }
    // Up a step, until they would be past the top of the ladder
    if (!def.payFromMajor && c.title !== C.exec && c.careerId !== 'medicine' && c.level < def.levels.length - 1 && !(c.now && c.how !== 'peer') && rng.chance(C.up * (0.4 + t.drive) * (c.skill / 65))) {
      c.level++
      c.title = c.now ? jobTitle(life, c.careerId, c.level, null, 0, c.at) : def.levels[c.level].title
      c.pay = Math.max(c.pay, round((def.levels[c.level].pay[1] || c.pay) * 0.95, 500))
      c.happy = clamp(c.happy + 12, 0, 98)
      if (c.rel >= C.news) line(L.up, { name: c.name, title: inline(c.title) })
    }
    if (life.world.phase === 'recession' && !c.now && !def.selfEmployed && c.rel >= C.news && rng.chance(WORLD.slow.odds)) { c.happy = WORLD.slow.happy; line(WORLD.slow.lines, { name: c.name, at: c.at }) }
    if (!def.selfEmployed && c.careerId !== 'military' && rng.chance(C.move * (c.happy < 35 ? 2.2 : 1))) {
      const at = elsewhere(life, c, rng)
      if (at !== c.at) {
        c.was = [...(c.was ?? []), { title: c.title, at: c.at, to: life.age }].slice(-3)
        if (c.rel >= C.news || (c.now && c.how === 'boss')) line(L.left, { name: c.name, at: c.at, new: at })
        c.at = at
        c.happy = clamp(c.happy + 15, 0, 98)
        if (c.now && job) {
          delete c.now
          if (c.how === 'boss') newBoss(life, c, rng)
        }
      }
    }
  }
  const past = life.contacts.filter(c => !c.now && c.rel >= C.gone).sort((a, b) => b.rel - a.rel).slice(0, C.keep)
  life.contacts = life.contacts.filter(c => c.now || past.includes(c))
  meetCrew(life)
}
/** Somebody has to take over, and it is often the best of the people next to you. */
function newBoss(life: Life, old: Contact, rng: Rng) {
  const job = life.career.job!
  const next = crewNow(life).filter(c => c !== old && c.how === 'peer' && c.level < careerById(c.careerId).levels.length - 1).sort((a, b) => b.skill - a.skill)[0]
  if (next && rng.chance(0.4)) {
    next.how = 'boss'
    if (!careerById(next.careerId).payFromMajor && next.careerId !== 'medicine') { next.level = Math.min(next.level + 1, careerById(next.careerId).levels.length - 1); next.title = jobTitle(life, next.careerId, next.level, null, 0, next.at) }
    next.pay = round(next.pay * 1.2, 500)
    job.boss = next.name
  } else {
    const c = somebody(life, 'boss', rng)
    life.contacts.push(c)
    job.boss = c.name
  }
  say(life, 'work', put(L.boss[0], { name: old.name, boss: job.boss }))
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
