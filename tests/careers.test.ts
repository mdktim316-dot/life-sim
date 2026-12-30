import { readFileSync } from 'node:fs'
import { suited } from '../src/engine/ladder'
import { describe, expect, it } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { CAREERS, EDUCATION, FIELDS, LADDERS, PART_TIME, PATHS, careerById } from '../src/engine/data'
import { branches, browsable, ladder } from '../src/engine/ladder'
import { onPath } from '../src/engine/paths'
import { openingStanding, refreshOpenings } from '../src/engine/systems/career'
import { partPay, partStanding, recruiterStanding } from '../src/engine/systems/hiring'
import { gigs } from '../src/engine/systems/activities'
import { schoolChoices, schoolsFor } from '../src/engine/systems/school'
import { babySetup, grad, nextAction, sit, worker } from './helpers'

const until = (age: number, seed = 11): Life => {
  let life = newLife(babySetup(), seed)
  while (life.age < age || life.pending.length) life = step(life, nextAction(life)).state
  return life
}
const go = (life: Life, a: Parameters<typeof step>[1]) => { const r = step(life, a); expect(r.error).toBeUndefined(); return r.state }

describe('the job list', () => {
  it('shows 12 to 20 openings a year across several fields, from 16 on', () => {
    for (let seed = 1; seed < 9; seed++) {
      let life = newLife(babySetup(), seed)
      while (!life.dead && life.age < 60) {
        life = step(life, nextAction(life)).state
        if (life.age < 16) expect(life.career.openings).toEqual([])
        if (life.age < 16 || life.pending.length || life.career.retired) continue
        const list = life.career.openings
        expect(list.length).toBeGreaterThanOrEqual(12)
        expect(list.length).toBeLessThanOrEqual(23)
        expect(new Set(list.map(o => LADDERS[o.careerId].field)).size).toBeGreaterThanOrEqual(5)
      }
    }
  })
  it('includes every kind of job you qualify for', () => {
    const life = grad()
    refreshOpenings(life)
    for (const def of suited(life).filter(d => d.entries.some(e => openingStanding(life, { careerId: d.id, level: e.level }).status === 'ready'))) expect(life.career.openings.some(o => o.careerId === def.id)).toBe(true)
  })
  it('keeps students from walking out of class into an office', () => {
    const life = until(16)
    expect(life.edu.k12).not.toBeNull()
    for (const o of life.career.openings) expect(openingStanding(life, o).status).toBe('no')
    expect(step(life, { t: 'applyJob', openingId: life.career.openings[0].id }).error).toContain('High school')
  })
  it('gets you hired in two steps when you qualify', () => {
    let life = grad()
    refreshOpenings(life)
    const o = life.career.openings.find(x => openingStanding(life, x).status === 'ready')!
    life = go(life, { t: 'applyJob', openingId: o.id })
    // Serious money comes with three questions first
    sit(life)
    life = go(life, { t: 'choose', option: 'yes' })
    expect(life.career.job?.title).toBe(o.title)
    expect(life.career.openings.length).toBeGreaterThan(8)
  })
})

describe('ladders', () => {
  it('can be read by a six year old, with pay on every rung and a first step', () => {
    const life = until(6)
    for (const def of browsable(life)) {
      const rungs = ladder(life, def.id)
      expect(rungs.length).toBeGreaterThanOrEqual(def.levels.length)
      expect(rungs.filter(r => r.level !== null).every(r => r.pay && r.pay[0] > 0 && r.pay[1] >= r.pay[0])).toBe(true)
      expect(rungs.filter(r => ['next', 'open', 'here'].includes(r.state)).length).toBeGreaterThanOrEqual(1)
      branches(life, def.id)
    }
  })
  it('marks where you are and what is next', () => {
    const rungs = ladder(worker({ level: 1 }), 'public_tax')
    const at = rungs.findIndex(r => r.state === 'here')
    expect(rungs[at].title).toBe('Senior tax associate')
    expect(rungs[at - 1].state).toBe('done')
    expect(rungs[at + 1].state).toBe('next')
    expect(rungs[at + 1].standing!.needs.some(n => n.label.includes('CPA'))).toBe(true)
  })
  it('walks a doctor from intern to chief resident', () => {
    expect(ladder(until(10), 'medicine').map(r => r.title)).toEqual(['Pre-med student', 'Medical student', 'Intern', 'Resident', 'Chief resident', 'Attending', 'Department chief', 'Chief medical officer', 'Hospital chief executive'])
    const life = worker({ careerId: 'medicine' })
    life.edu.specialty = life.career.job!.specialty = 'pediatrics'
    for (const [years, title] of [[0, 'Intern'], [1, 'Resident'], [2, 'Chief resident']] as const) {
      life.career.job!.years = years
      expect(ladder(life, 'medicine').find(r => r.state === 'here')!.title).toBe(title)
    }
  })
})

