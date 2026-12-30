import { describe, expect, it } from 'vitest'
import { careerById, CAREERS, SPECIALTIES } from '../src/engine/data'
import { askPromotion, openingStanding, payBand, perfTarget, promote, refreshOpenings, workYear } from '../src/engine/systems/career'
import { matchDay, specialtyStanding } from '../src/engine/careers/medicine'
import { cpaScore, cpaYear } from '../src/engine/careers/accounting'
import { promotionStanding } from '../src/engine/standing'
import { hardYears } from '../src/engine/cond'
import { perform } from '../src/engine'
import { grad, sit, worker } from './helpers'

describe('promotions', () => {
  it('raises pay and resets the clock', () => {
    const life = worker({ pay: 80000 })
    life.career.job!.yearsAtLevel = 3
    promote(life)
    expect(life.career.job!.level).toBe(1)
    expect(life.career.job!.pay).toBeGreaterThanOrEqual(84000)
    expect(life.career.job!.yearsAtLevel).toBe(0)
  })
  it('always come the moment you meet every requirement and ask', () => {
    for (let seed = 1; seed <= 60; seed++) {
      const life = worker({ perf: 70, seed })
      life.career.job!.yearsAtLevel = 2
      expect(promotionStanding(life)!.standing.status).toBe('ready')
      expect(askPromotion(life)).toBeNull()
      expect(life.career.job!.level).toBe(1)
    }
  })
  it('come a year later if you never ask', () => {
    const life = worker({ perf: 80 })
    life.career.effort = 'high'
    life.career.job!.yearsAtLevel = 1
    for (let i = 0; i < 4 && life.career.job?.level === 0; i++) {
      life.turn++
      workYear(life)
      // Sometimes they ask first, and always by the next year
      if (life.pending[0]?.kind === 'bossOffer') perform(life, { t: 'choose', option: 'take' })
    }
    if (life.career.job) expect(life.career.job.level).toBe(1)
  })
  it('say exactly what is missing', () => {
    const life = worker({ perf: 30 })
    expect(askPromotion(life)).toMatch(/Years at this level 2 needed, you have 0\. Performance 42 needed, you have 30/)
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
    const top = careerById('retail').levels.length - 1
    const life = worker({ careerId: 'retail', level: top, pay: 900000 })
    promote(life)
    expect(life.career.job!.level).toBe(top)
  })
})

