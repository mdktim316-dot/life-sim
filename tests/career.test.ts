import { describe, expect, it } from 'vitest'
import { CAREERS, SPECIALTIES } from '../src/engine/data'
import { payBand, promote, workYear } from '../src/engine/systems/career'
import { matchOdds } from '../src/engine/careers/medicine'
import { cpaOdds, cpaYear } from '../src/engine/careers/accounting'
import { worker } from './helpers'

const years = (setup: Parameters<typeof worker>[0], n: number) => {
  let ups = 0
  let out = 0
  for (let seed = 1; seed <= n; seed++) {
    const life = worker({ ...setup, seed })
    life.turn = 4
    life.career.job!.yearsAtLevel = 3
    life.career.job!.years = 3
    const level = life.career.job!.level
    workYear(life)
    if (!life.career.job) out++
    else if (life.career.job.level > level) ups++
  }
  return { ups: ups / n, out: out / n }
}

describe('promotions', () => {
  it('raises pay and resets the clock', () => {
    const life = worker({ pay: 80000 })
    life.career.job!.yearsAtLevel = 3
    promote(life)
    expect(life.career.job!.level).toBe(1)
    expect(life.career.job!.pay).toBeGreaterThanOrEqual(84000)
    expect(life.career.job!.yearsAtLevel).toBe(0)
  })
  it('come far more often to strong performers', () => {
    const strong = years({ perf: 85 }, 400)
    const weak = years({ perf: 25 }, 400)
    expect(strong.ups).toBeGreaterThan(weak.ups * 1.8)
  })
  it('never happen before the minimum years at a level', () => {
    for (let seed = 1; seed < 80; seed++) {
      const life = worker({ perf: 95, seed })
      workYear(life)
      if (life.career.job) expect(life.career.job.level).toBe(0)
    }
  })
  it('stop at tax manager without a CPA', () => {
    for (let seed = 1; seed < 120; seed++) {
      const life = worker({ perf: 95, level: 1, seed })
      life.career.job!.yearsAtLevel = 6
      workYear(life)
      if (life.career.job) expect(life.career.job.level).toBe(1)
    }
  })
  it('stop at the top of the ladder', () => {
    const life = worker({ careerId: 'retail', level: 4, pay: 100000 })
    promote(life)
    expect(life.career.job!.level).toBe(4)
  })
})

describe('pay', () => {
  it('has rising ranges as you climb each ladder', () => {
    const life = worker()
    for (const c of CAREERS) for (let i = 1; i < c.levels.length; i++) {
      if (c.id === 'medicine' && i === 1) continue
      expect(payBand(life, c.id, i, 'chicago', 'family')[2], `${c.id} level ${i}`).toBeGreaterThan(payBand(life, c.id, i - 1, 'chicago', 'family')[2])
    }
  })
  it('gives smaller raises near the top of the range', () => {
    const gain = (pay: number) => {
      let total = 0
      for (let seed = 1; seed <= 200; seed++) {
        const life = worker({ pay, perf: 60, seed })
        workYear(life)
        if (life.career.job) total += life.career.job.pay / pay - 1
      }
      return total
    }
    expect(gain(66000)).toBeGreaterThan(gain(94000) * 1.5)
  })
  it('lays people off much more in a recession', () => {
    const lost = (phase: 'normal' | 'recession') => {
      let n = 0
      for (let seed = 1; seed <= 800; seed++) {
        const life = worker({ careerId: 'corporate_finance', pay: 85000, seed })
        life.world.phase = phase
        workYear(life)
        if (!life.career.job) n++
      }
      return n
    }
    expect(lost('recession')).toBeGreaterThan(lost('normal') * 1.8)
  })
})

describe('medicine', () => {
  it('gets harder to match into as the pay goes up', () => {
    const life = worker()
    for (const boards of [235, 249, 262]) {
      life.edu.boards = boards
      life.edu.network = 45
      const odds = [...SPECIALTIES].sort((a, b) => a.pay - b.pay).map(s => matchOdds(life, s.id))
      for (let i = 1; i < odds.length; i++) expect(odds[i]).toBeLessThanOrEqual(odds[i - 1]) // easy fields can tie at the 99% cap
      expect(odds[4]).toBeLessThan(odds[0] - 0.05)
    }
  })
})

describe('the CPA exam', () => {
  it('gets easier with study and harder when you take on too many sections', () => {
    const life = worker()
    expect(cpaOdds(life, 'FAR', 'all_in', 1)).toBeGreaterThan(cpaOdds(life, 'FAR', 'light', 1))
    expect(cpaOdds(life, 'FAR', 'light', 4)).toBeLessThan(cpaOdds(life, 'FAR', 'light', 1))
    expect(cpaOdds(life, 'TCP', 'steady', 1)).toBeGreaterThan(cpaOdds(life, 'FAR', 'steady', 1))
  })
  it('licenses you once four sections and the experience are done', () => {
    const life = worker()
    life.career.cpa.passed = { FAR: 1, AUD: 1, REG: 1, TCP: 1 }
    life.turn = 2
    life.career.exp.accounting = 1
    life.edu.credits = 120
    cpaYear(life)
    expect(life.career.licenses).not.toContain('cpa')
    life.edu.credits = 150
    cpaYear(life)
    expect(life.career.licenses).toContain('cpa')
  })
  it('expires a passed section when the window closes', () => {
    const life = worker()
    life.career.cpa.passed = { FAR: 0 }
    life.turn = 3
    cpaYear(life)
    expect(life.career.cpa.passed.FAR).toBeUndefined()
  })
})
