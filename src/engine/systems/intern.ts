// Internships: a board of real ones every year, sorted by how well they fit your major, and what a summer leaves on your record.
import { AERO, HAPPEN, INTERNSHIPS as I, PICKABLE, cityById, schoolType, type InternKind } from '../data'
import { currentGpa } from '../cond'
import { atLeast, gpaText, judge, missingLine, whole, type Standing } from '../req'
import { stream, type Rng } from '../rng'
import type { Interned, Life } from '../types'
import { clamp, inline, money, say, tell, withArticle } from '../util'
import { employerName } from './career'
import { parentIn } from './folks'
import { knows } from '../standing'

export type Fit = 'best' | 'near' | 'open'
/** One line on the board. The id says all of it, so a choice survives into next year. */
export interface InternSpot { id: string; t: InternKind; company: string; city: string; pay: number; fit: Fit }
const LOCAL = ['hospital', 'school_district', 'police', 'district_attorney', 'pro_team', 'university', 'local_accounting']
const byId = (id: string) => I.list.find(x => x.id === id)
export const fitOf = (life: Life, t: InternKind): Fit | null => {
  const major = life.edu.current?.major ?? ''
  return t.majors.includes(major) ? 'best' : t.near.includes(major) ? 'near' : t.open ? 'open' : null
}
const flight = (t: InternKind) => t.pool === 'aero'
function spotFor(life: Life, t: InternKind, rng: Rng, fit: Fit): InternSpot {
  let company: string, city: string
  if (flight(t)) {
    const e = rng.pick(AERO.employers.filter(x => x.name && x.cities.length))
    city = e.cities.includes(life.city) ? life.city : rng.pick(e.cities)
    company = e.name
  } else {
    city = LOCAL.includes(t.pool) || !t.cities && rng.chance(0.55) ? life.city : t.cities?.includes(life.city) ? life.city : rng.pick(t.cities ?? PICKABLE.map(c => c.id))
    company = employerName(t.pool, city, rng)
  }
  const pay = t.pay[1] ? Math.round((t.pay[0] + (t.pay[1] - t.pay[0]) * rng.next()) * 2) / 2 : 0
  return { id: [t.id, company, city, pay].join('|'), t, company, city, pay, fit }
}
/** Read a line back from its id. Null for the plain kinds older saves aimed for. */
export function spotOf(life: Life, id: string): InternSpot | null {
  const [tid, company, city, pay] = id.split('|')
  const t = byId(tid)
  return t && company ? { id, t, company, city, pay: Number(pay), fit: fitOf(life, t) ?? 'near' } : null
}
/** This year's board. It changes every year, and no two students see the same one. */
export function internBoard(life: Life): Record<Fit, InternSpot[]> {
  const rng = stream(life, `interns_${life.edu.current?.major ?? 'none'}`)
  const out: Record<Fit, InternSpot[]> = { best: [], near: [], open: [] }
  const done = new Set((life.edu.interned ?? []).map(x => `${x.id}|${x.company}`))
  const add = (t: InternKind, fit: Fit) => {
    const spot = spotFor(life, t, rng, fit)
    if (!done.has(`${t.id}|${spot.company}`) && !out[fit].some(x => x.t === t && x.company === spot.company)) out[fit].push(spot)
  }
  for (const fit of ['best', 'near', 'open'] as const) {
    const list = rng.shuffle(I.list.filter(t => fitOf(life, t) === fit))
    // Every kind that fits shows once, then a second company for the first few
    for (const t of list.slice(0, fit === 'best' ? 99 : I[fit])) add(t, fit)
    for (const t of list) if (fit === 'best' && out.best.length < I.best) add(t, fit)
  }
  return out
}
/** The GPA and the network one asks of you. */
function asks(life: Life, t: InternKind): [number, number] {
  const elite = life.edu.current ? schoolType(life.edu.current.programId)?.tuning.elite ?? 0 : 0
  return [t.gpa, Math.max(0, Math.round(t.network - (parentFor(life, t) ? HAPPEN.help.network : 0) - (t.kind === 'banking' ? elite * 24 : 0)))]
}
const parentFor = (life: Life, t: InternKind) => t.helps.slice(0, 2).map(id => parentIn(life, id)).find(Boolean)
/** What one asks for. A famous school opens the banks a little wider. */
export function spotStanding(life: Life, t: InternKind, gpa = currentGpa(life)): Standing {
  const kin = parentFor(life, t)
  const [, network] = asks(life, t)
  return judge([atLeast('GPA', t.gpa, gpa, t.kind === 'banking' ? 0.1 : flight(t) ? 0.12 : 0.3, gpaText, 'Study Harder.'),
    atLeast('Network', network, life.edu.network, t.kind === 'banking' || flight(t) ? 8 : 12, whole, flight(t) ? 'A rocket team, Design/Build/Fly or a lab gets you there.' : 'A career club or debate gets you there fast. Better-known schools help too.'), ...(kin ? [knows(kin)] : [])])
}
/** The real odds, and how far past what they ask you are, so two sure things still have an order. Below zero is how far short. */
export function chanceAt(life: Life, t: InternKind): { odds: number; room: number } {
  const s = spotStanding(life, t)
  const [gpa, net] = asks(life, t)
  return { odds: s.odds, room: Math.min(currentGpa(life) - gpa, (life.edu.network - net) / 25) }
}
const rank = { ready: 0, close: 1, no: 2 }
/** The likeliest first, then the best paid. */
const likely = (life: Life, list: InternSpot[]) => [...list].sort((a, b) => rank[spotStanding(life, a.t).status] - rank[spotStanding(life, b.t).status] || b.pay - a.pay)
/** The one you are aiming for. If you never picked, it is the best one that would take you. */
export function internPick(life: Life): InternSpot | null {
  const mine = spotOf(life, life.edu.internTarget)
  if (mine && !(life.edu.interned ?? []).some(x => x.id === mine.t.id && x.company === mine.company)) return mine
  const board = internBoard(life)
  const all = [...likely(life, board.best), ...likely(life, board.near), ...likely(life, board.open)]
  const kind = mine?.t.kind ?? life.edu.internTarget
  const same = all.filter(s => s.t.kind === kind)
  // Out of school for a year or two of the same thing: the most likely one
  return (kind !== 'field' && same[0]) || all.find(s => s.t.kind !== 'coop' && spotStanding(life, s.t).status === 'ready') || all.find(s => s.t.kind !== 'coop') || null
}
export const internStanding = (life: Life, target = life.edu.internTarget, gpa = currentGpa(life)): Standing => {
  const t = byId(target.split('|')[0]) ?? (target === life.edu.internTarget ? internPick(life)?.t : undefined) ?? I.list.find(x => x.kind === target) ?? I.list[0]
  return spotStanding(life, t, gpa)
}
export function setIntern(life: Life, value: string): string | null {
  if (value.includes('|') && !Object.values(internBoard(life)).flat().some(s => s.id === value)) return 'That one is not on the board this year.'
  life.edu.internTarget = value
  return null
}
const fill = (s: string, words: Record<string, string>) => s.replace(/\{(\w+)\}/g, (_, k) => words[k] ?? '')
/** The summer itself. Meet what it asks for and it is yours. */
export function intern(life: Life, gpa: number) {
  const { edu } = life
  const spot = internPick(life)
  if (!spot) return
  const { t, company, city } = spot
  const s = spotStanding(life, t, gpa)
  const words = { title: withArticle(t.title), company, city: cityById(city).name, weeks: String(t.weeks), hourly: `$${spot.pay.toFixed(2)}` }
  if (s.status === 'no' || !stream(life, 'intern').chance(s.odds)) return say(life, 'info', fill(I.say.none, { ...words, missing: missingLine(s) }))
  const kinds = t.kind === 'aerospace' || t.kind === 'coop' ? ['aerospace', 'field', ...(t.kind === 'coop' ? ['coop'] : [])] : [t.kind]
  const again = edu.internships.includes(t.kind)
  for (const k of kinds) if (!edu.internships.includes(k)) edu.internships.push(k)
  ;(edu.interned ??= []).push({ id: t.id, kind: t.kind, title: t.title, company, city, age: life.age, pay: spot.pay })
  edu.network = clamp(edu.network + (again ? I.again : I.network), 0, 100)
  const kept = spot.pay * t.hours * t.weeks * I.keep
  life.money.cash += kept
  edu.internTarget = t.kind
  if (t.kind === 'coop') {
    // Two semesters of real work in the middle of school, and one more year until you graduate
    life.memory.flags.aero_hands = (life.memory.flags.aero_hands ?? 0) + 1
    life.career.exp.aerospace = (life.career.exp.aerospace ?? 0) + 1
    if (edu.current) edu.current.credits = Math.max(60, edu.current.credits - 30)
  }
  tell(life, 2, 'good', `${fill(kept ? I.say.got : I.say.free, { ...words, kept: money(kept) })}${t.kind === 'coop' ? ' You graduate a year later, and it counts as a year of experience.' : ''}`)
}
/** A summer that points straight at this job. */
export const helpedBy = (life: Life, careerId: string): Interned | undefined => [...(life.edu.interned ?? [])].reverse().find(x => byId(x.id)?.helps.includes(careerId))
export const internLine = (id: string) => byId(id)?.did
export const internLabel = (life: Life, id: string) => { const s = spotOf(life, id); return s ? `the ${inline(s.t.title)} job at ${s.company}` : null }
