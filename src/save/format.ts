// What a save looks like on disk, and how old ones are brought up to date.
import { keepPasts } from '../engine/systems/past'
import { closestHood, hoodForHome } from '../engine/systems/hoods'
import oldNames from '../data/oldnames.json'
import { SAVE_VERSION, type Life, type Snapshot, type Summary } from '../engine'
import type { Setup, Wealth } from '../engine'
import { clean } from '../engine/advance'
import { AERO, CITIES, EVENTS, PICKABLE, careerById, cityById, RENTALS } from '../engine/data'
import { brandOf, firmFrom, levelFor, takeOf, titleFor } from '../engine/firms'
import { reappraise, theHome } from '../engine/systems/homes'
import { refreshOpenings } from '../engine/systems/career'
import { hash } from '../engine/rng'
import { aeroTitle, employerOf, isAero, landAt, topStep } from '../engine/careers/aero'
import { money, say, withArticle } from '../engine/util'
import { noLove } from '../engine/create'
import { adoptTeam, newAthlete } from '../engine/systems/sport'
import { nameFamily, settle } from '../engine/systems/people'
import { catchUpFolks } from '../engine/systems/folks'
import { mendFund } from '../engine/systems/equity'
import { catchUp, meetCrew, seatsToSteps } from '../engine/systems/contacts'

export interface SaveFile { app: 'life-sim'; version: number; life: Life }
export interface PastLife { id: string; name: string; age: number; score: number; netWorth: number; title: string; summary: Summary; snapshots: Snapshot[]; life: Life
  /** Starred by the player */
  fav?: boolean
  /** When it ended, on the device's clock. Lives from before we kept this have none */
  at?: number
}

/**
 * One function per version bump. migrations[1] turns a version 1 save into version 2, and so on.
 * Never edit or remove an old one. Add the next, raise SAVE_VERSION in src/engine/create.ts,
 * and keep the fixture in tests/fixtures so old saves stay covered.
 */
