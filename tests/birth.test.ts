import { describe, expect, it } from 'vitest'
import { newLife, perform, type Life, type Study, type Wealth } from '../src/engine'
import { CITIES, PICKABLE, TIERS } from '../src/engine/data'
import { colleges, costQuote, gradeTarget, highSchoolGpa, schoolStanding } from '../src/engine/systems/school'
import { freeHours } from '../src/engine/systems/time'
import { playLife, WEALTHS } from '../sim/bots'
import { babySetup } from './helpers'

/** Ages up with one study habit, answering cards with the last open option. */
function grow(to: number, study: Study, over: Parameters<typeof babySetup>[0] = {}, seed = 4): Life {
  const life = newLife(babySetup(over), seed)
  while (life.age < to && !life.dead) {
    while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.filter(o => !o.disabled).pop()!.id })
    perform(life, { t: 'study', value: study })
    perform(life, { t: 'age' })
  }
  return life
}

describe('being born', () => {
  it('starts at zero: no age, no money, no loans, no car, no job', () => {
    for (const wealth of WEALTHS) {
      const life = newLife(babySetup({ wealth }), 3)
      expect([life.age, life.money.cash, life.money.loans.length, life.garage.length, life.career.job]).toEqual([0, 0, 0, 0, null])
    }
  })
  it('takes every main stat from 0 to 100, all of them maxed if you want', () => {
    const life = newLife(babySetup({ stats: { happiness: 100, health: 100, smarts: 100, looks: 100 } }), 3)
    expect([life.stats.happiness, life.stats.health, life.stats.smarts, life.stats.looks]).toEqual([100, 100, 100, 100])
    expect(newLife(babySetup({ stats: { happiness: 0, health: 0, smarts: 0, looks: 0 } }), 3).stats.smarts).toBe(0)
  })
  it('offers twelve cities, two or more at each cost level, and dearer levels really cost more', () => {
    expect(PICKABLE).toHaveLength(12)
    const avg = TIERS.map(t => PICKABLE.filter(c => c.level === t)).map(l => { expect(l.length).toBeGreaterThan(1); return l.reduce((a, c) => a + c.index, 0) / l.length })
    for (let i = 1; i < avg.length; i++) expect(avg[i]).toBeGreaterThan(avg[i - 1])
    expect(CITIES.length).toBeGreaterThan(30) // older saves still live in the rest
  })
})

describe('school', () => {
  it('rewards effort more than smarts', () => {
    const dull = grow(17, 'hard', { stats: { happiness: 60, health: 70, smarts: 10, looks: 50 } })
    const bright = grow(17, 'coast', { stats: { happiness: 60, health: 70, smarts: 75, looks: 50 } })
    expect(highSchoolGpa(dull)).toBeGreaterThan(3.5)
    expect(highSchoolGpa(dull)).toBeGreaterThan(highSchoolGpa(bright))
  })
  it('shows the effect of each choice right away', () => {
    const life = grow(15, 'coast')
    expect(gradeTarget(life, { study: 'hard' })).toBeGreaterThan(gradeTarget(life, { study: 'coast' }))
    expect(gradeTarget(life, { study: 'coast' })).toBeGreaterThan(gradeTarget(life, { study: 'slack' }))
    expect(freeHours(life, { study: 'hard' })).toBeLessThan(freeHours(life, { study: 'slack' }))
  })
  it('keeps your choice until you change it', () => {
    const life = newLife(babySetup(), 6)
    while (life.age < 12) { life.pending = []; perform(life, { t: 'age' }) }
    life.pending = []
    expect(perform(life, { t: 'study', value: 'hard' })).toBeFalsy()
    for (let i = 0; i < 3; i++) { life.pending = []; perform(life, { t: 'age' }) }
    expect(life.edu.study).toBe('hard')
  })
  it('lets everyone in who meets the requirements, at every school', () => {
    for (let seed = 1; seed <= 25; seed++) {
      const life = grow(17, 'hard', {}, seed)
      if (life.dead || life.age < 17) continue
      while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.filter(o => !o.disabled).pop()!.id })
      life.edu.sat = 1500
      life.edu.clubYears = 4
      for (const c of colleges(life)) {
        const s = schoolStanding(life, c)
        if (s.status !== 'ready') continue
        expect(perform(life, { t: 'applyCollege', id: c.id })).toBeNull()
        expect(life.edu.offers.some(o => o.id === c.id), c.name).toBe(true)
      }
    }
  })
  it('says what is missing when you fall short', () => {
    const life = grow(17, 'slack')
    while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.filter(o => !o.disabled).pop()!.id })
    const ivy = colleges(life).find(c => c.programId === 'ivy')!
    expect(perform(life, { t: 'applyCollege', id: ivy.id })).toMatch(/GPA 3\.\d\d needed, you have \d\.\d\d/)
  })
  it('costs a poor kid less than a rich one at the same school, and only borrows when needed', () => {
    const bill = (wealth: Wealth) => {
      const life = grow(17, 'hard', { wealth })
      return costQuote(life, 'ivy')
    }
    expect(bill('poor').yearly).toBeLessThan(bill('rich').yearly * 0.4)
    expect(bill('rich').you).toBeLessThan(bill('middle').you)
  })
})

describe('the first car', () => {
  const card = (wealth: Wealth, study: Study) => {
    const life = newLife(babySetup({ wealth }), 11)
    while (life.age < 16 && !life.dead) {
      life.pending = []
      life.wealth = wealth // a parent's new job can change this, and that is not what is being tested
      perform(life, { t: 'study', value: study })
      perform(life, { t: 'age' })
    }
    return life.pending.find(p => p.kind === 'firstcar')!
  }
  it('is never a gift for a poor kid and always an offer for a good kid with rich parents', () => {
    expect(card('poor', 'hard').options.some(o => o.id === 'hand' || o.id === 'fund')).toBe(false)
    expect(card('rich', 'hard').options.some(o => o.id === 'hand')).toBe(true)
  })
})

describe('choosing doctor and studying hard', () => {
  it('works every time unless you die first, for any family and any smarts', () => {
    for (const wealth of WEALTHS) for (const smarts of [0, 50, 100]) for (let i = 1; i <= 4; i++) {
      const life = playLife('medicine', 'saver', i * 7919 + smarts, { wealth, stats: { smarts } })
      if (!life.career.licenses.includes('physician')) expect(life.age, `${wealth}, smarts ${smarts}, seed ${i}`).toBeLessThan(40)
    }
  })
  it('reaches plastic surgery for anyone who keeps at it', () => {
    for (const smarts of [0, 60]) for (let i = 1; i <= 5; i++) {
      const life = playLife('medicine', 'saver', i * 104729, { wealth: 'working', stats: { smarts }, specialty: 'plastic' })
      if (life.age >= 45) expect(life.edu.specialty).toBe('plastic')
    }
  })
})
