// What a whole life adds up to: vanity plates you keep, and challenges with something to aim for. Reads a life and never changes it.
import file from '../data/plates.json'
import { balance, careerById, carModel } from './data'
import type { Life, Setup } from './types'
import { clamp, money, netWorth, sum } from './util'
import { scoreLife } from './systems/score'
import { generation, leftTo } from './lineage'
import { employerOf, isAero, topStep } from './careers/aero'

export interface Rule { fact: string; min?: number; max?: number }
export interface Plate { id: string; group: string; plate: string; name: string; how: string; rules: Rule[] }
export interface Challenge { id: string; name: string; text: string; start: { wealth?: Setup['wealth']; stats?: Setup['stats'] }; rules: Rule[] }
export const PLATES = file.plates as Plate[]
export const PLATE_GROUPS = file.groups as Record<string, string>
export const CHALLENGES = file.challenges as Challenge[]
export const FACTS = file.facts as Record<string, { as: string; label: string }>
export type Facts = Record<string, number>
/** An age that has not come yet */
const NEVER = 999
const WEALTH = ['poor', 'working', 'middle', 'upper', 'rich']

export function factsOf(life: Life): Facts {
  const { career, edu, money: m } = life
  const snaps = life.snapshots
  const mean = (pick: (s: Life['snapshots'][number]) => number) => (snaps.length ? sum(snaps.map(pick)) / snaps.length : 0)
  const jobs = career.history.map(j => ({ id: j.careerId, employer: j.employer, years: j.to - j.from, pay: j.lastPay }))
  if (career.job) jobs.push({ id: career.job.careerId, employer: career.job.employer, years: life.age - career.job.startAge, pay: career.job.pay })
  const years = (keep: (id: string) => boolean) => sum(jobs.filter(j => keep(j.id)).map(j => j.years))
  const inGroup = (...groups: string[]) => years(id => groups.includes(careerById(id).group))
  const most = (list: number[]) => Math.max(0, ...list)
  const byEmployer = new Map<string, number>()
  for (const j of jobs) byEmployer.set(j.employer, (byEmployer.get(j.employer) ?? 0) + j.years)
  const level = (id: string) => Math.max(life.memory.flags[`held_${id}`] ?? -1, career.job?.careerId === id ? career.job.level : -1)
  // The last step at an aerospace company is a different step at each one
  const topFlight = (id: string) => isAero(id) && [...career.history, ...(career.job ? [career.job] : [])].some(j => j.careerId === id && j.level !== undefined && j.level >= topStep(employerOf(j.employer), id))
  const ids = [...new Set(jobs.map(j => j.id))]
  const cars = [...life.pastCars.map(c => ({ id: c.modelId, years: c.to - c.from, paid: c.paid })), ...life.garage.map(c => ({ id: c.modelId, years: life.age - c.boughtAge, paid: c.paid }))]
  const homes = [...(life.pastHomes ?? []).map(h => ({ at: h.from, lived: h.lived })), ...(life.homes ?? []).map(h => ({ at: h.boughtAge, lived: h.lived }))]
  const low = snaps.findIndex(s => s.netWorth <= -100000)
  const wives = life.people.filter(p => p.role === 'spouse' && p.wed !== undefined)
  // Someone who picked up where a parent left off only gets credit for what came after
  const left = leftTo(life)
  const had = (id: string) => life.memory.flags[`had_${id}`]
  const net = (s: { netWorth: number }) => s.netWorth - left
  // Taking over your parent's business only counts once you have made it a good deal bigger
  const was = life.setup.from?.firm?.firm
  const best = career.best
  const grew = (now = 0, then = 0) => (now >= then * 1.5 ? now : 0)
  const pro = life.sport.pro
  return {
    highSeasons: life.sport.seasons.filter(s => s.at === 'high').length, fullRide: 'full_ride' in life.memory.flags ? 1 : 0,
    drafted: pro?.pick ? 1 : 0, passedOver: pro && !pro.pick && pro.seasons > 0 ? 1 : 0, proSeasons: pro?.seasons ?? 0, rings: pro?.rings ?? 0, hall: pro?.hall === 'in' ? 1 : 0, proBroke: 'pro_broke' in life.memory.flags ? 1 : 0,
    headCoach: level('coaching') >= careerById('coaching').levels.length - 1 && had('coaching') === undefined ? 1 : 0,
    gen: generation(life),
    age: life.age, score: life.dead?.score ?? scoreLife(life).total, bornInto: WEALTH.indexOf(life.wealth),
    peakNet: Math.max(netWorth(life) - left, ...snaps.map(net)), millionAt: snaps.find(s => net(s) >= 1000000)?.age ?? NEVER,
    comeback: low >= 0 && snaps.slice(low).some(s => net(s) >= 1000000) ? 1 : 0,
    missed: life.tally.missedPayments, interest: life.tally.interestPaid, rothYears: life.tally.rothYears, retiredAt: career.retiredAge ?? NEVER, goals: m.goals.filter(g => g.status === 'met').length,
    topPay: Math.max(career.peakPay, ...jobs.map(j => j.pay)), careers: ids.length, tops: ids.filter(id => (level(id) >= careerById(id).levels.length - 1 || topFlight(id)) && (had(id) ?? -1) < careerById(id).levels.length - 1).length,
    doctor: level('medicine') >= 1 && had('physician') === undefined ? 1 : 0, cpa: career.licenses.includes('cpa') && had('cpa') === undefined ? 1 : 0,
    years_law: inGroup('law'), years_teaching: inGroup('teaching'), years_served: inGroup('military', 'police', 'fire'), years_trade: inGroup('trade'),
    oneEmployer: most([...byEmployer.values()]), ownYears: years(id => !!careerById(id).selfEmployed),
    firmPlaces: grew(best?.places, was?.places), firmSales: grew(best?.sales, was?.top), handedDown: 'handed_down' in life.memory.flags ? 1 : 0,
    degrees: edu.degrees.filter(d => d.level !== 'certificate').length, allSchool: edu.degrees.length,
    cars: cars.length, carYears: most(cars.map(c => c.years)), carMost: most(cars.map(c => c.paid)), carLevel: most(cars.map(c => carModel(c.id).level)),
    homes: homes.length, homeAt: homes.length ? Math.min(...homes.map(h => h.at)) : NEVER, homeYears: most(homes.map(h => h.lived)), roofAgain: 'slept_out' in life.memory.flags && homes.some(h => h.at >= life.memory.flags.slept_out) ? 1 : 0,
    married: most(wives.map(p => marriedYears(life, p))), weddings: life.love?.weddings ?? wives.length,
    kids: life.people.filter(p => p.role === 'child').length, grandkids: life.people.filter(p => p.role === 'grandchild').length,
    pals: life.people.filter(p => p.alive && p.role === 'friend' && p.rel >= 60).length,
    happiness: mean(s => s.happiness), health: mean(s => s.health), impact: clamp(life.tally.impact / balance(life).score.impactFull, 0, 1) * 100,
  }
}
const marriedYears = (life: Life, p: Life['people'][number]) => (p.alive ? life.age : p.gone ?? p.wed!) - p.wed!