export const migrations: Record<number, (life: any) => any> = {
  // Version 2: every life starts at birth. Family wealth has new names, school effort became one choice, and job odds became requirements.
  1: life => {
    const { effort, accepted, ...edu } = life.edu
    const degree = edu.degrees.find((d: any) => d.level === 'bachelor') ?? edu.degrees[0]
    life.wealth = WEALTH[life.wealth] ?? life.wealth
    life.setup = birthSetup(life.setup)
    life.edu = {
      ...edu, k12: null, study: effort.grades >= 4 ? 'hard' : effort.grades <= 2 ? 'slack' : 'coast', tutor: false, club: null, hours: !edu.current ? 'none' : effort.work >= 4 ? 'lots' : effort.work >= 2 ? 'few' : 'none',
      clubYears: 2, research: 1, hsGpa: Math.max(3, degree?.gpa ?? 3), sat: 1150, satTries: 1, mcatTries: edu.mcat === null ? 0 : 1, tried: {},
      offers: accepted ? [{ id: `${accepted.programId}|${accepted.schoolName}`, programId: accepted.programId, schoolName: accepted.schoolName, turn: life.turn }] : [],
    }
    life.career.cpa.prep = {}
    life.career.openings = []
    life.tally.trouble = 0
    for (const car of life.garage) Object.assign(car, { accidents: 0, work: {}, extra: 0 })
    life.lot = { turn: life.turn, inspected: [], haggled: {}, gone: [] }
    life.homes = []
    life.pastHomes = []
    Object.assign(life.world, { homes: 1, homeGrowth: 0 })
    life.history = []
    for (const card of life.pending) if (card.kind === 'graduate') {
      card.options = card.options.filter((o: any) => /^(job\d+|none)$/.test(o.id))
      for (const o of card.data?.offers ?? []) delete o.odds
    }
    life.pending = life.pending.filter((c: any) => c.kind !== 'school')
    for (const [id, level] of Object.entries(bestLevels(life))) life.memory.flags[`held_${id}`] = level
    return life
  },
  // Version 3: part-time jobs have names, and residents are interns first.
  2: life => {
    life.career.part = life.edu.hours === 'none' ? null : life.age < 16 ? 'crew' : 'store'
    // Whatever you have already passed is not news
    for (const n of [100000, 250000, 500000, 1000000, 2500000, 5000000, 10000000, 25000000, 50000000, 100000000]) if (life.snapshots.some((s: Snapshot) => s.netWorth >= n)) life.memory.flags[`net_${n}`] = life.turn
    return life
  },
  // Version 4: years of hard work are counted. An old save only shows how it was going, so guess from the latest reviews.
  3: life => {
    const share = life.career.perf >= 74 ? 0.8 : life.career.perf >= 64 ? 0.5 : 0.15
    life.career.hard = Object.fromEntries(Object.entries(life.career.exp as Record<string, number>).map(([group, years]) => [group, Math.round(years * share)]))
    return life
  },
  // Version 5: the parody names became the real ones, everywhere they were written down.
  4: life => renamed(life),
  // Version 6: law, dental and the rest of the professional schools, with their own tests and license exams.
  5: life => {
    Object.assign(life.edu, { path: null, tests: {}, studyTest: null })
    life.career.tries = {}
    return life
  },
  // Version 7: homes have their own look. The old ones get one that never changes again.
  6: life => {
    for (const h of life.homes) { const n = hash(`${h.id}${h.name}`); h.look = [n % 4, (n >>> 2) % 4, (n >>> 4) % 4, (n >>> 6) % 4, (n >>> 8) % 2] }
    return life
  },
  // Version 8: everyone has a personality and a job, and you can fall in love.
  7: life => {
    life.love = noLove()
    for (const p of life.people) settle(life, p)
    return life
  },
  // Version 9: longer economic stories, and a record of prices for the charts.
  8: life => {
    Object.assign(life.world, { trend: null, rest: 0, past: [] })
    return life
  },
  // Version 10: a place of your own has an address, and parents have opinions about when you leave. clean() finds you an ordinary one.
  9: life => {
    Object.assign(life, { place: null, nest: null })
    return life
  },
  // Version 11: specialties inside a career. Nobody had one before, so the first card asks.
  10: life => {
    Object.assign(life.career, { track: null, trackYears: {}, training: null })
    return life
  },
  // Version 12: plates and challenges. People who die are marked with your age at the time, and anyone lost before that stays unmarked.
  11: life => {
    if (['homeless', 'couch'].includes(life.housing)) life.memory.flags.slept_out ??= life.age
    return life
  },
  // Version 13: who you meet comes from who you are, so there is no setting for it. People already in a life stay who they are.
  12: life => {
    delete life.love.want
    return life
  },
  // Version 14: a life can pick up a child of the last one. Everything new is optional, so an older life only needs the number.
  13: life => life,
  // Career breaks and itemized payouts are optional. Old jobs stay active.
  15: life => life,
  14: life => ({ ...life, spousePercent: 50 }),
  // Version 17: the people your kids married, and every grandchild, are people you can see and call.
  16: life => {
    nameFamily(life)
    return life
  },
  // Version 18: a business has a size, customers and people. An old one gets the size its title says, and pays what it paid.
  17: life => {
    const job = life.career?.job
    if (job && !job.firm && careerById(job.careerId).selfEmployed) {
      job.firm = firmFrom(job.careerId, job.level, job.employer, Math.round(job.pay), job.years)
      job.level = levelFor(careerById(job.careerId), job.firm.places)
      job.title = titleFor(careerById(job.careerId), job.firm.places)
      job.pay = takeOf(job.firm)
    }
    return life
  },
  // Version 19: school has a social side. Anybody in school already is about as well known as most people.
  18: life => {
    const { k12, current } = life.edu
    const campus = !!current && ['associate', 'bachelor'].includes(current.level)
    life.edu = { ...life.edu, pop: (k12 && k12.stage !== 'elementary') || campus ? 45 : 0, crowd: null, mate: null, prof: campus ? 25 : 0 }
    return life
  },
  // Version 20: football and basketball instead of one team with no name. Anyone on the old one is on one of these now.
  19: life => {
    life.sport = newAthlete()
    if (life.edu.club !== 'sports') return life
    life.edu.club = null
    if (!life.dead) adoptTeam(life as unknown as Life)
    return life
  },
  // Nobody had turned pro yet
  20: life => {
    life.sport.pro = null
    return life
  },
  // Aerospace came later, with its own clearance, program and stock
  21: life => {
    life.career.aero = null
    return life
  },
  // A feedback report carries the last three choices. The log already remembers the ones made on an event card
  22: life => {
    life.picks = life.log.filter((e: any) => e.title && e.pick).slice(-3).map((e: any) => ({ age: e.age, title: e.title, choice: e.pick }))
    return life
  },
  // Version 24: one way to live and one place for money, whatever the career. A pro's own settings move over, and a big income already has habits
  23: life => {
    const { pro } = life.sport
    const s = life.money.sheet
    const gross = s ? s.salary + s.bonus + s.other + (s.spouse ?? 0) : 0
    const habit = Math.round(Math.max(0, gross - 400000) * ({ frugal: 0.04, normal: 0.11, comfortable: 0.16, lavish: 0.26 }[life.lifestyle as string] ?? 0.11))
    Object.assign(life.money, { habit, kin: 0, who: 'none', held: 0, lent: null, fee: 0 })
    if (!pro) return life
    const { spend, habit: old, kin, who, held, lent, ...rest } = pro
    Object.assign(life.money, { habit: old, kin, who, held, lent })
    if (spend === 'star' && pro.at !== 'done') life.lifestyle = 'star'
    life.sport.pro = rest
    return life
  },
  // Version 25: a child's college fund is a 529 plan and can fill itself every year. Nobody had set that up yet
  24: life => life,
  // Version 26: engineering is a career for each kind of engineer. You stay where you were, in the one you went to school for
  25: life => {
    const major = [life.edu.current, ...life.edu.degrees].map((d: any) => d?.major).find((m: any) => typeof m === 'string' && m.endsWith('_engineering'))
    const { track } = life.career
    const mine = ['structures', 'water'].includes(track) || (!track && major === 'civil_engineering') ? 'civil_engineer'
      : ['machines', 'car_design', 'aerospace'].includes(track) ? 'mechanical_engineer'
      : major === 'electrical_engineering' ? 'electrical_engineer' : major === 'computer_engineering' && !track ? 'hardware_engineer' : 'mechanical_engineer'
    const walk = (x: any, to: string) => {
      if (!x || typeof x !== 'object') return
      if (x.careerId === 'engineering') x.careerId = to
      for (const k of Object.keys(x)) walk(x[k], to)
    }
    walk(life.people, 'mechanical_engineer')
    walk(life, mine)
    const flags = life.memory.flags
    if ('held_engineering' in flags) { flags[`held_${mine}`] = flags.held_engineering; delete flags.held_engineering }
    return life
  },
  // Version 27: coaches follow the position they played and keep a record. The old four steps become five, and the record starts from the years already worked
  26: life => {
    const walk = (x: any) => {
      if (!x || typeof x !== 'object') return
      if (x.careerId === 'coaching' && Number.isFinite(x.level) && x.level >= 2) x.level = Math.min(4, x.level + 1)
      for (const k of Object.keys(x)) walk(x[k])
    }
    walk(life)
    const flags = life.memory.flags
    if (flags.held_coaching >= 2) flags.held_coaching = Math.min(4, flags.held_coaching + 1)
    life.career.openings = life.career.openings.filter((o: any) => o.careerId !== 'coaching')
    life.career.coach = null
    return life
  },
  // Businesses got real margins, and a name that builds over the years. Pay follows the business right away
  27: life => {
    const job = life.career?.job
    if (job?.firm && job.firm.careerId === job.careerId) {
      job.firm.brand = Math.round(brandOf(job.firm) * 10) / 10
      delete job.firm.opened
      job.pay = takeOf(job.firm)
    }
    for (const p of life.people ?? []) {
      const f = p.kid?.firm?.owns
      if (f && p.work) { f.brand = Math.round(brandOf(f) * 10) / 10; p.work.pay = takeOf(f) }
    }
    return life
  },
  // 28 to 29: neighborhoods are real. You keep your lease, your rent and your house, on a street like the one you had
  28: life => {
    const p = life.place
    if (p) {
      const size = RENTALS.sizes.find(s => s.id === p.size)
      p.hood = closestHood(p.city, { safety: p.safety, commute: p.commute, ...(size && p.rent ? { rent: p.rent / size.rent } : {}) }).name
    }
    for (const h of life.homes ?? []) h.hood = hoodForHome(h)
    return life
  },
  // 29 to 30: ten aerospace companies, each with its own ladder, and six specialties. Nobody loses pay over it
  29: life => {
    const { career } = life
    // Specialties first. Years in two that are now one add up
    const years: Record<string, number> = {}
    for (const [id, n] of Object.entries(career.trackYears ?? {})) years[MERGED[id] ?? id] = (years[MERGED[id] ?? id] ?? 0) + (n as number)
    career.trackYears = years
    const flags = life.memory.flags
    for (const key of ['held_', 'had_'].map(k => `${k}aerospace_mgmt`)) if (key in flags) flags[key] = SEAT[flags[key]] ?? flags[key]
    life = JSON.parse(JSON.stringify(life).replace(/"(aero_(?:thermal|manufacturing|avionics|certification|missions))"/g, (_, id: string) => `"${MERGED[id]}"`))
    for (const p of life.pending) p.options = p.options.filter((o: any, i: number) => p.options.findIndex((x: any) => x.id === o.id) === i)
    for (const p of life.people) for (const w of [p.work, p.atHome?.job]) if (w?.careerId === 'aerospace_mgmt') w.level = SEAT[w.level] ?? w.level
    for (const h of life.career.history) if (h.careerId.startsWith('aerospace') && h.level !== undefined) h.level = newStep(h.employer, h.careerId, h.level)
    const job = life.career.job
    const aero = life.career.aero
    if (job && (job.careerId === 'aerospace' || job.careerId === 'aerospace_mgmt')) {
      const was = { employer: job.employer, title: job.title }
      if (aero) aero.step = newStep(was.employer, 'aerospace', aero.step)
      moveAero(life, job)
      if (was.employer !== job.employer) say(life, 'work', `You moved from ${was.employer} to ${job.employer} as ${withArticle(job.title)}. Your pay stayed the same.`)
    } else if (job?.pool === 'aero_gov' && MOVED[job.employer]) job.employer = MOVED[job.employer]
    // Shares in a company that is no longer in the game turn into money, taxes out
    for (const s of aero?.stock ?? []) if (MOVED[s.employer] && s.value > 0) {
      const got = Math.round(s.value * (1 - AERO.moves.sell.tax))
      life.money.cash += got
      say(life, 'money', `Your ${s.employer} shares were bought out. You kept ${money(got)} after taxes.`)
    }
    if (aero) aero.stock = aero.stock.filter((s: any) => !MOVED[s.employer])
    // Offers and openings that were already on the table
    const walk = (x: any): void => {
      if (!x || typeof x !== 'object') return
      if (typeof x.careerId === 'string' && typeof x.employer === 'string' && x.careerId.startsWith('aerospace') && typeof x.level === 'number' && x.pool) moveAero(life, x)
      for (const v of Object.values(x)) walk(v)
    }
    const old = new RegExp(`(?<![A-Za-z])(?:${Object.keys(MOVED).join('|')})(?![A-Za-z])`, 'g')
    walk(life.pending)
    for (const p of life.pending) for (const o of p.options) for (const k of ['label', 'detail']) if (typeof o[k] === 'string') o[k] = o[k].replace(old, (n: string) => MOVED[n])
    if (life.career.openings.some((o: any) => o.careerId.startsWith('aerospace'))) {
      life.career.openings = life.career.openings.filter((o: any) => !o.careerId.startsWith('aerospace'))
      flags.aero_board = 1
    }
    return life
  },
  // Everybody grown has a school and work history now. It is made once, here, and kept
  30: life => {
    if (!life.dead) keepPasts(life)
    return life
  },
  // 31 to 32: a list of businesses in place of one. The one you had stays your main one, with a name tag its loan can point at
  31: life => {
    life.firms ??= []
    const tag = (f: any) => { if (f) f.id ??= `biz-${f.careerId}` }
    tag(life.career.job?.firm)
    for (const p of life.people) tag(p.kid?.firm?.owns)
    tag(life.setup?.from?.firm?.firm)
    const mine = life.career.job?.firm
    if (mine) for (const l of life.money.loans) if (l.name === 'Business loan') l.firm = mine.id
    return life
  },
  // Version 33: the people you work with
  32: life => {
    life.contacts ??= []
    return life
  },
  // Version 34: owners have opinions. Everybody who already owned part of one starts out content
  33: life => {
    for (const o of [life.career?.job, ...(life.firms ?? []).map((x: any) => x.job)]) for (const w of o?.firm?.owners ?? []) {
      w.from ??= life.people.some((p: any) => p.id === w.id) ? (life.people.find((p: any) => p.id === w.id).role === 'friend' ? 'friend' : 'family') : 'coworker'
      w.mood ??= 60
      w.asked ??= life.turn
    }
    return life
  },  // The invented rocket companies are gone. Anybody at one works at a real one now, and the stock was cashed in
  34: life => {
    const gone = ['Halcyre Launch', 'Orveda Space', 'Brightmoor Rocket Works', 'Veltrane Dynamics', 'Marrowstone Aero', 'Quillon Orbital', 'Tessaly Flight Systems', 'Dunmere Propulsion']
    const now = (name: string) => (gone.indexOf(name) % 2 ? 'Blue Origin' : 'SpaceX')
    for (const o of [life.career?.job, ...(life.career?.openings ?? []), ...life.pending.map((p: any) => p.offer)]) if (o && gone.includes(o.employer)) {
      const e = employerOf(now(o.employer))
      o.employer = e.name
      o.pool = `aero_${e.kind}`
      if (isAero(o.careerId)) { o.level = Math.min(o.level, topStep(e, o.careerId)); o.title = aeroTitle(life, o.careerId, o.level, e.name) }
    }
    const a = life.career?.aero
    if (a) {
      for (const s of a.stock) if (gone.includes(s.employer)) life.money.cash += Math.round(s.value)
      a.stock = a.stock.filter((s: any) => !gone.includes(s.employer))
    }
    for (const c of life.contacts ?? []) if (gone.includes(c.at)) c.at = now(c.at)
    for (const p of life.people) if (gone.includes(p.work?.employer)) p.work.employer = now(p.work.employer)
    life.memory.scheduled = life.memory.scheduled.filter((s: any) => !/^aero_(leave|fishbone|tank_back|logs_ask)/.test(s.event))
    return life
  },
  // Everybody above you at work is a person with a level of their own, and your boss is over you again
  35: life => {
    const job = life.career.job
    for (const c of life.contacts ?? []) c.since ??= Math.max(c.met.age, c.was?.at(-1)?.to ?? 0)
    const boss = (life.contacts ?? []).find((c: any) => c.now && c.how === 'boss')
    if (!life.dead && job && boss) catchUp(life, boss)
    if (!life.dead) meetCrew(life)
    return life
  },
  // Your parents have careers of their own, and a home, cars and savings to go with them
  36: life => {
    if (!life.dead) catchUpFolks(life)
    return life
  },
  // Well-kept homes grow now. Yours are appraised again by how long you have had them, and prices rise from here
  37: life => {
    if (life.dead) return life
    life.world.homesFrom = [life.turn, life.world.homes]
    const names: string[] = []
    for (const h of life.homes) if (Math.abs(reappraise(life, h)) >= 1000) names.push(`${theHome(h.name)} at ${money(Math.round(h.value / 1000) * 1000)}`)
    if (names.length) say(life, 'home', `You had ${life.homes.length === 1 ? 'your home' : 'your homes'} appraised again: ${names.join(', ')}. The years you have had a home and how you kept it count for more now.`)
    return life
  },
  // Managing partner, chief executive and the like are steps you can reach, so the people who hold them stand on the ladder
  38: life => {
    if (life.dead) return life
    seatsToSteps(life)
    meetCrew(life)
    return life
  },
  // A private equity firm of your own has nobody to promote you, and a managing partner's deals have prices
  39: life => {
    if (!life.dead) mendFund(life)
    return life
  },
}
const MERGED: Record<string, string> = { aero_thermal: 'aero_structures', aero_manufacturing: 'aero_structures', aero_avionics: 'aero_gnc', aero_certification: 'aero_systems', aero_missions: 'aero_test' }
/** Where everybody at a company we took out works now: the same sort of work, and close to home where we could. */
const MOVED: Record<string, string> = {
  L3Harris: 'RTX', 'United Launch Alliance': 'Lockheed Martin', 'BAE Systems': 'Lockheed Martin', Teledyne: 'RTX', Honeywell: 'GE Aerospace', 'Textron Aviation': 'Boeing',
  'Rocket Lab': 'SpaceX', 'Relativity Space': 'SpaceX', 'Axiom Space': 'SpaceX', 'Stoke Space': 'Blue Origin', 'Sierra Space': 'Blue Origin', 'Intuitive Machines': 'Blue Origin', JPL: 'NASA Ames Research Center', FAA: 'NASA Johnson Space Center',
}
/** The five old seats in management, on the seven there are now. */
const SEAT = [0, 1, 2, 4, 6]
/** The shared ladder every company used to climb, in years. */
const OLD_STEPS = [0, 2, 5, 9, 13, 17, 22, 27]
function newStep(employer: string, careerId: string, level: number): number {
  const e = employerOf(MOVED[employer] ?? employer)
  if (careerId === 'aerospace_mgmt') return landAt(e, careerId, SEAT[level] ?? level).level
  const own = MOVED[employer] ? null : ({ spacex: [0, 1, 2, 2, 3], ge: [0, 1, 2, 3, 4, 6, 7], nasa: [0, 2, 3, 4, 5, 6] } as Record<string, number[]>)[e.id]
  return own?.[level] ?? (MOVED[employer] ? landAt(e, careerId, OLD_STEPS[level] ?? 0).level : Math.min(level, topStep(e, careerId)))
}
/** One job or offer, moved to the new ladders. The pay on it does not change. */
function moveAero(life: any, o: any) {
  const nine = /GS-9$/.test(o.title)
  o.level = nine ? 1 : newStep(o.employer, o.careerId, o.level)
  o.employer = MOVED[o.employer] ?? o.employer
  o.pool = `aero_${employerOf(o.employer).kind}`
  o.title = aeroTitle(life, o.careerId, o.level, o.employer)
}
/** Swaps the old made-up names for the real ones. Past lives go through this too, since they are kept as they were. */
const escape = (n: string) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')
// These two are also an ordinary last name and an ordinary word, so only where a school or a store would be
const SHARED = ['Browne', 'Lows']
const OLD = new RegExp(`(?<![A-Za-z])(?:${Object.keys(oldNames.names).filter(n => !SHARED.includes(n)).sort((a, b) => b.length - a.length).map(escape).join('|')})(?![A-Za-z])|(?<=[|"]|\\b(?:at|into|from|joined) )(?:${SHARED.join('|')})(?![A-Za-z])`, 'g')
export const renamed = <T>(value: T): T => JSON.parse(JSON.stringify(value).replace(OLD, name => (oldNames.names as Record<string, string>)[name]))
const WEALTH: Record<string, Wealth> = { low: 'poor', modest: 'working', middle: 'middle', comfortable: 'upper', wealthy: 'rich' }
/** Past lives are kept as they were, except for names we have since changed. Only the oldest ones can hold any. */
export const readPast = (list: PastLife[]): PastLife[] => list.map(p => (Number(p.life?.saveVersion) < 5 ? renamed(p) : p))
/** The old records keep titles, not levels, so the safest reading is that every past job was the entry level. */
function bestLevels(life: any): Record<string, number> {
  const out: Record<string, number> = {}
  for (const j of life.career.history) if (j.careerId !== 'medicine') out[j.careerId] = Math.max(out[j.careerId] ?? 0, 0)
  return out
}
/** Turns any older start screen into the one we have now, so "same setup" still works on every past life. */
export function birthSetup(from: any): Setup {
  // Every new life is female or male
  const old = from?.pronoun === 'they' ? { ...from, pronoun: `${from.first}${from.last}`.length % 2 ? 'she' : 'he' } : from
  if (!old?.mode) return old as Setup
  const town = CITIES.find(c => c.id === old.city)
  const city = town && !town.old && !town.jobOnly ? town.id : (PICKABLE.find(c => c.level === town?.level) ?? PICKABLE[0]).id
  return { first: old.first, last: old.last, pronoun: old.pronoun, city, wealth: WEALTH[old.wealth] ?? old.wealth, stats: { happiness: 60, health: old.stats.health, smarts: old.stats.smarts, looks: old.stats.looks } }
}