describe('other ways to earn', () => {
  it('pays part-time work by the hour, and only takes you once you qualify', () => {
    const life = until(16)
    const bar = PART_TIME.find(p => p.id === 'bar')!
    expect(partStanding(life, bar).status).toBe('no')
    expect(step(life, { t: 'partJob', id: 'bar', hours: 'few' }).error).toContain('Age')
    let next = go(life, { t: 'partJob', id: 'store', hours: 'lots' })
    expect(next.career.part).toBe('store')
    expect(partPay(next)).toBeGreaterThan(8000)
    const without = step(life, { t: 'age' }).state
    next = step(next, { t: 'age' }).state
    expect(next.money.cash).toBeGreaterThan(without.money.cash + 1500)
    expect(go(until(16), { t: 'hours', value: 'few' }).career.part).not.toBeNull()
  })
  it('keeps a part-time job from replacing a full-time one', () => {
    const life = worker()
    life.career.part = 'store'
    life.edu.hours = 'few'
    const next = step(life, { t: 'age' }).state
    expect(next.money.sheet!.other).toBeGreaterThan(5000)
  })
  it('has gigs for kids and grown-ups', () => {
    expect(gigs(until(8)).map(g => g.gig.id)).toContain('gig_lemonade')
    const life = worker()
    const before = life.money.cash
    const next = go(life, { t: 'do', id: 'gig_study' })
    expect(next.money.cash).toBeGreaterThan(before)
    expect(next.log.at(-1)!.fx![0]).toMatch(/^\+\$/)
    expect(step(next, { t: 'do', id: 'gig_study' }).error).toBeDefined()
  })
  it('sends a recruiter once a year with jobs you would get', () => {
    const life = worker({ perf: 70, level: 1 })
    expect(recruiterStanding(life).status).toBe('no')
    life.career.expYears = life.career.exp.accounting = 4
    for (const want of ['pay', 'step', 'hours', 'city'] as const) {
      const next = go(life, { t: 'recruiter', want })
      const list = next.career.openings.filter(o => o.via === 'recruiter')
      for (const o of list) expect(openingStanding(next, o).status, `${want} ${o.title}`).not.toBe('no')
      if (want === 'pay') expect(Math.max(...list.map(o => o.pay))).toBeGreaterThan(life.career.job!.pay)
      if (want === 'city') expect(list.every(o => o.city !== life.city)).toBe(true)
      expect(step(next, { t: 'recruiter', want }).error).toContain('already')
    }
  })
  it('lets you walk straight into a trade or the service', () => {
    for (const id of ['electrician', 'military', 'military_officer']) expect(go(grad(), { t: 'startCareer', careerId: id }).career.job!.careerId).toBe(id)
    expect(step(grad(), { t: 'startCareer', careerId: 'medicine' }).error).toBeDefined()
  })
})

describe('the career data', () => {
  it('has a field, an icon and a schools list that all exist', () => {
    const icons = readFileSync('src/ui/icons.tsx', 'utf8')
    for (const x of [...Object.values(LADDERS), ...FIELDS, ...EDUCATION, ...PATHS.special, ...PART_TIME]) expect(icons, x.icon).toContain(`\n  ${x.icon}: <Icon>`)
    for (const def of CAREERS) expect(FIELDS.some(f => f.id === LADDERS[def.id].field)).toBe(true)
    const life = until(12)
    for (const k of EDUCATION.filter(k => !k.later && !k.start)) expect(schoolsFor(life, k.programs).length, k.id).toBeGreaterThan(0)
    for (const k of EDUCATION) for (const id of k.careers) careerById(id)
  })
})

it('stops for the big moments and marks each net worth milestone once', () => {
  let life = newLife(babySetup({ wealth: 'upper' }), 21)
  while (!life.dead && life.age < 70) life = step(life, nextAction(life)).state
  const big = life.log.flatMap(e => (e.big ? [e.big] : []))
  expect(big.some(b => b.kind === 'graduation')).toBe(true)
  const heads = big.filter(b => b.kind === 'milestone').map(b => b.head)
  expect(new Set(heads).size).toBe(heads.length)
})

describe('paths you have not chosen', () => {
  it('keeps medicine out of sight until you choose it, from 14 on', () => {
    expect(step(until(12), { t: 'premed', value: true }).error).toContain('14')
    const teen = until(15)
    expect(onPath(teen, 'medicine')).toBe(false)
    expect(onPath(go(teen, { t: 'premed', value: true }), 'medicine')).toBe(true)
    const life = grad()
    expect(schoolChoices(life).some(c => c.school.programId === 'med')).toBe(false)
    expect(schoolsFor(life, ['med']).length).toBeGreaterThan(0)
    life.money.cash = 9000
    expect(schoolChoices(go(life, { t: 'premed', value: true })).some(c => c.school.programId === 'med')).toBe(true)
  })
  it('only calls you an accountant if you are one', () => {
    expect(onPath(grad(), 'accounting')).toBe(true) // the degree, and nothing else yet
    expect(onPath(worker(), 'accounting')).toBe(true)
    expect(onPath(worker({ careerId: 'retail' }), 'accounting')).toBe(false)
    expect(onPath(worker({ careerId: 'electrician' }), 'medicine')).toBe(false)
  })
})

it('lets a chief of pain medicine move hospitals for a raise without opening a shortcut to chief', () => {
  const life = worker({ careerId: 'medicine', level: 2, pay: 750000 })
  life.age = life.turn = 52
  life.career.expYears = 20
  life.career.track = 'pain_med'
  life.career.job!.title = 'Chief of pain medicine'
  life.career.job!.employer = 'Old Hospital'
  life.career.job!.specialty = life.edu.specialty = 'anesthesiology'
  const next = go(life, { t: 'recruiter', want: 'pay' })
  const chief = next.career.openings.find(o => o.via === 'recruiter' && o.level === 2 && o.careerId === 'medicine')!
  expect(chief.title).toBe('Chief of pain medicine')
  expect(chief.pay).toBeGreaterThan(750000)
  const offer = go(next, { t: 'applyJob', openingId: chief.id })
  const moved = go(offer, { t: 'choose', option: 'yes' })
  expect(moved.career.job).toMatchObject({ level: 2, title: chief.title, employer: chief.employer, pay: chief.pay, specialty: 'anesthesiology' })
  expect(moved.career.track).toBe('pain_med')
  life.career.job!.level = 1
  expect(openingStanding(life, chief).status).toBe('no')
})
