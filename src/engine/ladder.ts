// A career from the first step to the last, with where you stand on every rung. The screen only draws what this returns.
import { AERO, APPRENTICE, CAREERS, FIELDS, FIRMS, LADDERS, SPECIALTIES, careerById, majorById, type AeroEmployer, type CareerDef } from './data'
import type { Life } from './types'
import { collegeDegree, isAero, meets } from './cond'
import { aeroStanding, employerOf, landAt, ruleRow, stepsOf, worthOfRow } from './careers/aero'
import { LANES, coachStep, coachPath, isCoach, laneNow, rowFor, spotStanding, tierOfTeam } from './careers/coach'
import { bestLevel, condNeeds, entryStanding, promotionStanding } from './standing'
import { judge, type Standing } from './req'
import { jobTitle, payBand } from './systems/career'
import { inline } from './util'
import { firmPayAt, kindOf, placesFor } from './firms'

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
  /** Pay with no top to it */
  open?: boolean
}
export interface Branch { from: string; to: string; field: string; careerId: string; why: string; standing: Standing }

const span = (lo: number, hi?: number) => (lo >= 90 ? 'As long as you like' : `${lo} to ${hi ?? lo + 2} years`)
/** Every career you can look up. The catch-all one only shows for a major that has no career of its own. */
export const browsable = (life: Life): CareerDef[] => CAREERS.filter(c => c.id !== 'field' || ownField(life))
const studied = (life: Life) => collegeDegree(life)?.major ?? life.edu.current?.major ?? undefined
/** Majors with a career of their own never see the catch-all one. It keeps anybody who already works in it. */
const ownField = (life: Life) => life.career.job?.careerId === 'field' || !!careerById('field').entries[0].when.major!.includes(studied(life) ?? '')
/** What goes on the job board. Somebody whose degree leads to a career is not shown desk jobs, unless that has been their work. */
export const suited = (life: Life): CareerDef[] => {
  const major = collegeDegree(life)?.major
  const trained = !!major && !careerById('field').entries[0].when.major!.includes(major)
  return browsable(life).filter(c => c.id !== 'office' || !trained || !!life.career.exp.office)
}
/** What a career is called for you. The catch-all one goes by what you studied. */
export const careerName = (life: Life, id: string) => (id === 'field' && studied(life) && majorById(studied(life)!).work) || careerById(id).name
export const fieldOf = (careerId: string) => FIELDS.find(f => f.id === LADDERS[careerId].field)!

