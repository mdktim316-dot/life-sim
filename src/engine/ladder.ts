// A career from the first step to the last, with where you stand on every rung. The screen only draws what this returns.
import { APPRENTICE, CAREERS, FIELDS, LADDERS, SPECIALTIES, careerById, type CareerDef } from './data'
import type { Life } from './types'
import { collegeDegree, meets } from './cond'
import { bestLevel, condNeeds, entryStanding, promotionStanding } from './standing'
import { judge, type Standing } from './req'
import { jobTitle, payBand } from './systems/career'
import { inline } from './util'

export type RungState = 'done' | 'here' | 'next' | 'open' | 'ahead'
export interface Rung {
  key: string; title: string; state: RungState; years: string; level: number | null
  pay: [number, number] | null
  /** What it takes to be promoted into this rung, as plain lines */
  rules: string[]
  /** Your live checklist, on the next rung only */
  standing: Standing | null
  /** Ways to be hired straight into this rung from outside */
  outside: Standing[]
}
export interface Branch { from: string; to: string; field: string; careerId: string; why: string; standing: Standing }

const span = (lo: number, hi?: number) => (lo >= 90 ? 'As long as you like' : `${lo} to ${hi ?? lo + 2} years`)
/** Every career you can look up. The catch-all one only shows once you have a degree for it to follow. */
export const browsable = (life: Life): CareerDef[] => CAREERS.filter(c => c.id !== 'field' || !!collegeDegree(life) || !!life.edu.current?.major)
export const fieldOf = (careerId: string) => FIELDS.find(f => f.id === LADDERS[careerId].field)!

export function ladder(life: Life, careerId: string): Rung[] {
  const def = careerById(careerId)
  const info = LADDERS[careerId]
  const job = life.career.job?.careerId === careerId ? life.career.job : null
  const best = bestLevel(life, def)
  const start = job ? job.level + 1 : best.standing.status === 'ready' ? best.level : -1
  const rungs: Rung[] = []
  for (const [i, b] of (info.before ?? []).entries()) {
    const done = !!job || start >= 0 || meets(life, b.done)
    const here = !done && meets(life, b.here)
    rungs.push({ key: `b${i}`, title: b.title, state: done ? 'done' : here ? 'here' : 'ahead', years: `${b.years} year${b.years === 1 ? '' : 's'}`, level: null, pay: null, rules: [], standing: null, outside: [] })
  }
  const push = (r: Partial<Rung> & Pick<Rung, 'key' | 'title' | 'state' | 'years'>) => rungs.push({ level: null, pay: null, rules: [], standing: null, outside: [], ...r })
  for (const [i, lv] of def.levels.entries()) {
    const state: RungState = job ? (i < job.level ? 'done' : i === job.level ? 'here' : i === job.level + 1 ? 'next' : 'ahead') : i === start ? 'open' : i < start ? 'done' : 'ahead'
    if (lv.special === 'resident' && info.stages) {
      const years = SPECIALTIES.map(s => s.years)
      for (const [n, title] of info.stages.entries()) {
        const at = job && job.level === i ? stageOf(job.years, SPECIALTIES.find(s => s.id === job.specialty)?.years ?? 3) : -1
        push({ key: `s${n}`, title, level: i, pay: payOf(life, def, i), years: n === 0 ? 'First year' : n === 1 ? `The middle of a ${Math.min(...years)} to ${Math.max(...years)} year program` : 'Last year', state: at < 0 ? state : n < at ? 'done' : n === at ? 'here' : n === at + 1 ? 'next' : 'ahead' })
      }
      continue
    }
    const prev = def.levels[i - 1]
    const rules: string[] = []
    if (prev && prev.special !== 'resident') {
      if (prev.special === 'apprentice') rules.push(`${APPRENTICE.years} years as an apprentice`)
      else {
        rules.push(`${prev.minYears} year${prev.minYears === 1 ? '' : 's'} as ${inline(jobTitle(life, careerId, i - 1, job?.specialty))}`)
        rules.push(`Performance of ${prev.ready ?? 60}`)
      }
    }
    if (prev?.special === 'resident') rules.push('Finish residency')
    for (const n of condNeeds(life, lv.needs ?? {})) rules.push(n.need === 'Yes' ? n.label : `${n.label}: ${n.need}`)
    if (lv.seat) rules.push(lv.seat.replace(/\.$/, ''))
    const up = job && i === job.level + 1 ? promotionStanding(life) : null
    push({
      key: `l${i}`, title: jobTitle(life, careerId, i, job?.specialty ?? life.edu.specialty), level: i, state, pay: payOf(life, def, i), years: lv.special === 'apprentice' ? `${APPRENTICE.years} years` : span(lv.minYears, lv.maxYears), rules,
      standing: up?.standing ?? null, outside: def.entries.filter(e => e.level === i).map(e => judge(condNeeds(life, e.when))),
    })
  }
  // Nobody hired yet and nothing open: the next thing is the first rung you have not reached
  if (!job && start < 0 && !rungs.some(r => r.state === 'here')) {
    const first = rungs.find(r => r.state !== 'done')
    if (first) first.state = 'next'
  } else if (!job && rungs.some(r => r.state === 'here')) {
    const first = rungs[rungs.findIndex(r => r.state === 'here') + 1]
    if (first) first.state = 'next'
  }
  return rungs
}
/** Intern in the first year, chief in the last, resident in between. */
export const stageOf = (years: number, total: number) => (years < 1 ? 0 : years >= total - 1 ? 2 : 1)

function payOf(life: Life, def: CareerDef, level: number): [number, number] {
  const lv = def.levels[level]
  if (lv.special === 'specialtyPay' && !life.edu.specialty) {
    const all = SPECIALTIES.map(s => payBand(life, def.id, level, life.city, s.id))
    return [Math.min(...all.map(p => p[0])), Math.max(...all.map(p => p[2]))]
  }
  const p = payBand(life, def.id, level, life.city, life.edu.specialty)
  return [p[0] * (1 + (lv.bonus?.[0] ?? 0)), p[2] * (1 + (lv.bonus?.[1] ?? 0))]
}
/** Other ladders people move to from this one, and whether you could make the move today. */
export function branches(life: Life, careerId: string): Branch[] {
  return (LADDERS[careerId].branches ?? []).map(b => {
    const to = careerById(b.to)
    return { from: jobTitle(life, careerId, b.from), to: jobTitle(life, b.to, b.level), field: to.name, careerId: b.to, why: b.why, standing: entryStanding(life, to, b.level) }
  })
}
