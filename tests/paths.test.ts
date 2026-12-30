import { describe, expect, it } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { BUSINESSES, CAREERS, EDUCATION, EVENTS, EXAMS, GRAD_PROGRAMS, LADDERS, MAJORS, TRACKS, careerById, gradProgram } from '../src/engine/data'
import { canSit, examAhead, examScore, examStanding } from '../src/engine/careers/license'
import { aim, onPath, schoolFits } from '../src/engine/paths'
import { entryStanding, promotionStanding } from '../src/engine/standing'
import { browsable, careerName, ladder } from '../src/engine/ladder'
import { refreshOpenings } from '../src/engine/systems/career'
import { colleges, gradSchools, schoolChoices, schoolStanding, testAhead } from '../src/engine/systems/school'
import { firmValue, netWorth } from '../src/engine/util'
import { proceeds } from '../src/engine/firms'
import { playLife, type PathId } from '../sim/bots'
import { upgrade } from '../src/save/format'
import { readFileSync } from 'node:fs'
import { babySetup, grad, nextAction, worker } from './helpers'

const go = (life: Life, a: Parameters<typeof step>[1]) => { const r = step(life, a); expect(r.error).toBeUndefined(); return r.state }
const settle = (life: Life) => { while (life.pending.length) life = step(life, nextAction(life)).state; return life }
const rich = (careerId: string, over: Partial<Life['career']> = {}) => {
  const life = worker({ perf: 80 })
  const def = careerById(careerId)
  life.money.cash = def.startCost! * 3 + 50000
  life.credit = 780
  life.career.expYears = 18
  life.career.licenses = ['cpa', 'attorney', 'dentist', 'veterinarian', 'journeyman', 'master_electrician']
  for (const c of CAREERS) { life.career.exp[c.group] = 20; life.career.hard[c.group] = 15 }
  Object.assign(life.career, over)
  life.age = life.turn = 40
  return life
}

describe('the new careers', () => {
  it('covers every career on the list, each with a full ladder and a visible way in', () => {
    const want = ['big_law', 'law_firm', 'public_law', 'software', 'nursing', 'dentist', 'pharmacist', 'pilot', 'police', 'firefighter', 'military', 'sales', 'real_estate', 'chef', 'mechanical_engineer', 'civil_engineer', 'electrical_engineer', 'hardware_engineer', 'veterinarian', 'consulting']
    for (const id of want) {
      const def = careerById(id)
      expect(def.levels.length, id).toBeGreaterThanOrEqual(4)
      expect(def.levels.at(-1)!.seat, id).toBeTruthy()
      expect(ladder(newLife(babySetup(), 3), id).filter(r => r.level !== null).every(r => r.pay![1] > r.pay![0] && r.title)).toBe(true)
    }
    expect(BUSINESSES.length).toBeGreaterThanOrEqual(12)
  })
  it('tells someone with nothing what each job asks for', () => {
    const life = newLife(babySetup(), 3)
    life.age = life.turn = 18
    for (const def of CAREERS) for (const e of def.entries) {
      const s = entryStanding(life, def, e.level)
      expect(s.needs.length, def.id).toBeGreaterThan(0)
      for (const n of s.needs) expect(`${n.label} ${n.need} ${n.have}`).not.toMatch(/undefined|NaN|_/)
    }
  })
})