/** at is the aerospace company whose ladder you are looking at. Your own is the one you see without asking. */
export function ladder(life: Life, careerId: string, at?: AeroEmployer): Rung[] {
  const def = careerById(careerId)
  const info = LADDERS[careerId]
  const job = life.career.job?.careerId === careerId ? life.career.job : null
  const best = bestLevel(life, def)
  if (isCoach(careerId)) return coachRungs(life, job, best)
  const start = job ? job.level + 1 : best.standing.status === 'ready' ? best.level : -1
  const rungs: Rung[] = []
  for (const [i, b] of (info.before ?? []).entries()) {
    const done = !!job || start >= 0 || meets(life, b.done)
    const here = !done && meets(life, b.here)
    rungs.push({ key: `b${i}`, title: b.title, state: done ? 'done' : here ? 'here' : 'ahead', years: `${b.years} year${b.years === 1 ? '' : 's'}`, level: null, pay: null, rules: [], standing: null, outside: [] })
  }
  if (def.selfEmployed) return [...rungs, ...ownerRungs(life, def)]
  const e = isAero(careerId) ? at ?? (job ? employerOf(job.employer) : undefined) : undefined
  if (e) return [...rungs, ...aeroRungs(life, def, e, job && employerOf(job.employer) === e ? job : null, best)]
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
/** An aerospace company's own steps, its own usual years and its own pay. */
function aeroRungs(life: Life, def: CareerDef, e: AeroEmployer, job: Life['career']['job'], best: ReturnType<typeof bestLevel>): Rung[] {
  const all = stepsOf(e, def.id)
  const name = job?.employer ?? (e.name || AERO.startups[0])
  const fit = !job && (life.career.job?.careerId === def.id || best.standing.status === 'ready') ? all.findLast(s => aeroStanding(life, { careerId: def.id, level: s.level, employer: name }).status === 'ready') : undefined
  const at = job ? all.findIndex(s => s.level === job.level) : fit ? all.indexOf(fit) : -1
  const title = (i: number) => (job && i === at ? job.title : [all[i].title].flat().join(' or '))
  return all.map((s, i): Rung => {
    const prev = all[i - 1]
    const next = job ? i === at + 1 : at < 0 && i === 0
    const row = payBand(life, def.id, s.level, life.city, null, name)
    const needs = condNeeds(life, def.levels[ruleRow(e, def.id, s.level)].needs ?? {})
    return {
      key: `l${s.level}`, title: title(i), level: s.level, pay: [row[0], row[2]], years: s.years >= 90 ? 'As long as you like' : s.years === 1 ? 'About a year' : `About ${s.years} years`,
      state: at >= 0 && i < at ? 'done' : i === at ? (job ? 'here' : 'open') : next ? 'next' : 'ahead',
      rules: prev ? [`${prev.years} year${prev.years === 1 ? '' : 's'} as ${inline(title(i - 1))}`, `Performance of ${def.levels[ruleRow(e, def.id, prev.level)].ready ?? 60}`, ...needs.map(n => (n.need === 'Yes' ? n.label : `${n.label}: ${n.need}`))] : [],
      standing: job && next ? promotionStanding(life)?.standing ?? null : null, outside: [],
    }
  })
}
/** A coach climbs by position, and the same rung pays very differently in a high school and in the pros. */
function coachRungs(life: Life, job: Life['career']['job'], best: ReturnType<typeof bestLevel>): Rung[] {
  const lane = laneNow(life)
  const tier = job && lane === 'college' ? tierOfTeam(life, job.employer) : 3
  const start = !job && best.standing.status === 'ready' ? best.level : -1
  const next = job ? coachStep(life)?.level ?? 99 : start < 0 ? 0 : 99
  const show = coachPath(life).titles.flatMap((title, level) => (title ? [{ title, level }] : []))
  const ready = !!job || start >= 0
  const playing = !ready && !!life.sport.team
  const first: Rung = { key: 'b0', title: 'Player', state: ready ? 'done' : playing ? 'here' : 'ahead', years: 'High school, college or pro', level: null, pay: null, rules: [], standing: null, outside: [] }
  return [first, ...show.map(({ title, level }): Rung => {
    const all = LANES.map(l => rowFor(life, l, level))
    const row = job ? rowFor(life, lane, level, tier) : [Math.min(...all.map(r => r[0])), 0, Math.max(...all.map(r => r[2]))]
    const s = spotStanding(life, { lane: job ? lane : 'hs', tier, level })
    return {
      key: `l${level}`, title, level, pay: [row[0], row[2]], years: level === 4 ? 'As long as you win' : 'About 2 to 6 years',
      state: job ? (level < job.level ? 'done' : level === job.level ? 'here' : level === next ? 'next' : 'ahead') : level === start ? 'open' : level < start ? 'done' : level === next ? 'next' : 'ahead',
      rules: s.needs.filter(n => n.label !== 'Played the game').map(n => (n.need === 'Yes' ? n.label : `${n.label}: ${n.need}`)), standing: job && level === next ? promotionStanding(life)?.standing ?? null : null, outside: [],
    }
  })]
}
/** An owner climbs by getting bigger, and there is no last step. */
function ownerRungs(life: Life, def: CareerDef): Rung[] {
  const kind = kindOf(def.id)
  const firm = life.career.job?.firm?.careerId === def.id ? life.career.job.firm : null
  const mine = firm ? (firm.places >= FIRMS.national ? def.levels.length : life.career.job!.level) : -1
  const size = (level: number) => (level < def.levels.length ? placesFor(def, level) : FIRMS.national)
  return [...def.levels.map(l => l.title), kind.national].map((title, i, all) => {
    const [from, to] = [size(i), i + 1 < all.length ? size(i + 1) - 1 : null]
    const rules = i ? [`${from} ${kind.places}, opened as fast as you can pay for them`] : []
    const pay = i < def.levels.length ? payOf(life, def, i) : (firmPayAt(def, from).slice(0, 2) as [number, number])
    const state: RungState = firm ? (i < mine ? 'done' : i === mine ? 'here' : i === mine + 1 ? 'next' : 'ahead') : i ? 'ahead' : entryStanding(life, def, 0).status === 'ready' ? 'open' : 'next'
    return {
      key: `l${i}`, title, level: Math.min(i, def.levels.length - 1), state, pay, rules, standing: null, years: to === null ? `${from} ${kind.places} or more` : to === from ? `${from} ${from === 1 ? kind.place : kind.places}` : `${from} to ${to} ${kind.places}`,
      outside: def.entries.filter(e => e.level === i).map(e => judge(condNeeds(life, e.when))), ...(to === null ? { open: true } : {}),
    }
  })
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
export function branches(life: Life, careerId: string, at?: AeroEmployer): Branch[] {
  // At an aerospace company the way across starts and ends on that company's own steps
  const own = (id: string, level: number) => jobTitle(life, id, at && isAero(id) ? landAt(at, id, worthOfRow(id, level)).level : level, null, 0, at && (at.name || AERO.startups[0]))
  return (LADDERS[careerId].branches ?? []).map(b => {
    const to = careerById(b.to)
    return { from: own(careerId, b.from), to: own(b.to, b.level), field: to.name, careerId: b.to, why: b.why, standing: entryStanding(life, to, b.level) }
  })
}
