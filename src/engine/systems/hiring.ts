// Ways to earn besides the openings list: a recruiter's call, a part-time job, and careers you can walk straight into.
import { suited } from '../ladder'
import { CAREERS, FORMS, LADDERS, PART_TIME, PATHS, PICKABLE, balance, careerById, cityById, type PartTime } from '../data'
import type { FormId, Hours, Life, Opening } from '../types'
import { band, bump, money, round, say, uid, withArticle } from '../util'
import { stream } from '../rng'
import { isResident } from '../cond'
import { condNeeds, entryStanding } from '../standing'
import { judge, missingLine, must, type Need, type Standing } from '../req'
import { contractLeft, makeOpening, offerCard, openAnother, openingStanding, payBand, takeJob } from './career'
import { joinOwners, nameFirm, sync } from './firm'
import { allFirms, withFirm } from '../firms'
import { partnerPut, partnerStanding } from '../forms'
import { applyFx } from './events'
import { isAero } from '../careers/aero'

// ---- Part-time jobs ----
export const partTime = (id: string | null): PartTime | null => PART_TIME.find(p => p.id === id) ?? null
export const partStanding = (life: Life, p: PartTime): Standing => {
  const needs = condNeeds(life, p.when)
  if (p.when.program) needs.push(must('College student', !!life.edu.current && p.when.program.includes(life.edu.current.programId), life.edu.current ? 'Yes' : 'No', 'This one is on campus.'))
  return judge(needs)
}
const weeks = (life: Life) => PATHS.partTime.weeks[life.edu.k12 ? 'k12' : life.edu.current ? 'college' : 'adult']
const progress = PATHS.partTime.progress
export const hourly = (life: Life, p: PartTime) => p.rate + (life.career.part === p.id ? life.career.partProgress?.extra ?? 0 : 0)
const newProgress = (life: Life, p: PartTime) => ({ employer: stream(life, `part-${p.id}`).pick(p.places), years: 0, extra: 0, from: life.age })
/** The job is over, and it goes on your record. */
export function endPart(life: Life) {
  const p = partTime(life.career.part)
  const at = life.career.partProgress
  if (p && at) (life.career.parts ??= []).push({ id: p.id, employer: at.employer, city: life.city, from: at.from ?? Math.max(0, life.age - at.years), to: life.age, pay: hourly(life, p) })
  delete life.career.partProgress
  life.career.part = null
}
/** What a part-time job pays in a year at these hours, before tax. */
export function partPay(life: Life, id: string | null = life.career.part, hours: Hours = life.edu.hours): number {
  const p = partTime(id)
  return p && hours !== 'none' ? round(hourly(life, p) * balance(life).school.jobHours[hours] * weeks(life), 50) : 0
}
export function setPart(life: Life, id: string | null, hours: Hours): string | null {
  const p = partTime(id)
  if (!p || hours === 'none') {
    const had = partTime(life.career.part)
    endPart(life)
    life.edu.hours = 'none'
    if (had) say(life, 'choice', `You gave notice at your part-time job as ${withArticle(had.title)}.`)
    return null
  }
  if (life.career.job && contractLeft(life)) return 'The military keeps you busy enough.'
  if (isResident(life)) return 'You are a resident. There are no spare hours.'
  const s = partStanding(life, p)
  if (s.status === 'no') return `${missingLine(s)}.`
  const fresh = life.career.part !== p.id
  if (fresh) endPart(life)
  life.career.part = p.id
  life.edu.hours = hours
  if (fresh) life.career.partProgress = newProgress(life, p)
  if (fresh) say(life, 'work', `You started part time as ${withArticle(p.title)} at ${life.career.partProgress!.employer}. $${p.rate.toFixed(2)} an hour.`)
  return null
}
/** What the year of part-time work does besides pay. */
export function partYear(life: Life): number {
  const p = partTime(life.career.part)
  if (!p || life.edu.hours === 'none') return 0
  const s = partStanding(life, p)
  // Aged out, graduated off campus or sold the car
  if (s.needs.some(n => !n.ok && ['Age', 'College student', 'Car'].includes(n.label))) {
    endPart(life)
    life.edu.hours = 'none'
    return 0
  }
  const job = life.career.partProgress ??= newProgress(life, p)
  job.years++
  if (job.years >= progress.years && job.extra < progress.cap && stream(life, 'part-raise').chance(progress.chance)) {
    const old = hourly(life, p)
    job.extra = Math.min(progress.cap, job.extra + progress.raise)
    say(life, 'work', progress.line.replace('{place}', job.employer).replace('{old}', '$' + old.toFixed(2)).replace('{rate}', '$' + hourly(life, p).toFixed(2)))
  }
  if (p.fx) applyFx(life, p.fx, stream(life, 'part'), {})
  bump(life, 'discipline', life.age < 22 ? 0.8 : 0.2)
  return partPay(life)
}

