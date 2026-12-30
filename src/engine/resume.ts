// Everything that belongs on one page: school, work, licenses and honors. It only reads the life.
import { INTERNSHIPS, LICENSES, RESUME, careerById, cityById, majorById, programName } from './data'
import { fullTitle } from './systems/tracks'
import { partTime, partPay } from './systems/hiring'
import type { Life } from './types'
import { money } from './util'
import { employerOf, isAero, stepsOf } from './careers/aero'

export interface Entry { kind: 'job' | 'part' | 'intern'; title: string; company: string; city?: string; from: number; to: number | null; pay?: string; line?: string; why?: string }
export interface Resume { name: string; title: string; city: string; school: { name: string; what: string; note: string }[]; work: Entry[]; honors: { name: string; note?: string }[] }

const place = (id?: string) => (id ? cityById(id).name : undefined)
/** The first half of a ladder, then the second. */
function lineFor(careerId: string, title: string, level?: number, company?: string): string | undefined {
  const lines = (RESUME.jobs as Record<string, string[]>)[careerId]
  if (!lines) return (RESUME.extra as Record<string, string>)[careerId]
  const levels = isAero(careerId) && company ? stepsOf(employerOf(company), careerId) : careerById(careerId).levels
  const at = level ?? Math.max(0, careerById(careerId).levels.findIndex(l => title.includes(l.title)))
  return at >= Math.max(1, Math.ceil(levels.filter(l => !('summit' in l)).length / 2)) ? lines[1] ?? lines[0] : lines[0]
}
const hourly = (n: number) => `$${n.toFixed(2)} an hour`
const internTitle: Record<string, string> = { field: 'Internship', open: 'Internship', accounting: 'Accounting internship', finance: 'Finance internship', banking: 'Banking internship', teaching: 'Student teaching', aerospace: 'Aerospace internship', coop: 'Aerospace co-op' }

/** Internships with a company, then older ones. The log usually still says where those were. */
function interned(life: Life): Entry[] {
  const known = life.edu.interned ?? []
  const out: Entry[] = known.map(x => ({ kind: 'intern', title: x.title, company: x.company, city: place(x.city), from: x.age, to: x.age, ...(x.pay ? { pay: hourly(x.pay) } : {}), line: INTERNSHIPS.list.find(t => t.id === x.id)?.did }))
  const kinds = new Set(known.flatMap(x => (x.kind === 'aerospace' || x.kind === 'coop' ? ['aerospace', 'field', x.kind] : [x.kind])))
  const said = life.log.flatMap(e => {
    const m = /^You (?:landed a summer internship|did a co-op|student-taught for a semester) at (.+?)(?: in ([A-Z][\w. ]+?))?(?: and kept|: a year|\.)/.exec(e.text)
    return m ? [{ age: e.age, company: m[1], city: m[2] }] : []
  })
  // An aerospace summer also counted as one in your field, so that pair is one line
  const old = life.edu.internships.filter(k => !kinds.has(k) && !(k === 'field' && life.edu.internships.includes('aerospace')))
  return [...out, ...old.map((k, i): Entry => {
    const at = said[i]
    const age = at?.age ?? life.edu.degrees.find(d => d.level === 'bachelor')?.age ?? life.age
    return { kind: 'intern', title: internTitle[k] ?? 'Internship', company: at?.company ?? '', ...(at?.city ? { city: at.city } : {}), from: age, to: age, ...(at ? {} : { line: RESUME.old.intern }) }
  })]
}
function parts(life: Life): Entry[] {
  const { career } = life
  const line = (id: string) => (RESUME.parts as Record<string, string>)[id]
  const out: Entry[] = (career.parts ?? []).map(p => ({ kind: 'part', title: partTime(p.id)?.title ?? 'Part-time job', company: p.employer, city: place(p.city), from: p.from, to: p.to, pay: hourly(p.pay), line: line(p.id) }))
  const now = partTime(career.part)
  if (now && career.partProgress) out.push({ kind: 'part', title: now.title, company: career.partProgress.employer, city: place(life.city), from: career.partProgress.from ?? Math.max(0, life.age - career.partProgress.years), to: null, pay: hourly(partPay(life) ? now.rate + career.partProgress.extra : now.rate), line: line(now.id) })
  return out
}
export function resume(life: Life): Resume {
  const { career, edu } = life
  const job = career.job
  const work: Entry[] = career.history.map(h => ({ kind: 'job', title: h.title, company: h.employer, city: place(h.city), from: h.from, to: h.to, pay: `${money(h.lastPay)} a year`, line: lineFor(h.careerId, h.title, h.level, h.employer), why: h.why }))
  if (job) work.push({ kind: 'job', title: fullTitle(life), company: job.employer, city: place(life.city), from: job.startAge, to: null, pay: `${money(job.pay)} a year`, line: lineFor(job.careerId, job.title, job.level, job.employer) })
  work.push(...parts(life), ...interned(life))
  // Newest first: what you still do, then by the year it ended, then by the year it started
  work.sort((a, b) => (b.to ?? 999) - (a.to ?? 999) || Number(b.kind === 'job') - Number(a.kind === 'job') || b.from - a.from)
  const school = [...edu.degrees].reverse().map(d => ({ name: d.schoolName, what: d.major ? majorById(d.major).name : programName(d.schoolType), note: `${d.gpa.toFixed(2)} GPA, age ${d.age}` }))
  if (edu.current) school.unshift({ name: edu.current.schoolName, what: edu.current.major ? majorById(edu.current.major).name : programName(edu.current.programId), note: 'In school now' })
  if (edu.level !== 'none') school.push({ name: edu.level === 'ged' ? 'GED' : 'High school', what: edu.level === 'ged' ? 'High school equivalency' : 'Diploma', note: edu.hsGpa ? `${edu.hsGpa.toFixed(2)} GPA` : '' })
  const honors = [...career.licenses.map(l => ({ name: LICENSES[l], note: 'License' })), ...life.tally.bestDeal.filter(w => HONOR.test(w.text)).sort((a, b) => b.size - a.size).map(w => ({ name: w.text }))]
  return {
    name: `${life.first} ${life.last}`, title: job ? `${fullTitle(life)}, ${job.employer}` : career.retired ? 'Retired' : edu.current ? `Student, ${edu.current.schoolName}` : edu.k12 ? 'Student' : 'Looking for work', city: cityById(life.city).name,
    school, work, honors: honors.filter((h, i) => honors.findIndex(x => x.name === h.name) === i),
  }
}
/** Wins that belong on a resume. A house, a car and a wedding do not. */
const HONOR = /^(Voted into|Won |Drafted by|Picked to be an astronaut|Went to space|Graduated from test pilot|Put on the fast track|Matched in|Made partner|Played \d|Elected|Coach of the Year)|MVP|Player of the Year|Coach of the Year/
