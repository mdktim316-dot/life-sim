// Who is above you at work: the seats over your level, closest first. The seats are in chains.json, one list for every career.
import { CHAINS, MAJORS, SPECIALTIES, careerById, type ChainRung } from './data'
import type { Contact, Life } from './types'
import { inline } from './util'
import { employerOf, isAero, ruleRow, stepAt } from './careers/aero'
import { coachPath, isCoach, laneOf, nextRung } from './careers/coach'
import { jobTitle, payBand } from './systems/career'

/** One seat above a ladder or on it, with everything a person in it needs. i is its place in the list, higher is further up. */
export interface Seat { i: number; why?: string; careerId: string; level: number; of: number; from: number; title: string; named: boolean; rare: boolean; over: boolean; pay: number }
export const chainOf = (careerId: string) => CHAINS.careers[careerId]
/** Aerospace companies each have their own number of steps, so a step there is read as a row of the plain ladder. */
export const rowOf = (careerId: string, level: number, employer: string) => (careerId === 'aerospace' ? ruleRow(employerOf(employer), careerId, level) : level)

/** What somebody at this level is called. was is their title now, which says what they studied or what kind of doctor they are. */
export function titleAt(life: Life, careerId: string, level: number, employer: string, was?: string): string {
  const def = careerById(careerId)
  if (def.payFromMajor && was) {
    const major = MAJORS.find(m => m.jobs.includes(was))
    if (major) return major.jobs[level] ?? def.levels[level].title
  }
  if (careerId === 'medicine') {
    const s = SPECIALTIES.find(x => was && (was === x.title || was.endsWith(`, ${inline(x.name)}`) || was === `Chief of ${inline(x.name)}`)) ?? SPECIALTIES.find(x => x.id === life.career.job?.specialty)
    if (s) return level === 0 ? `Resident, ${inline(s.name)}` : level === 1 ? s.title : level > 2 ? def.levels[level].title : `Chief of ${inline(s.name)}`
  }
  if (isCoach(careerId) || isAero(careerId) || def.payFromMajor) return jobTitle(life, careerId, level, null, 0, employer)
  return def.levels[level].title
}
/** Every seat in one line of work at one employer, bottom to top. */
export function seatsOf(life: Life, careerId: string, employer: string): Seat[] {
  const job = life.career.job
  return (chainOf(careerId)?.rungs ?? []).flatMap((r: ChainRung, i): Seat[] => {
    const id = r.c ?? careerId
    // Not every aerospace company has every step
    if (isAero(id) && !r.t && !stepAt(employerOf(employer), id, r.l)) return []
    // Basketball staffs have no step between assistant and top assistant
    if (isCoach(id) && !r.t && !coachPath(life).titles[r.l]) return []
    const lane = isCoach(careerId) ? laneOf(employer, employer === job?.employer ? job.pool : '') : isAero(careerId) ? (employerOf(employer).kind === 'gov' ? 'gov' : 'company') : 'pro'
    const title = !r.t ? titleAt(life, id, r.l, employer) : typeof r.t === 'string' ? r.t : r.t[lane]
    const level = isAero(id) && r.t ? topLevel(id, employer, r.l) : r.l
    const mid = payBand(life, id, level, life.city, careerId === 'medicine' ? job?.specialty : null, isAero(id) || isCoach(id) ? employer : undefined)[1]
    return [{ i, careerId: id, level, of: r.of, from: r.from ?? 0, title, named: !!r.t, rare: !!r.rare, over: !!r.over, ...(r.why ? { why: r.why } : {}), pay: mid * (r.pay ?? 1) }]
  })
}
const topLevel = (careerId: string, employer: string, most: number) => { for (let l = most; l > 0; l--) if (stepAt(employerOf(employer), careerId, l)) return l; return 0 }
/** Who is over a ladder without being on it, and why it is not a step you can take. */
export function outsiders(careerId: string, employer?: string): { title: string; why: string }[] {
  const lane = isAero(careerId) && employer ? (employerOf(employer).kind === 'gov' ? 'gov' : 'company') : 'company'
  const seen = new Map<string, string>()
  for (const r of chainOf(careerId)?.rungs ?? []) if (r.t && r.why) seen.set(typeof r.t === 'string' ? r.t : r.t[lane] ?? [...new Set(Object.values(r.t))].join(', ').toLowerCase().replace(/^./, x => x.toUpperCase()), r.why)
  return [...seen].map(([title, why]) => ({ title, why }))
}
/** The seats that outrank a level. */
export const seatsAbove = (life: Life, careerId: string, level: number, employer: string): Seat[] => {
  const row = rowOf(careerId, level, employer)
  return seatsOf(life, careerId, employer).filter(s => s.from <= row && s.of >= row)
}
/** The ones worth knowing by name: the closest boss, the top, and what fits in between. Seats above the ladder only fill in when the ladder runs short. */
export function mainSeats(all: Seat[]): Seat[] {
  const own = all.filter(s => !s.rare && !s.over)
  if (own.length > CHAINS.most) return [own[0], ...Array.from({ length: CHAINS.most - 2 }, (_, k) => own[Math.round(((k + 1) * (own.length - 1)) / (CHAINS.most - 1))]), own.at(-1)!]
  return own.length >= CHAINS.least ? own : [...own, ...all.filter(s => s.over).slice(0, CHAINS.least - own.length)]
}
/** The seat somebody holds, if it is one in this list. */
export const seatFor = (list: Seat[], c: Pick<Contact, 'careerId' | 'level' | 'seat'>) => list.find(s => s.careerId === c.careerId && s.level === c.level && (s.named ? c.seat === s.title : !c.seat))
/** The usual least years at a level before the next one. Never for the last. */
export function usualYears(careerId: string, level: number, employer: string): number {
  const own = (chainOf(careerId)?.usual as Record<string, number> | undefined)?.[level]
  const years = own ?? (isAero(careerId) ? stepAt(employerOf(employer), careerId, level)?.years : undefined) ?? careerById(careerId).levels[level].minYears
  return years >= 90 ? Infinity : Math.max(1, years)
}
/** The next step on somebody's own ladder. Null at the top. */
export function stepUp(life: Life, careerId: string, level: number, employer: string): number | null {
  const def = careerById(careerId)
  if (isCoach(careerId)) return nextRung(life, level, laneOf(employer))
  for (let l = level + 1; l < def.levels.length; l++) if (!isAero(careerId) || stepAt(employerOf(employer), careerId, l)) return l
  return null
}
export const leadsFrom = (careerId: string) => chainOf(careerId)?.leads ?? 2