// A manager can recruit you into a real opening. The same credentials still apply.
export function partOffer(life: Life) {
  const { part, partProgress: job } = life.career
  if (!part || !job || job.years < progress.years || life.stats.discipline < progress.discipline || life.age < 18 ||
      life.edu.current || life.edu.k12 || life.edu.hours === 'none' || life.pending.length || isResident(life) || contractLeft(life)) return
  const rng = stream(life, 'part-offer')
  if (!rng.chance(progress.offer)) return
  const path = (progress.paths as Record<string, string>)[part]
  if (!path) return
  const def = careerById(path)
  const level = def.levels.findLastIndex((_, i) => def.entries.some(e => e.level === i) && entryStanding(life, def, i).status === 'ready')
  if (level < 0) return
  const opening = makeOpening(life, def, level, rng)
  opening.employer = job.employer
  const range = payBand(life, path, level, life.city)
  opening.pay = Math.min(range[2], round(band(range, rng.range(progress.low, 1)), 100))
  const now = (life.career.job?.pay ?? 0) + partPay(life)
  offerCard(life, opening)
  const card = life.pending.at(-1)!
  card.title = progress.title
  card.text = (life.career.job ? progress.pitch : progress.single).replace('{years}', String(job.years)).replace('{place}', job.employer)
    .replace('{job}', withArticle(opening.title)).replace('{pay}', money(opening.pay)).replace('{now}', money(now))
}

// ---- Straight in ----
/** Apprenticeships and the military take you the day you qualify, all year round. */
export function startNow(life: Life, careerId: string, keep = false, holding?: string, on: { form?: FormId; asS?: boolean; partner?: string; share?: number } = {}): string | null {
  if (!LADDERS[careerId]?.direct && !careerById(careerId).selfEmployed) return 'You have to apply for that one.'
  if (life.edu.k12) return 'Finish high school first, or leave it.'
  if (careerById(careerId).selfEmployed) {
    if (life.edu.current && life.edu.current.level !== 'associate') return 'Finish school first, or leave it.'
    if (isResident(life)) return 'Residency is a contract. Finish it first.'
  }
  const own = careerById(careerId).selfEmployed
  if (life.career.job?.careerId === careerId && !(own && keep)) return 'You already do this.'
  const left = own && keep ? 0 : contractLeft(life)
  if (left) return `You signed a four-year contract. ${left} year${left === 1 ? '' : 's'} to go.`
  const def = careerById(careerId)
  const s = entryStanding(life, def, 0)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  const had = new Set(allFirms(life).map(x => x.job.firm!.id))
  const row = FORMS.list.find(x => x.id === (on.form ?? 'llc'))
  const share = on.share ?? FORMS.split.options[0]
  if (own) {
    if (!row || !(share > 0 && share < 1)) return 'Pick a business type.'
    if (row.partner) {
      const ok = partnerStanding(life, life.people.find(p => p.id === on.partner), partnerPut(careerId, share))
      if (ok.status !== 'ready') return on.partner ? `${missingLine(ok)}.` : `${row.name} takes a partner. Pick one first.`
    }
    if (life.money.cash < def.startCost! + row.start) return `Opening costs ${money(def.startCost! + row.start)} with the paperwork. You have ${money(life.money.cash)}.`
  }
  const o = makeOpening(life, def, 0, stream(life, `start-${careerId}`))
  if (own) o.employer = nameFirm(life, o.employer, cityById(life.city).name)
  // Owning one already, or keeping your job, means this one opens next to it
  if (own && (keep || allFirms(life).length)) {
    const no = openAnother(life, o, holding)
    if (no) return no
  } else takeJob(life, o)
  const made = allFirms(life).find(x => !had.has(x.job.firm!.id))?.job.firm
  if (own && made) withFirm(life, made.id, () => {
    made.form = row!.id
    if (row!.id === 'llc' && on.asS) made.asS = true
    life.money.cash -= row!.start + (made.asS ? FORMS.sTax.start : 0)
    if (row!.partner) {
      const paid = partnerPut(careerId, share)
      joinOwners(life, made, on.partner!, share, paid)
      life.money.cash += paid
      made.open!.putIn -= paid
      made.open!.others -= paid
    }
    sync(life)
  })
  return null
}