export function upgrade(life: any): Life {
  let version = Number(life?.saveVersion)
  if (!Number.isInteger(version) || version < 1) throw new Error('This file is not a saved life.')
  if (version > SAVE_VERSION) throw new Error('This save comes from a newer version of the game. Reload the app and try again.')
  const whole = () => typeof life.first === 'string' && typeof life.age === 'number' && life.stats && life.money && life.career && life.edu && life.world && life.memory && life.setup &&
    [life.pending, life.log, life.snapshots, life.garage, life.people, life.history, life.pastCars].every(Array.isArray)
  if (!whole()) throw new Error('This file is missing parts of the life it should hold.')
  const first = version
  while (version < SAVE_VERSION) {
    life = migrations[version](life)
    life.saveVersion = ++version
  }
  // An event can be cut from the game while a save still has it waiting
  const known = new Set(EVENTS.map(e => e.id))
  life.pending = life.pending.filter((p: any) => p.kind !== 'event' || known.has(p.eventId))
  life.memory.scheduled = life.memory.scheduled.filter((x: any) => known.has(x.event))
  cityById(life.city)
  clean(life)
  if (first < 3 && !life.dead) refreshOpenings(life)
  // The job board needs the new companies on it, without giving back applications already used
  else if (life.memory.flags.aero_board) {
    const { applied } = life.career
    if (!life.dead) refreshOpenings(life)
    life.career.applied = applied
  }
  delete life.memory.flags.aero_board
  return life
}