describe('schools that lead somewhere', () => {
  const programs = GRAD_PROGRAMS.filter(p => p.goal)
  it('stay one line in the Education menu until you choose them', () => {
    const life = grad()
    expect(aim(life)).toBeNull()
    for (const p of programs) expect(schoolFits(life, p.id), p.id).toBe(false)
    expect(schoolChoices(life).some(c => c.school.programId === 'law')).toBe(false)
    expect(testAhead(life)).toBeNull()
    expect(onPath(life, 'law')).toBe(false)
    const next = go(life, { t: 'path', value: 'law' })
    expect(aim(next)!.id).toBe('law')
    expect(testAhead(next)!.test).toBe('lsat')
    expect(schoolChoices(next).filter(c => c.school.programId === 'law')).toHaveLength(3)
    expect(aim(go(next, { t: 'path', value: null }))).toBeNull()
  })
  it('gives every program three real schools, with the state one cheapest', () => {
    for (const city of ['chicago', 'dallas', 'denver', 'indianapolis', 'wichita', 'new_york', 'oklahoma_city', 'toledo', 'charlotte', 'san_francisco']) {
      const life = newLife(babySetup({ city }), 4)
      const all = gradSchools(life)
      for (const p of programs) {
        const mine = all.filter(c => c.programId === p.id)
        expect(mine.length, `${city} ${p.id}`).toBe(3)
        expect(new Set(mine.map(c => c.name)).size).toBe(3)
        expect(mine.every(c => c.name && c.cost > 0)).toBe(true)
      }
    }
    expect(gradSchools(newLife(babySetup({ city: 'indianapolis' }), 4)).filter(c => ['law', 'mba'].includes(c.programId))[0].name).toBe('Indiana University')
    expect(colleges(newLife(babySetup(), 4)).length).toBeGreaterThan(3)
  })
  it('takes the LSAT, gets into law school, graduates and passes the bar by studying hard', () => {
    let life = grad()
    life = go(go(life, { t: 'path', value: 'law' }), { t: 'studyTest', value: 'lsat' })
    life = settle(step(life, { t: 'age' }).state)
    expect(life.edu.tests.lsat.best).toBeGreaterThanOrEqual(gradProgram('law')!.needs.test!)
    const school = gradSchools(life).find(c => c.programId === 'law')!
    expect(schoolStanding(life, school).status).toBe('ready')
    life = settle(go(go(life, { t: 'applyCollege', id: school.id }), { t: 'enroll', id: school.id }))
    expect(life.edu.current!.programId).toBe('law')
    expect(examAhead(life)!.id).toBe('bar')
    life = go(life, { t: 'study', value: 'hard' })
    for (let i = 0; i < 3; i++) life = settle(step(life, { t: 'age' }).state)
    expect(life.edu.degrees.at(-1)!.schoolType).toBe('law')
    expect(life.career.licenses).toContain('attorney')
    expect(life.log.some(e => e.text.includes('You passed the bar'))).toBe(true)
  })
  it('lets a nurse start straight from high school and keep a job meanwhile', () => {
    let life = grad()
    life.edu.degrees = []
    life.edu.level = 'hs'
    life.edu.credits = 0
    life = go(life, { t: 'path', value: 'nursing' })
    const school = gradSchools(life).find(c => c.programId === 'nursing')!
    life = settle(go(go(life, { t: 'applyCollege', id: school.id }), { t: 'enroll', id: school.id }))
    expect(life.edu.current!.level).toBe('associate')
    for (let i = 0; i < 2; i++) life = settle(step(go(life, { t: 'study', value: 'hard' }), { t: 'age' }).state)
    expect(life.edu.level).toBe('associate')
    expect(life.career.licenses).toContain('nurse')
  })
  it('does not count a flight certificate as a college degree', () => {
    let life = grad()
    life.edu.degrees = []
    life.edu.level = 'hs'
    life = go(life, { t: 'path', value: 'flight' })
    const school = gradSchools(life).find(c => c.programId === 'flight')!
    life = settle(go(go(life, { t: 'applyCollege', id: school.id }), { t: 'enroll', id: school.id }))
    life = settle(step(go(life, { t: 'study', value: 'hard' }), { t: 'age' }).state)
    expect(life.edu.level).toBe('hs')
    expect(life.career.licenses).toContain('commercial_pilot')
    expect(life.money.loans.some(l => l.kind === 'private' && l.balance > 40000)).toBe(true)
  })
})

describe('license exams', () => {
  it('can always be passed sooner or later, and never stay hidden', () => {
    for (const e of EXAMS) {
      const life = worker({ perf: 78 })
      life.stats.smarts = 62
      if (e.when?.track) { life.career.track = e.when.track[0]; life.career.trackYears = { ...e.when.trackYears }; life.career.job!.careerId = 'public_audit' }
      else if (e.when) { life.career.exp = { engineering: 4 }; life.edu.degrees[0].major = 'civil_engineering' }
      else life.edu.degrees.push({ level: 'professional', schoolName: 'Test', schoolType: e.after?.[0] ?? 'in_state', major: e.majors?.[0] ?? null, gpa: 3.4, age: 26 })
      if (e.id === 'np') life.career.licenses.push('nurse')
      expect(canSit(life, e), e.id).toBe(true)
      expect(examStanding(life, e).status, e.id).not.toBe('no')
      life.edu.degrees.at(-1)!.gpa = 3.8
      life.stats.smarts = 76
      expect(examStanding(life, e).status, `${e.id}, top of the class`).toBe('ready')
      life.edu.degrees.at(-1)!.gpa = 2.4
      life.stats.smarts = 40
      const first = examScore(life, e)
      life.career.tries[e.id] = 4
      expect(examScore(life, e)).toBeGreaterThan(first)
      expect(examStanding(life, e).status, `${e.id} after four tries`).not.toBe('no')
    }
  })
  it('never offers law jobs to someone who has not passed the bar', () => {
    const life = grad()
    life.edu.degrees.push({ level: 'professional', schoolName: 'Test', schoolType: 'law', major: null, gpa: 3.4, age: 26 })
    expect(entryStanding(life, careerById('law_firm'), 0).status).toBe('no')
    expect(entryStanding(life, careerById('law_firm'), 0).needs.find(n => !n.ok)!.label).toBe('Law license')
  })
})