// ---- Recruiter ----
export type Want = Extract<import('../types').Action, { t: 'recruiter' }>['want']
export function recruiterStanding(life: Life): Standing {
  const r = PATHS.recruiter
  const needs: Need[] = [must('Work experience', life.career.expYears >= r.years, `${life.career.expYears} year${life.career.expYears === 1 ? '' : 's'}`, 'Full-time work, in any field.', `${r.years} years`)]
  if (life.edu.k12 || (life.edu.current && life.edu.current.level !== 'associate')) needs.push(must('Done with school', false, 'Still a student'))
  if (life.career.training) needs.push(must('Fellowship', false, 'Still in it', undefined, 'Finished'))
  if (isResident(life)) needs.push(must('Residency', false, 'Still in it', undefined, 'Finished'))
  if (contractLeft(life)) needs.push(must('Military contract', false, `${contractLeft(life)} to go`, undefined, 'Finished'))
  return judge(needs)
}
/** One call a year. They only bring you jobs you would get. */
export function callRecruiter(life: Life, want: Want): string | null {
  const s = recruiterStanding(life)
  if (s.status !== 'ready') return `${missingLine(s)}.`
  if (life.memory.flags.recruiter === life.turn) return 'You already talked to a recruiter this year.'
  if (life.career.retired) return 'You are retired. They stopped calling.'
  life.memory.flags.recruiter = life.turn
  const cfg = PATHS.recruiter
  const rng = stream(life, 'recruiter')
  const job = life.career.job
  const out: Opening[] = []
  const ready = suited(life).filter(d => !d.selfEmployed && !d.contract).flatMap(d => [...new Set(d.entries.map(e => e.level))].filter(l => entryStanding(life, d, l).status === 'ready').map(level => ({ def: d, level })))
  // What you do now, or the last thing you did
  const line = job?.careerId ?? life.career.history.at(-1)?.careerId ?? 'retail'
  const now = job?.pay ?? life.career.history.at(-1)?.lastPay ?? 0
  const group = careerById(line).group
  const add = (def: typeof ready[number]['def'], level: number, city: string, times: [number, number]) => {
    const o = makeOpening({ ...life, city }, def, level, rng, job?.specialty ?? life.edu.specialty)
    // An aerospace opening knows its own step and city, because every company has its own
    const top = isAero(def.id) ? payBand(life, def.id, o.level, o.city, null, o.employer) : payBand(life, def.id, level, city, job?.specialty ?? life.edu.specialty)
    const base = Math.max(o.pay, def.group === group ? Math.min(now, top[2]) : 0)
    const offer: Opening = { ...o, id: uid(life, 'o'), pay: round(Math.min(base * rng.range(times[0], times[1]), top[2] * 1.12), 250), via: 'recruiter' }
    if (want === 'pay' && job && (offer.pay <= now || offer.employer === job.employer)) return
    if (openingStanding(life, offer).status === 'ready') out.push(offer)
  }
  // Nobody recruits for a pro team or the astronaut office, so the calls are about everything else
  const same = job && CAREERS.some(c => c.id === job.careerId) && !careerById(job.careerId).selfEmployed && !['partner', 'managing', 'apprentice'].includes(careerById(job.careerId).levels[job.level].special ?? '') ? { def: careerById(job.careerId), level: job.level } : null
  const near = ready.filter(x => x.def.group === group).sort((a, b) => b.def.levels[b.level].pay[1] - a.def.levels[a.level].pay[1])
  if (want === 'pay') {
    if (same) for (let i = 0; i < 2; i++) add(same.def, same.level, life.city, cfg.pay as [number, number])
    for (const x of near.slice(0, 3 - out.length)) add(x.def, x.level, life.city, cfg.pay as [number, number])
  }
  if (want === 'step') {
    const up = same && same.def.levels[same.level + 1] && (isAero(same.def.id) || entryStanding(life, same.def, same.level + 1).status !== 'no') ? [{ def: same.def, level: same.level + 1 }] : []
    for (const x of [...up, ...ready.filter(x => (payBand(life, x.def.id, x.level, life.city, life.edu.specialty)[1]) > now * cfg.step)].slice(0, 3)) add(x.def, x.level, life.city, [1, 1.05])
  }
  if (want === 'hours') {
    const calm = ready.filter(x => x.def.levels[x.level].stress < (job ? careerById(job.careerId).levels[job.level].stress + job.stressShift : 60) - 3).map(x => ({ ...x, pay: payBand(life, x.def.id, x.level, life.city, life.edu.specialty)[1] })).filter(x => x.pay > now * 0.5).sort((a, b) => b.pay - a.pay)
    for (const x of calm.slice(0, 3)) add(x.def, x.level, life.city, [cfg.hours, 1])
  }
  if (want === 'city') {
    const x = same ?? near[0]
    if (x) for (const c of rng.shuffle(PICKABLE.filter(c => c.id !== life.city && (!x.def.onlyCities || x.def.onlyCities.includes(c.id)))).slice(0, 3)) add(x.def, x.level, c.id, cfg.city as [number, number])
  }
  life.career.openings = life.career.openings.filter(o => o.via !== 'recruiter')
  if (!out.length) {
    say(life, 'work', want === 'step' ? 'A recruiter looked at your record and said to call back after a stronger year or two. Nobody would skip you ahead yet.' : want === 'hours' ? 'A recruiter told you that your hours were already about as good as they get for the pay.' : 'A recruiter took your call and had nothing for you this year.')
    return null
  }
  life.career.openings.push(...out)
  const best = [...out].sort((a, b) => b.pay - a.pay)[0]
  say(life, 'work', `A recruiter came back with ${out.length === 1 ? 'one job' : `${out.length} jobs`}. The best one pays ${money(best.pay)}${best.city !== life.city ? ` in ${cityById(best.city).name}` : ''}.`)
  return null
}
