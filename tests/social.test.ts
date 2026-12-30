import { describe, expect, it } from 'vitest'
import { CROWDS, EVENTS, SOCIAL, clubById } from '../src/engine/data'
import { newLife, perform, randomSetup, type Life } from '../src/engine'
import { crowdOf, popParts, popTarget, roomieOf } from '../src/engine/systems/social'
import { colleges, gradeTarget } from '../src/engine/systems/school'
import { campusYear } from '../src/engine/cond'
import { nextStep, partOf } from '../src/ui/school'

/** Live to an age, always taking the first answer that is open. */
const to = (life: Life, age: number) => {
  for (let guard = 0; life.age < age && !life.dead && guard < 400; guard++) {
    const card = life.pending[0]
    if (card) perform(life, { t: 'choose', option: card.options.find(o => !o.disabled)!.id })
    else perform(life, { t: 'age' })
  }
  while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id })
  return life
}
const kid = (seed: number, age: number) => to(newLife(randomSetup(seed), seed), age)

describe('the social side of school', () => {
  it('starts in middle school and says what moves it', () => {
    const young = kid(11, 8)
    expect(young.edu.pop).toBe(0)
    expect(nextStep(young)).toBeNull()
    const life = kid(11, 13)
    expect(life.edu.pop).toBeGreaterThan(5)
    expect(SOCIAL.pop.base + popParts(life).reduce((a, x) => a + x.by, 0)).toBeCloseTo(popTarget(life), 5)
  })
  it('lets you sit anywhere you meet the ask, and tells you what is missing', () => {
    const life = kid(12, 15)
    life.edu.pop = 30
    expect(perform(life, { t: 'crowd', value: 'popular' })).toMatch(/60 needed/)
    life.edu.pop = 66
    expect(perform(life, { t: 'crowd', value: 'popular' })).toBeNull()
    expect(crowdOf(life)!.id).toBe('popular')
    expect(partOf(life)).toContain('The popular table')
    expect(perform(life, { t: 'crowd', value: 'library' })).toMatch(/not at your school/)
  })
  it('makes your crowd show up in your grades and your popularity', () => {
    const life = kid(13, 15)
    const [grades, pop] = [gradeTarget(life), popTarget(life)]
    perform(life, { t: 'crowd', value: 'lot' })
    expect(gradeTarget(life)).toBeLessThan(grades)
    expect(popTarget(life)).toBeGreaterThan(pop)
  })
  it('asks for popularity before student government and greek life', () => {
    const life = kid(14, 15)
    const { needs } = clubById('council')
    life.edu.pop = needs!.pop![0] - 1
    expect(perform(life, { t: 'club', value: 'council' })).toMatch(/Popularity/)
    life.edu.pop = needs!.pop![0]
    expect(perform(life, { t: 'club', value: 'council' })).toBeNull()
  })
  it('moves with what you do this year, once each', () => {
    const life = kid(15, 14)
    life.edu.pop = 40
    expect(perform(life, { t: 'do', id: 's_newkid' })).toBeNull()
    expect(life.edu.pop).toBe(44)
    expect(perform(life, { t: 'do', id: 's_newkid' })).toMatch(/already/)
  })
  it('gives you a roommate and professors in college, and lets go of both after', () => {
    let found = 0
    for (let seed = 1; seed < 40 && found < 3; seed++) {
      const life = kid(seed, 18)
      if (life.edu.k12) continue
      life.edu.hsGpa = 4
      life.edu.sat = 1500
      life.edu.clubYears = 5
      const seat = 'in_state'
      const c = colleges(life).find(x => x.programId === seat)!
      if (perform(life, { t: 'applyCollege', id: c.id }) || perform(life, { t: 'enroll', id: c.id })) continue
      found++
      expect(campusYear(life)).toBe(1)
      life.housing === 'campus' && expect(roomieOf(life)).not.toBeNull()
      const before = life.edu.prof
      while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id })
      perform(life, { t: 'do', id: 'c_office' })
      expect(life.edu.prof).toBeGreaterThan(before)
      perform(life, { t: 'leaveSchool' })
      expect([life.edu.pop, life.edu.mate, life.edu.crowd]).toEqual([0, null, null])
    }
    expect(found).toBeGreaterThan(0)
  })
  it('never puts romance in a school moment for a minor, and always leaves one open door', () => {
    const list = EVENTS.filter(e => e.topic === 'school')
    expect(list.length).toBeGreaterThanOrEqual(40)
    for (const e of list) {
      expect(!!e.when.stage || !!e.when.campus, e.id).toBe(true)
      if (e.choices) expect(e.choices.some(c => c.cost === undefined && !c.when), e.id).toBe(true)
      if (e.when.stage) expect(JSON.stringify(e), e.id).not.toMatch(/\b(kiss|girlfriend|boyfriend|crush|beer|drunk)\b/i)
    }
  })
  it('has a place to land in every kind of school', () => {
    for (const where of ['middle', 'high', 'college']) expect(CROWDS.filter(c => c.where.includes(where) && c.start).length).toBe(1)
  })
})
