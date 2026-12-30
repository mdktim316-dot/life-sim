// Where a grown child of yours goes to school, picked from every school that would take them.
import { KID_COLLEGE as C, NAMES, STATE_SCHOOLS, cityById, fieldsOf, majorById } from '../data'
import type { Rng } from '../rng'
import type { Life, Person, Wealth } from '../types'
import { inline } from '../util'
import { firstName, kidsOf } from './people'

export interface Campus { name: string; state: string; tier: number; known: string[]; type: 'in_state' | 'out_state' | 'private' | 'ivy' }
const names = NAMES.schools as unknown as { medical: string[]; stateMedical: Record<string, string>; community: Record<string, string>; graduate: Record<string, { state: Record<string, string>; national: string[]; top: string[] }> }
const regionOf = (state: string) => Object.keys(C.regions).find(r => C.regions[r].includes(state))
/** Every four-year school in the game, priced from where the family lives. */
export const campuses = (home: string): Campus[] => [
  ...STATE_SCHOOLS.map(s => ({ name: s.name, state: s.state, tier: s.tier, known: s.known, type: s.state === home ? 'in_state' as const : 'out_state' as const })),
  ...C.private.map(s => ({ ...s, type: s.tier === 4 ? 'ivy' as const : 'private' as const })),
]
/** What kind of school a name is, from a home state. */
export const campusType = (name: string, home: string) => (Object.values(names.community).includes(name) ? 'community' : campuses(home).find(c => c.name === name)?.type ?? 'in_state')
/** Everywhere the kids before this one have been, and where you went. */
const taken = (life: Life, p: Person) => kidsOf(life).filter(k => k.id !== p.id && k.kid).flatMap(k => [k.kid!.college, k.kid!.degree, k.kid!.school?.name].filter(n => !!n).map(n => ({ name: n!, who: k })))
const pronoun = (p: Person) => (p.pronoun === 'she' ? 'She' : p.pronoun === 'he' ? 'He' : 'They')

export function pickCollege(life: Life, p: Person, grade: number, wealth: Wealth, rng: Rng) {
  const smarts = p.kid!.stats.smarts
  const major = rng.weighted(C.majors.filter(m => smarts >= (m.smarts ?? 0)), m => m.odds).id
  const home = cityById(life.city).state
  const best = 1 + C.grades.filter(g => grade >= g).length
  const pool = campuses(home).filter(c => c.tier <= best)
  const siblings = taken(life, p)
  const mine = life.edu.degrees.map(d => d.schoolName)
  const near = C.near[p.trait] ?? 1
  const fields = fieldsOf(major)
  const family = pool.filter(c => mine.includes(c.name) || siblings.some(s => s.name === c.name))
  // Now and then it is where the family goes
  const follows = family.length > 0 && rng.chance(C.follow)
  const got = follows ? rng.pick(family) : rng.weighted(pool, c => {
    const place = c.state === home ? C.home * near : regionOf(c.state) === regionOf(home) ? C.region : C.far / near
    return C.tiers[best - c.tier] * place * (C.money[wealth][c.type] ?? 1) * (c.known.some(k => fields.includes(k)) ? C.known : 1) * (siblings.some(s => s.name === c.name) ? C.again : 1) * (mine.includes(c.name) ? C.alma : 1)
  })
  const sib = siblings.find(s => s.name === got.name)
  const why = mine.includes(got.name) ? 'parent' : sib ? 'sibling' : got.known.some(k => fields.includes(k)) ? 'known' : got.state === home ? 'home' : regionOf(got.state) !== regionOf(home) ? 'far' : 'plain'
  const They = pronoun(p)
  const words: Record<string, string> = { They, they: They.toLowerCase(), major: inline(majorById(major).name), school: got.name, sib: sib ? firstName(sib.who) : '' }
  return { name: got.name, type: got.type, major, why: C.why[why].replace(/\{(\w+)\}/g, (_, k: string) => words[k]) }
}

/** Every place that teaches a program, and the state it is in when we know it. */
export function gradPlaces(program: string): { name: string; state?: string; top: boolean }[] {
  const g = names.graduate[program]
  const near = Object.entries(program === 'med' ? names.stateMedical : g?.state ?? {}).map(([state, name]) => ({ name, state, top: false }))
  const far = [...(program === 'med' ? names.medical : g?.national ?? [])].map(name => ({ name, top: program === 'med' }))
  const top = (g?.top ?? []).map(name => ({ name, top: true }))
  return [...near, ...far, ...top].filter((x, i, all) => all.findIndex(y => y.name === x.name) === i)
}
export function pickGrad(life: Life, p: Person, program: string, rng: Rng): string {
  const home = cityById(life.city).state
  const siblings = taken(life, p).map(s => s.name)
  const mine = life.edu.degrees.map(d => d.schoolName)
  const pool = gradPlaces(program)
  const family = pool.filter(x => mine.includes(x.name) || siblings.includes(x.name))
  if (family.length && rng.chance(C.follow)) return rng.pick(family).name
  const [bar, up, down] = C.grad.top
  return rng.weighted(pool, x => (x.top ? (p.kid!.stats.smarts >= bar ? up : down) : 1) * (x.state === home ? C.grad.home * (C.near[p.trait] ?? 1) : 1) * (x.name === p.kid!.college ? C.grad.own : 1) * (siblings.includes(x.name) ? C.again : 1)).name
}