describe('owning a business', () => {
  it('opens every one of them with your name on it, and a loan where it takes one', () => {
    for (const def of BUSINESSES) {
      const life = rich(def.id)
      expect(entryStanding(life, def, 0).status, def.id).toBe('ready')
      const cash = life.money.cash
      const next = go(life, { t: 'startCareer', careerId: def.id })
      expect(next.career.job!.careerId).toBe(def.id)
      expect(next.career.job!.employer).not.toMatch(/[{}]/)
      expect(cash - next.money.cash).toBeCloseTo(def.startCost!)
      const loan = next.money.loans.find(l => l.name === 'Business loan')
      expect(loan?.balance ?? 0).toBe(def.startLoan ?? 0)
      expect(next.career.openings.some(o => careerById(o.careerId).selfEmployed)).toBe(false)
    }
  })
  it('says no without the savings', () => {
    const life = worker()
    life.money.cash = 500
    expect(step(life, { t: 'startCareer', careerId: 'cleaning' }).error).toMatch(/[Cc]ash|[Ss]avings/)
  })
  it('is worth something after a few years, and selling it pays the bank first', () => {
    const life = go(rich('coffee_shop'), { t: 'startCareer', careerId: 'coffee_shop' })
    expect(firmValue(life)).toBe(0)
    life.career.job!.firm!.years = 5
    life.career.perf = 80
    const value = firmValue(life)
    expect(value).toBeGreaterThan(20000)
    const [cash, debt] = [life.money.cash, life.money.loans.find(l => l.name === 'Business loan')!.balance]
    const q = proceeds(life, value)
    expect(q.keep + q.debt).toBeGreaterThan(value * 0.65)
    const next = go(life, { t: 'quitJob' })
    expect(next.career.job).toBeNull()
    const left = next.money.loans.find(l => l.name === 'Business loan')?.balance ?? 0
    expect(left).toBeLessThan(debt)
    expect(next.money.cash - cash + (debt - left)).toBeCloseTo(q.keep + q.debt, 0)
    expect(netWorth(next)).toBeGreaterThan(netWorth(life) - value * 0.35)
  })
  it('sometimes fails, and leaves the loan behind', () => {
    let failed = 0
    for (let seed = 1; seed < 30; seed++) {
      let life = go({ ...rich('restaurant'), seed }, { t: 'startCareer', careerId: 'restaurant' })
      for (let i = 0; i < 6 && life.career.job?.careerId === 'restaurant'; i++) life = settle(step(go(life, { t: 'effort', value: 'low' }), { t: 'age' }).state)
      if (life.log.some(e => e.text.includes('had to close'))) { failed++; expect(life.career.history.at(-1)!.why).toBe('Closed') }
    }
    expect(failed).toBeGreaterThan(3)
    expect(failed).toBeLessThan(28)
  })
  it('shows a business ladder with a way to open one', () => {
    for (const def of BUSINESSES) expect(LADDERS[def.id].field).toBe('business')
  })
})

