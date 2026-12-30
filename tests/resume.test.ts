import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { SAVE_VERSION, newLife, perform, step, type Life } from '../src/engine'
import { MAJORS, RESUME } from '../src/engine/data'
import { resume } from '../src/engine/resume'
import { internBoard, internPick, spotStanding } from '../src/engine/systems/intern'
import { internWays, sortBy } from '../src/ui/sorts'
import { makeOpening, takeJob, refreshOpenings } from '../src/engine/systems/career'
import { setPart } from '../src/engine/systems/hiring'
import { careerById } from '../src/engine/data'
import { stream } from '../src/engine/rng'
import { unpack } from '../src/save/format'
import { babySetup, grad, nextAction, worker } from './helpers'

/** A sophomore in a four-year college with this major. */
function student(major: string, seed = 9): Life {
  const life = newLife(babySetup(), seed)
  Object.assign(life, { age: 20, turn: 20, pending: [] })
  life.edu.k12 = null
  life.edu.level = 'some'
  life.edu.current = { ...grad().edu.current, programId: 'in_state', schoolName: 'Purdue University', level: 'bachelor', major, credits: 60, gpaSum: 7.2, gpaYears: 2, yearlyCost: 20000, familyShare: 20000 } as Life['edu']['current']
  life.edu.network = 80
  return life
}
describe('the internship board', () => {
  it('is about your major, and says who, where and for how much', () => {
    const boards = MAJORS.map(m => internBoard(student(m.id)))
    for (const [i, b] of boards.entries()) {
      expect(b.best.length, MAJORS[i].id).toBeGreaterThanOrEqual(2)
      expect(b.open.length).toBeGreaterThan(2)
      for (const s of Object.values(b).flat()) {
        expect(s.company).toBeTruthy()
        expect(s.city).toBeTruthy()
        expect(s.pay > 0 || s.t.id === 'student').toBe(true)
      }
      for (const s of b.best) expect(s.t.majors).toContain(MAJORS[i].id)
    }
    const names = (n: number) => boards[n].best.map(s => s.t.title).join()
    expect(new Set(boards.map((_, i) => names(i))).size).toBeGreaterThan(MAJORS.length * 0.7)
  })
  it('sorts by chance or by pay', () => {
    const life = student('finance')
    const all = Object.values(internBoard(life)).flat()
    const pay = sortBy(all, internWays(life).pay).map(s => s.pay)
    expect(pay).toEqual([...pay].sort((a, b) => b - a))
    const status = sortBy(all, internWays(life).chance).map(s => ['ready', 'close', 'no'].indexOf(spotStanding(life, s.t).status))
    expect(status).toEqual([...status].sort((a, b) => a - b))
  })
  it('gives you the one you picked when you meet what it asks', () => {
    const life = student('accounting')
    const want = internBoard(life).best.find(s => spotStanding(life, s.t).status === 'ready')!
    expect(perform(life, { t: 'internTarget', value: want.id })).toBeNull()
    expect(internPick(life)!.id).toBe(want.id)
    expect(perform(life, { t: 'internTarget', value: 'audit|Nobody|chicago|90' })).toMatch(/not on the board/)
    let l = step(life, { t: 'age' }).state
    if (l.pending.length) l = step(l, nextAction(l)).state
    expect(l.edu.interned?.[0]).toMatchObject({ company: want.company, city: want.city, title: want.t.title })
    expect(l.edu.internships).toContain(want.t.kind)
  })
  it('pays off when you apply for the job it points at', () => {
    let more = 0, called = 0
    for (let seed = 1; seed <= 60; seed++) {
      const [plain, helped] = [grad({}, seed), grad({}, seed)]
      plain.edu.internships = helped.edu.internships = ['accounting']
      helped.edu.interned = [{ id: 'audit', kind: 'accounting', title: 'Audit intern', company: 'Deloitte', city: 'chicago', age: 20, pay: 28 }]
      const a = makeOpening(plain, careerById('public_audit'), 0, stream(plain, 'x')), b = makeOpening(helped, careerById('public_audit'), 0, stream(helped, 'x'))
      if (b.pay > a.pay) more++
      if (b.employer === 'Deloitte') called++
    }
    expect(more).toBeGreaterThan(30)
    expect(called).toBeGreaterThan(12)
  })
})
describe('the resume', () => {
  it('lists every job, internship and part-time job, newest first', () => {
    const life = grad()
    life.edu.interned = [{ id: 'tax', kind: 'accounting', title: 'Tax intern', company: 'RSM', city: 'dallas', age: 20, pay: 26 }]
    life.edu.internships = ['accounting']
    expect(setPart(life, 'barista', 'few')).toBeNull()
    life.age += 1
    refreshOpenings(life)
    takeJob(life, makeOpening(life, careerById('public_tax'), 0, stream(life, 'x')))
    life.age += 3
    takeJob(life, makeOpening(life, careerById('industry_accounting'), 1, stream(life, 'x')))
    const r = resume(life)
    expect(r.work.map(e => e.kind)).toEqual(['job', 'job', 'part', 'intern'])
    expect(r.work[0].to).toBeNull()
    for (const e of r.work) {
      expect(e.company).toBeTruthy()
      expect(e.city).toBeTruthy()
      expect(e.pay).toMatch(/\$/)
      expect(e.line!.length).toBeGreaterThan(10)
    }
    expect(r.school[0].name).toBe(life.edu.degrees[0].schoolName)
  })
  it('is honest about an old internship, and finds the company when the log still has it', () => {
    const life = worker()
    life.edu.internships = ['accounting', 'field']
    life.log.push({ age: 20, kind: 'good', text: 'You landed a summer internship at Deloitte and kept $5,400 of the pay.' })
    const [b, a] = resume(life).work.filter(e => e.kind === 'intern')
    expect(a.company).toBe('Deloitte')
    expect(b.company).toBe('')
    expect(b.line).toBe(RESUME.old.intern)
  })
  it('draws for every kind of life, even an old one and a baby', () => {
    expect(resume(newLife(babySetup(), 3)).work).toEqual([])
    for (let v = 1; v <= SAVE_VERSION; v++) {
      const old = unpack(readFileSync(new URL(`./fixtures/save-v${v}.json`, import.meta.url), 'utf8'))
      const r = resume(old)
      expect(r.name).toContain(old.last)
      expect(r.work.length).toBeGreaterThanOrEqual(old.career.history.length)
    }
  })
})