export const holds = (f: Facts, r: Rule) => (r.min === undefined || f[r.fact] >= r.min) && (r.max === undefined || f[r.fact] <= r.max)
export const earned = (f: Facts) => PLATES.filter(p => p.rules.every(r => holds(f, r)))
export const inWords = (fact: string, n: number) => {
  const as = FACTS[fact].as
  if (as === 'at') return n >= NEVER ? 'Not yet' : `At ${n}`
  if (as === 'yes') return n ? 'Yes' : 'Not yet'
  return as === 'money' ? money(n) : as === 'years' && fact !== 'age' ? `${Math.floor(n)} years` : String(Math.floor(n))
}
/** The plates this life came closest to and did not get: every rule met but one, and most of the way there on that one. */
export function almost(f: Facts, most = 2): { plate: Plate; have: string; need: string; share: number }[] {
  return PLATES.flatMap(plate => {
    const open = plate.rules.filter(r => !holds(f, r))
    const r = open[0]
    if (open.length !== 1 || r.min === undefined || r.min <= 1) return []
    const share = f[r.fact] / r.min
    return share >= 0.6 ? [{ plate, have: inWords(r.fact, f[r.fact]), need: inWords(r.fact, r.min), share }] : []
  }).sort((a, b) => b.share - a.share).slice(0, most)
}

/** Where you stand on a challenge. It is only won at the end, but it can be out of reach before that. */
export interface Try { challenge: Challenge; steps: { label: string; have: string; ok: boolean; lost: boolean }[]; won: boolean; lost: boolean }
export function tryOf(life: Life): Try | null {
  const challenge = CHALLENGES.find(c => c.id === life.setup.challenge)
  if (!challenge) return null
  const f = factsOf(life)
  const steps = challenge.rules.map(r => {
    const at = FACTS[r.fact].as === 'at'
    const ok = holds(f, r)
    // Going over a limit can't be undone, and neither can an age that has passed
    const lost = !ok && r.max !== undefined && (at ? f[r.fact] < NEVER ? f[r.fact] > r.max : life.age > r.max : f[r.fact] > r.max)
    return { label: FACTS[r.fact].label, have: r.min !== undefined && r.min > 1 && !ok ? `${inWords(r.fact, f[r.fact]).replace(/ years$/, '')} of ${inWords(r.fact, r.min)}` : inWords(r.fact, f[r.fact]), ok, lost }
  })
  const all = steps.every(s => s.ok)
  return { challenge, steps: life.dead ? steps.map(s => ({ ...s, lost: !s.ok })) : steps, won: !!life.dead && all, lost: life.dead ? !all : steps.some(s => s.lost) }
}
/** The week's challenge. week counts up by one every Monday, and the caller is the one who looks at a calendar. */
export const challengeFor = (week: number) => CHALLENGES[((week * 7) % CHALLENGES.length + CHALLENGES.length) % CHALLENGES.length]
export const challengeSetup = (setup: Setup, c: Challenge): Setup => ({ ...setup, ...(c.start.wealth ? { wealth: c.start.wealth } : {}), ...(c.start.stats ? { stats: { ...c.start.stats } } : {}), challenge: c.id })