describe('rules of their own', () => {
  it('retires airline pilots at 65', () => {
    const life = worker({ careerId: 'pilot', level: 3, pay: 210000 })
    life.age = life.turn = 64
    const next = step(life, { t: 'age' }).state
    expect(next.career.job).toBeNull()
    expect(next.log.some(e => /65/.test(e.text))).toBe(true)
  })
  it('moves a pilot from the flight school to an airline', () => {
    const life = worker({ careerId: 'pilot', level: 0, pay: 48000, perf: 90 })
    life.career.job!.employer = 'ATP Flight School'
    life.career.licenses = ['commercial_pilot']
    life.career.exp.flying = 3
    life.career.job!.yearsAtLevel = life.career.job!.years = 3
    expect(promotionStanding(life)!.standing.status).toBe('ready')
    const next = go(life, { t: 'askPromotion' })
    expect(next.career.job!.title).toBe('Regional first officer')
    expect(next.career.job!.employer).not.toBe('ATP Flight School')
  })
  it('keeps the police and fire departments closed to someone with a record', () => {
    const life = grad()
    expect(entryStanding(life, careerById('police'), 0).status).toBe('ready')
    life.memory.flags.record = 20
    for (const id of ['police', 'firefighter']) expect(entryStanding(life, careerById(id), 0).needs.find(n => !n.ok)!.label).toBe('Clean record')
  })
  it('opens consulting and finance to an MBA', () => {
    const life = grad()
    life.edu.degrees.push({ level: 'master', schoolName: 'Test', schoolType: 'mba', major: null, gpa: 3.5, age: 28 })
    expect(entryStanding(life, careerById('consulting'), 1).status).toBe('ready')
    expect(entryStanding(life, careerById('corporate_finance'), 2).status).toBe('ready')
  })
})

describe('getting there', () => {
  it.each(['law', 'dental', 'pharmacy', 'vet', 'pilot', 'nursing', 'mba'] as PathId[])('hard work makes it: %s', path => {
    const license: Partial<Record<PathId, string>> = { law: 'attorney', dental: 'dentist', pharmacy: 'pharmacist', vet: 'veterinarian', pilot: 'commercial_pilot', nursing: 'nurse' }
    for (let i = 1; i <= 3; i++) {
      const life = playLife(path, 'saver', i * 7919, { until: 45 })
      if (life.dead) continue
      if (license[path]) expect(life.career.licenses, `seed ${i * 7919}`).toContain(license[path])
      else expect(life.edu.degrees.some(d => d.schoolType === 'mba')).toBe(true)
    }
  })
  it('lists every kind of school in Education', () => {
    for (const p of GRAD_PROGRAMS) expect(EDUCATION.some(k => k.programs.includes(p.id)), p.id).toBe(true)
  })
  it('upgrades an old save', () => {
    const old = JSON.parse(readFileSync('tests/fixtures/save-v5.json', 'utf8'))
    const life = upgrade(old.life ?? old)
    expect(life.edu.path).toBeNull()
    expect(life.edu.tests).toEqual({})
    expect(life.career.tries).toEqual({})
  })
})

describe('every kind of engineer', () => {
  const KINDS: [string, string][] = [['mechanical_engineering', 'mechanical_engineer'], ['civil_engineering', 'civil_engineer'], ['electrical_engineering', 'electrical_engineer'], ['computer_engineering', 'hardware_engineer'], ['aerospace_engineering', 'aerospace']]
  it('has a ladder of their own in the Engineering group, with their own titles', () => {
    for (const [major, id] of KINDS) {
      const def = careerById(id)
      expect(LADDERS[id].field, id).toBe('engineering')
      expect(def.entries.some(e => e.level === 0 && e.when.major?.includes(major)), id).toBe(true)
    }
    const titles = KINDS.slice(0, 4).map(([, id]) => careerById(id).levels.map(l => l.title).join())
    expect(new Set(titles).size).toBe(4)
  })
  it('has at least six problems from their own work', () => {
    for (const [, id] of KINDS.slice(0, 4)) {
      const tracks = TRACKS.filter(t => t.careers.includes(id)).map(t => t.id)
      expect(EVENTS.filter(e => e.when.career?.includes(id) || e.when.track?.some(t => tracks.includes(t))).length, id).toBeGreaterThanOrEqual(6)
      expect(EVENTS.filter(e => e.when.career?.includes(id)).length, id).toBeGreaterThanOrEqual(6)
    }
  })
  it('never sees office work or a job called your field', () => {
    const own = MAJORS.filter(m => !m.work)
    expect(own.length).toBeGreaterThanOrEqual(11)
    for (const m of own) for (let seed = 1; seed <= 6; seed++) {
      const life = worker({ seed })
      life.career.job = null
      life.career.exp = {}
      life.edu.degrees[0].major = m.id
      refreshOpenings(life)
      expect(life.career.openings.map(o => o.careerId).filter(id => ['office', 'field'].includes(id)), m.id).toEqual([])
      expect(browsable(life).some(c => c.id === 'field'), m.id).toBe(false)
    }
    // Everybody else gets a real name for the work, never "your field"
    for (const m of MAJORS.filter(m => !own.includes(m))) {
      const life = worker()
      life.edu.degrees[0].major = m.id
      expect(careerName(life, 'field')).toBe(m.work)
    }
  })
})