export const pack = (life: Life): string => JSON.stringify({ app: 'life-sim', version: SAVE_VERSION, life } satisfies SaveFile)

/** Everything on a device in one file. An older game opens it too, and reads the life in progress. */
export const packAll = (life: Life | null, past: PastLife[], damaged: unknown[] = []): string => JSON.stringify({ app: 'life-sim', version: SAVE_VERSION, life, past, ...(damaged.length ? { damaged } : {}) })
/** A life that will not open, exactly as it was found. Import can try it again after an update. */
export const packRaw = (raw: unknown): string => JSON.stringify({ app: 'life-sim', version: Number((raw as any)?.saveVersion) || 0, life: raw ?? null })
/** Who a damaged life was, from whatever is still there */
export function whoIs(raw: any): string {
  const name = [raw?.first, raw?.last].filter(x => typeof x === 'string' && x).join(' ') || 'A life with no name'
  return Number.isFinite(raw?.age) ? `${name}, ${raw.age}` : name
}
/** Has everything the record book reads */
export const goodPast = (p: any): p is PastLife => typeof p?.id === 'string' && !!p.summary && Array.isArray(p.snapshots) && Array.isArray(p.life?.log)

function parse(text: string): any {
  let file: any
  try {
    file = JSON.parse(text)
  } catch {
    throw new Error('This file is not a saved life.')
  }
  if (file?.app !== 'life-sim') throw new Error('This file is not a saved life.')
  return file
}
export const unpack = (text: string): Life => upgrade(parse(text).life)
/** Reads a single life or a whole device. A finished life that is missing parts is left out, so it can't break the record book. */
export function unpackAll(text: string): { life: Life | null; past: PastLife[]; damaged: unknown[] } {
  const file = parse(text)
  const past = readPast((Array.isArray(file.past) ? file.past : []).filter(goodPast))
  const damaged = Array.isArray(file.damaged) ? file.damaged.filter((x: any) => x && typeof x === 'object') : []
  // Alone, a life that will not open is an error. Next to others, it is set aside and the rest still come in
  if (!past.length && !damaged.length) return { life: upgrade(file.life), past, damaged }
  if (!file.life) return { life: null, past, damaged }
  try { return { life: upgrade(structuredClone(file.life)), past, damaged } } catch { return { life: null, past, damaged: [file.life, ...damaged] } }
}

export function toPast(life: Life): PastLife {
  const s = life.dead!
  return { id: life.id, name: `${life.first} ${life.last}`, age: s.age, score: s.score, netWorth: s.finalNet, title: s.topTitle, summary: s, snapshots: life.snapshots, life }
}
