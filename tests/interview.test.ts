import { describe, expect, it } from 'vitest'
import { perform, type Life } from '../src/engine'
import { INTERVIEWS as I, MAJORS } from '../src/engine/data'
import { promotionStanding } from '../src/engine/standing'
import { promote, workYear } from '../src/engine/systems/career'
import { questionOf, topicOf } from '../src/engine/systems/interview'
import { resultOf } from '../src/engine/result'
import { sit, worker } from './helpers'

/** A senior accountant with everything a manager needs. */
const senior = (seed = 1, perf = 85): Life => {
  const life = worker({ perf, seed })
  promote(life)
  life.career.job!.yearsAtLevel = 5
  life.career.hard = { accounting: 9 }
  life.career.exp = { accounting: 9 }
  if (!life.career.licenses.includes('cpa')) life.career.licenses.push('cpa')
  life.pending = []
  return life
}
const ask = (life: Life) => expect(perform(life, { t: 'askPromotion' })).toBeNull()

describe('an interview', () => {
  it('is three questions: an easy one, a harder one and one from your field', () => {
    const life = senior()
    ask(life)
    const kinds: string[] = []
    while (life.pending[0]?.kind === 'interview') {
      const card = life.pending[0]
      kinds.push(String(card.data!.q).replace(/^iv_|_\d+$/g, ''))
      expect(card.options.filter(o => o.id !== 'skip')).toHaveLength(3)
      expect(card.options.some(o => o.id === 'skip')).toBe(kinds.length === 1)
      if (kinds.length > 1) expect(card.said!.text).toMatch(/^Right\. /)
      perform(life, { t: 'choose', option: 'yes' })
    }
    expect(kinds).toEqual(['easy', 'hard', 'accounting'])
    expect(life.career.job!.level).toBe(2)
  })
  it('never takes away a promotion that was clearly earned', () => {
    for (let seed = 1; seed <= 40; seed++) for (const answer of ['a', 'skip'] as const) {
      const life = senior(seed)
      ask(life)
      sit(life, answer)
      expect(life.career.job!.level).toBe(2)
    }
  })
  it('can hold you back one year when you were right on the line, and never two', () => {
    const life = senior(3, 60)
    life.career.perf = 0
    const bar = Number(promotionStanding(life)!.standing.needs.find(n => n.label === 'Performance')!.need)
    life.career.perf = bar + 1
    ask(life)
    sit(life, 'a')
    expect(life.career.job!.level).toBe(1)
    life.turn++
    ask(life)
    sit(life, 'a')
    expect(life.career.job!.level).toBe(2)
  })
  it('pays for three right answers, in money or in time', () => {
    let money = 0, time = 0
    for (let seed = 1; seed <= 40; seed++) {
      const [plain, great] = [senior(seed), senior(seed)]
      ask(plain); sit(plain, 'a')
      ask(great); sit(great, 'yes')
      if (great.career.job!.yearsAtLevel) time++
      else if (great.career.job!.pay > plain.career.job!.pay) money++
    }
    expect(money + time).toBe(40)
    expect(Math.min(money, time)).toBeGreaterThan(5)
  })
  it('never asks the same thing twice in a life', () => {
    const life = senior()
    const seen = new Set<string>()
    for (let i = 0; i < 12; i++) {
      life.turn++
      life.career.job!.level = 1
      life.career.job!.yearsAtLevel = 5
      life.career.perf = 90
      ask(life)
      while (life.pending[0]?.kind === 'interview') {
        const q = String(life.pending[0].data!.q)
        expect(seen.has(q)).toBe(false)
        expect(questionOf(q)).toHaveLength(5)
        seen.add(q)
        perform(life, { t: 'choose', option: 'yes' })
      }
      life.pending = []
    }
    expect(seen.size).toBe(36)
  })
  it('says what came of it, with the last answer', () => {
    const life = senior()
    ask(life)
    perform(life, { t: 'choose', option: 'yes' }); perform(life, { t: 'choose', option: 'yes' })
    const before = structuredClone(life)
    perform(life, { t: 'choose', option: 'a' })
    const r = resultOf(before, life, { t: 'choose', option: 'a' })!
    expect(r.stamp).toBe('Promoted')
    expect(r.why).toMatch(/^Not quite\. The answer was: .*2 of 3 right/)
  })
  it('asks about your major when the job goes by it', () => {
    for (const m of MAJORS.filter(x => x.work)) {
      const life = worker()
      life.edu.degrees[0].major = m.id
      expect(topicOf(life, 'field')).toBe(m.id)
    }
  })
})
describe('moving up', () => {
  it('is always a real raise', () => {
    for (let seed = 1; seed <= 30; seed++) {
      const life = senior(seed, 45)
      life.career.job!.pay = 140000
      promote(life)
      expect(life.career.job!.pay).toBeGreaterThanOrEqual(140000 * (1 + I.bigFloor) - 250)
      const low = worker({ perf: 45, seed })
      low.career.job!.pay = 111000
      promote(low)
      expect(low.career.job!.pay).toBeGreaterThanOrEqual(111000 * (1 + I.floor) - 250)
    }
  })
  it('sometimes starts with the boss, and you can say no', () => {
    let offers = 0
    for (let seed = 1; seed <= 60; seed++) {
      const life = senior(seed)
      life.turn++
      workYear(life)
      const card = life.pending.find(p => p.kind === 'bossOffer')
      if (!card) continue
      offers++
      const { level, pay } = life.career.job!
      life.pending = [card]
      const other = structuredClone(life)
      perform(life, { t: 'choose', option: 'no' })
      expect(life.career.job!.level).toBe(level)
      perform(other, { t: 'choose', option: 'ask' })
      expect(other.career.job!.level).toBe(level + 1)
      expect(other.career.job!.pay).toBeGreaterThan(pay * 1.09)
    }
    expect(offers).toBeGreaterThan(12)
    expect(offers).toBeLessThan(45)
  })
  it('goes fast for the rare one, until they slow down', () => {
    const life = senior()
    life.career.job!.yearsAtLevel = 1
    life.career.hard = { accounting: 2 }
    expect(promotionStanding(life)!.standing.status).toBe('no')
    life.memory.flags.star = life.turn + 6
    expect(promotionStanding(life)!.standing.status).toBe('ready')
    life.career.effort = 'low'
    life.turn++
    workYear(life)
    expect(life.memory.flags.star).toBeUndefined()
  })
})