describe('top jobs', () => {
  const director = (hard: number, seed = 5, perf = 90) => {
    const life = worker({ careerId: 'public_tax', level: 4, pay: 190000, perf, seed })
    life.career.licenses.push('cpa')
    life.career.expYears = 14
    life.career.exp.accounting = 14
    life.career.hard.accounting = hard
    life.career.job!.yearsAtLevel = 3
    life.stats.reputation = 75
    return life
  }
  it('need years of hard work on the record', () => {
    expect(promotionStanding(director(7))!.standing.status).toBe('no')
    expect(askPromotion(director(7))).toMatch(/Years of Work Harder 8 needed, you have 7/)
    expect(promotionStanding(director(8))!.standing.status).toBe('ready')
  })
  it('count a year only when you worked hard, and share the count across the money fields', () => {
    const life = worker()
    workYear(life)
    expect(life.career.hard).toEqual({})
    life.career.effort = 'high'
    if (life.career.job) workYear(life)
    expect(life.career.hard.accounting).toBe(1)
    life.career.hard.banking = 3
    expect(hardYears(life, 'finance')).toBe(4)
    expect(hardYears(life, 'medicine')).toBe(0)
  })
  it('go to somebody else some of the time, and most hard workers are in within three tries', () => {
    let first = 0
    let within = 0
    for (let seed = 1; seed <= 400; seed++) {
      const life = director(10, seed)
      for (let n = 0; n < 3; n++) {
        life.turn++
        expect(askPromotion(life)).toBeNull()
        sit(life)
        if (life.pending.some(p => p.kind === 'partner')) {
          within++
          if (!n) first++
          break
        }
      }
    }
    expect(first / 400).toBeGreaterThan(0.4)
    expect(first / 400).toBeLessThan(0.6)
    expect(within / 400).toBeGreaterThan(0.8)
    expect(within / 400).toBeLessThan(0.95)
  })
  it('close at one employer after three tries, and open again at the next', () => {
    const life = director(10)
    life.career.job!.seat = { tries: 3, won: false }
    expect(promotionStanding(life)!.standing.status).toBe('no')
    expect(askPromotion(life)).toMatch(/fresh start/)
    delete life.career.job!.seat
    expect(promotionStanding(life)!.standing.status).toBe('ready')
  })
  it('stay out of reach for steady work, however long it goes on', () => {
    for (const c of CAREERS) {
      const top = c.levels.at(-1)!
      if (!top.seat) continue
      const need = Object.values(top.needs?.hard ?? {})[0]
      expect(need, c.id).toBeGreaterThanOrEqual(6)
      expect(c.levels.at(-2)!.ready, c.id).toBeGreaterThanOrEqual(72)
      for (const e of c.entries.filter(e => e.level === c.levels.length - 1)) expect(e.when.hard, `${c.id} side door`).toBeTruthy()
    }
    const life = worker()
    life.stats.smarts = 100
    life.stats.discipline = 100
    expect(perfTarget(life, 'mid')).toBeLessThan(72)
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

describe('effort', () => {
  it('moves performance more than smarts does', () => {
    const slow = worker()
    slow.stats.smarts = 10
    const quick = worker()
    quick.stats.smarts = 100
    expect(perfTarget(slow, 'high')).toBeGreaterThan(perfTarget(quick, 'mid') + 5)
    expect(perfTarget(quick, 'low')).toBeLessThan(perfTarget(slow, 'mid'))
  })
})

describe('job openings', () => {
  it('turn into an offer every time you meet the requirements', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const life = grad({}, seed)
      refreshOpenings(life)
      const o = life.career.openings.find(x => openingStanding(life, x).status === 'ready' && x.careerId.startsWith('public'))!
      expect(o).toBeDefined()
      expect(perform(life, { t: 'applyJob', openingId: o.id })).toBeNull()
      expect(life.pending[0].kind).toBe('offer')
    }
  })
  it('stay open at your old level after a layoff', () => {
    const life = worker({ level: 1, perf: 60 })
    life.memory.flags.held_public_tax = 1
    life.career.job = null
    refreshOpenings(life)
    expect(life.career.openings.some(o => o.careerId === 'public_tax' && o.level === 1)).toBe(true)
  })
})

describe('medicine', () => {
  it('asks for more as the pay goes up, except between the two primary care fields', () => {
    const bars = [...SPECIALTIES].sort((a, b) => a.pay - b.pay).map(s => s.bar)
    for (let i = 2; i < bars.length; i++) expect(bars[i]).toBeGreaterThan(bars[i - 1])
  })
  it('matches everyone who meets the bar', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const life = grad({}, seed)
      life.edu.boards = 256
      life.edu.research = 2
      life.edu.specialty = 'plastic'
      expect(specialtyStanding(life, 'plastic').status).toBe('ready')
      matchDay(life)
      expect(life.career.job?.specialty).toBe('plastic')
    }
  })
  it('offers a research year to anyone who misses, and it closes the gap', () => {
    const life = grad()
    life.edu.boards = 236
    life.edu.specialty = 'plastic'
    matchDay(life)
    expect(life.career.job).toBeNull()
    for (let i = 0; i < 8 && !life.career.job; i++) {
      const pick = life.pending[0].options.some(o => o.id === 'research') ? 'research' : 'plastic'
      expect(perform(life, { t: 'choose', option: pick })).toBeNull()
      if (pick === 'research') while (!life.pending.some(p => p.kind === 'rank')) {
        life.pending = []
        expect(perform(life, { t: 'age' })).toBeNull()
      }
      life.pending = life.pending.filter(p => p.kind === 'rank')
    }
    expect(life.career.job?.specialty).toBe('plastic')
  })
})

describe('the CPA exam', () => {
  it('gets easier with study and harder when you take on too many sections', () => {
    const life = worker()
    expect(cpaScore(life, 'FAR', 'all_in', 1)).toBeGreaterThan(cpaScore(life, 'FAR', 'light', 1))
    expect(cpaScore(life, 'FAR', 'steady', 4)).toBeLessThan(cpaScore(life, 'FAR', 'steady', 1))
    expect(cpaScore(life, 'TCP', 'steady', 1)).toBeGreaterThan(cpaScore(life, 'FAR', 'steady', 1))
  })
  it('is always passed in the end by someone who keeps studying, whatever their smarts', () => {
    for (const smarts of [5, 40, 90]) {
      const life = worker()
      life.stats.smarts = smarts
      life.career.exp.accounting = 3
      for (let year = 0; year < 7 && !life.career.licenses.includes('cpa'); year++) {
        life.turn++
        const left = ['FAR', 'AUD', 'REG', 'TCP'].filter(id => !(id in life.career.cpa.passed))
        life.career.cpa.sections = left.slice(0, 2)
        life.career.cpa.study = 'all_in'
        cpaYear(life)
      }
      expect(life.career.licenses, `smarts ${smarts}`).toContain('cpa')
    }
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
