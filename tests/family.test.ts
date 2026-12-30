import { describe, expect, it } from 'vitest'
import { newLife, perform, replay, step, type Action, type Life } from '../src/engine'
import { LOVE } from '../src/engine/data'
import { appeal, around, matchmaker, readiness, splitFor, startSeeing, wed, weddingPrice } from '../src/engine/systems/love'
import { adoptView, babyOdds, clinicView, gradeOf, planView } from '../src/engine/systems/kids'
import { childCredit, joinMoney, kidHours, kidsBill, kidsOf, mateOf, spouseOf } from '../src/engine/systems/people'
import { heirsOf } from '../src/engine/systems/score'
import { netWorth } from '../src/engine/util'
import { freeHours } from '../src/engine/systems/time'
import { hasHealthCover } from '../src/engine/cond'
import { Rng } from '../src/engine/rng'
import { check, playLife } from '../sim/bots'
import { babySetup, nextAction, worker } from './helpers'

/** Someone with a job, a home of their own and a person they are seeing. */
function dating(seed = 5): Life {
  const life = worker({ seed })
  life.age = life.turn = 28
  life.housing = 'alone'
  life.money.cash = 60000
  const p = around(life)[0]
  startSeeing(life, p, new Rng(1))
  return life
}
function married(seed = 5): Life {
  const life = dating(seed)
  const p = mateOf(life)!
  Object.assign(p, { role: 'fiance', rel: 80 })
  p.own!.kids = 'yes'
  expect(wed(life, 'court')).toBeNull()
  return life
}
const baby = (life: Life, name = 'Rosa') => {
  life.pending = [{ id: 'b', kind: 'baby', title: '', text: '', options: [{ id: name, label: name }], data: { pronoun: 'she', other: spouseOf(life)?.id ?? null, from: 'birth' } }]
  expect(perform(life, { t: 'choose', option: name })).toBeNull()
  return kidsOf(life).find(k => k.name.startsWith(name))!
}

const advance = (life: Life) => { life.pending = []; expect(perform(life, { t: 'age' })).toBeNull() }

describe('dating', () => {
  it('is for adults, with adults', () => {
    const kid = newLife(babySetup(), 3)
    for (kid.age = 0; kid.age < 18; kid.age++) expect(around(kid)).toEqual([])
    for (let seed = 1; seed < 60; seed++) for (const age of [18, 19, 24, 40, 70]) {
      const life = worker({ seed })
      life.age = life.turn = age
      for (const p of around(life)) expect(p.age).toBeGreaterThanOrEqual(18)
    }
  })
  it('introduces men to women and women to men, and everyone has a personality and a life', () => {
    for (const want of ['she', 'he'] as const) for (let seed = 1; seed < 30; seed++) {
      const life = worker({ seed })
      life.age = life.turn = 30
      life.pronoun = want === 'she' ? 'he' : 'she'
      for (const p of around(life)) {
        expect(p.pronoun).toBe(want)
        expect(LOVE.traits.some(t => t.id === p.trait)).toBe(true)
        expect(p.work?.pay).toBeGreaterThan(15000)
      }
    }
  })
  it('always says yes when you have what they are looking for', () => {
    let asked = 0
    for (let seed = 1; seed < 60; seed++) {
      const life = worker({ seed })
      life.age = life.turn = 27
      life.stats = { ...life.stats, happiness: 100, health: 100, smarts: 100, looks: 100, discipline: 100, reputation: 100 }
      const p = around(life)[0]
      expect(appeal(life, p).status).toBe('yes')
      expect(perform(life, { t: 'askOut', who: p.id })).toBeNull()
      expect(mateOf(life)?.name).toBe(p.name)
      asked++
    }
    expect(asked).toBeGreaterThan(50)
  })
  it('lets a matchmaker bring people who are easier to win over', () => {
    const life = worker()
    life.age = life.turn = 30
    life.money.cash = 20000
    const before = around(life).length
    expect(matchmaker(life)).toBeNull()
    expect(around(life).length).toBeGreaterThan(before)
    expect(life.money.cash).toBe(20000 - LOVE.dating.matchmaker)
  })
})

describe('marriage', () => {
  it('takes a yes when the closeness is there', () => {
    for (let seed = 1; seed < 40; seed++) {
      const life = dating(seed)
      const p = mateOf(life)!
      p.rel = LOVE.stages.propose
      p.since = life.age - 2
      expect(readiness(life, p, 'propose').status).toBe('yes')
      expect(perform(life, { t: 'propose', ring: 'none' })).toBeNull()
      expect(mateOf(life)?.role).toBe('fiance')
    }
  })
  it('works on any budget, starting at city hall with nothing in the bank', () => {
    const life = dating()
    mateOf(life)!.role = 'fiance'
    life.money.cash = 0
    expect(wed(life, 'grand')).toMatch(/Your share/)
    expect(wed(life, 'court')).toBeNull()
    expect(spouseOf(life)).toBeTruthy()
    for (const w of LOVE.weddings) expect(weddingPrice(life, w.id).you).toBeGreaterThanOrEqual(0)
  })
  it('puts savings and debts together, and brings a paycheck', () => {
    const life = dating()
    const p = mateOf(life)!
    p.role = 'fiance'
    p.own = { ...p.own!, saved: 30000, debt: 12000 }
    const before = netWorth(life)
    joinMoney(life, p)
    expect(Math.round(netWorth(life) - before)).toBe(18000)
    expect(life.money.loans.some(l => l.whose === p.id && l.balance === 12000)).toBe(true)
    p.role = 'spouse'
    p.rel = 90
    p.work = { careerId: 'teacher', level: 1, pay: 60000 }
    life.love.together = true
    const pay = p.work.pay
    advance(life)
    expect(life.money.sheet?.spouse).toBeGreaterThan(pay * 0.5)
  })
  it('covers both of you if one has health insurance', () => {
    const life = married()
    life.age = 30
    life.career.job = null
    life.money.insured = false
    spouseOf(life)!.work = { careerId: 'teacher', level: 0, pay: 50000 }
    expect(hasHealthCover(life)).toBe(true)
    spouseOf(life)!.work = null
    expect(hasHealthCover(life)).toBe(false)
  })
  it('splits what you built, or what each of you earned with a prenup', () => {
    const life = married()
    life.career.job!.pay = 180000
    spouseOf(life)!.work = { careerId: 'teacher', level: 0, pay: 60000 }
    life.money.brokerage += 400000
    life.money.basis += 400000
    const half = splitFor(life, 'mediate')
    expect(half.share).toBe(0.5)
    life.love.prenup = true
    const own = splitFor(life, 'mediate')
    expect(own.share).toBeCloseTo(0.25)
    expect(own.theirs).toBeLessThan(half.theirs)
    const before = netWorth(life)
    // The debt they came with leaves with them
    const debt = life.money.loans.filter(l => l.whose === spouseOf(life)!.id).reduce((a, l) => a + l.balance, 0)
    expect(perform(life, { t: 'divorce', way: 'mediate', custody: 'half' })).toBeNull()
    expect(Math.abs(before - netWorth(life) - (own.theirs - debt + own.fee))).toBeLessThan(5)
    expect(life.people.some(p => p.role === 'ex')).toBe(true)
    expect(life.people.some(p => p.role === 'inlaw')).toBe(false)
    expect(spouseOf(life)).toBeUndefined()
  })
  it('wears down when all you do is work, and holds when you make time', () => {
    const run = (o: 'busy' | true) => {
      const out: number[] = []
      for (let seed = 1; seed <= 12; seed++) {
        const life = playLife('accounting', 'saver', seed, { family: o, until: 46 })
        out.push(spouseOf(life)?.rel ?? 0)
      }
      return out.reduce((a, b) => a + b, 0) / out.length
    }
    expect(run(true)).toBeGreaterThan(run('busy') + 12)
  }, 30000)
})

describe('kids', () => {
  it('can have any name you type, and nothing that is not a name', () => {
    const life = married()
    const card = () => { life.pending = [{ id: 'b', kind: 'baby', title: '', text: '', options: [{ id: 'Ann', label: 'Ann' }], data: { pronoun: 'she', other: null, from: 'birth' } }] }
    card()
    expect(perform(life, { t: 'choose', option: '<b>josé luis</b>' })).toBeNull()
    expect(kidsOf(life)[0].name.startsWith('Bjosé luis')).toBe(true)
    card()
    expect(perform(life, { t: 'choose', option: '  123 ' })).toMatch(/name/)
  })
  it('cost money and hours, and bring a tax credit', () => {
    const life = married()
    const [free, bill] = [freeHours(life), kidsBill(life).total]
    baby(life)
    expect(kidHours(life)).toBeGreaterThan(4)
    expect(freeHours(life)).toBeLessThan(free)
    expect(kidsBill(life).total).toBeGreaterThan(bill + 15000)
    expect(childCredit(life, 120000, true)).toBe(LOVE.credit.perChild)
    expect(childCredit(life, 900000, true)).toBe(0)
  })
  it('turn out differently depending on how you raise them', () => {
    const grown = (raise: 'easy' | 'push', close: number) => {
      const all: { happy: number; grade: number }[] = []
      for (let seed = 1; seed <= 16; seed++) {
        const life = married(seed)
        const kid = baby(life)
        kid.kid!.raise = raise
        for (let i = 0; i < 17 && !life.dead; i++) {
          kid.rel = close
          for (const p of life.people) if (p.role === 'spouse') p.rel = 80
          advance(life)
          life.pending = []
        }
        all.push({ happy: kid.kid!.stats.happiness, grade: gradeOf(kid) })
      }
      const mean = (k: 'happy' | 'grade') => all.reduce((a, x) => a + x[k], 0) / all.length
      return { happy: mean('happy'), grade: mean('grade') }
    }
    const easy = grown('easy', 75)
    const push = grown('push', 75)
    const far = grown('push', 15)
    expect(push.grade).toBeGreaterThan(easy.grade + 3)
    expect(easy.happy).toBeGreaterThan(push.happy + 3)
    expect(push.happy).toBeGreaterThan(far.happy + 5)
  }, 30000)
  it('split their time after a divorce, and support follows', () => {
    const life = married()
    const kid = baby(life)
    kid.rel = 20
    life.career.job!.pay = 150000
    spouseOf(life)!.work = { careerId: 'teacher', level: 0, pay: 50000 }
    expect(perform(life, { t: 'divorce', way: 'mediate', custody: 'mine' })).toBeNull()
    expect(kid.kid!.custody).toBe('half') // Not close enough to get more
    expect(kidsBill(life).support).toBeGreaterThan(0)
    kid.kid!.custody = 'mine'
    expect(kidsBill(life).support).toBeLessThan(0)
  })
  it('come by birth, a clinic or adoption, and every way says what it needs', () => {
    const life = married()
    life.money.cash = 500000
    const she = life.pronoun === 'she' || spouseOf(life)!.pronoun === 'she'
    if (she && life.pronoun !== spouseOf(life)!.pronoun) expect(babyOdds({ ...life, love: { ...life.love, hopes: 'yes' } }, spouseOf(life)!)).toBeGreaterThan(0.5)
    expect(clinicView(life, 'surrogate').no).toBeNull()
    expect(adoptView(life, 'foster').no).toBeNull()
    expect(perform(life, { t: 'adopt', kind: 'foster' })).toBeNull()
    for (let i = 0; i < 4 && !kidsOf(life).length; i++) { advance(life); while (life.pending.length) perform(life, nextAction(life)) }
    expect(kidsOf(life)[0].kid!.from).toBe('adopted')
    life.money.cash = 10
    expect(clinicView(life, 'round').no).toBeTruthy()
  })
  it('leave a whole person behind, with what each of them inherits', () => {
    const life = married()
    const kid = baby(life)
    kid.age = 30
    life.money.cash = 100000
    const heirs = heirsOf(life)
    expect(heirs.map(h => h.person.role).sort()).toEqual(['child', 'spouse'])
    expect(heirs.reduce((a, h) => a + h.share, 0)).toBeCloseTo(Math.max(0, netWorth(life)), -1)
    expect(kid.kid!.stats).toMatchObject({ health: expect.any(Number), smarts: expect.any(Number), looks: expect.any(Number) })
  })
})

describe('family lives', () => {
  it('play from birth to the end without breaking a rule', () => {
    let kids = 0
    for (const path of ['teaching', 'retail', 'medicine', 'law'] as const) for (let seed = 1; seed <= 6; seed++) {
      const life = playLife(path, seed % 2 ? 'saver' : 'spender', seed, { family: seed % 3 ? true : 'busy' })
      check(life)
      kids += life.people.filter(p => p.role === 'child').length
      expect(life.dead).toBeTruthy()
      expect(JSON.parse(JSON.stringify(life))).toEqual(life)
    }
    expect(kids).toBeGreaterThan(12)
  }, 60000)
  it('replay the same way from the same seed and choices', () => {
    const life = playLife('trade', 'saver', 9, { family: true })
    const again = replay(life)
    expect(again).toEqual(life)
  }, 30000)
  it('keep romance out of childhood', () => {
    for (let seed = 1; seed <= 25; seed++) {
      let life = newLife(babySetup(), seed)
      while (life.age < 18) {
        life = step(life, nextAction(life) as Action).state
        expect(mateOf(life)).toBeUndefined()
        expect(life.pending.every(c => !['meet', 'commit', 'baby'].includes(c.kind))).toBe(true)
      }
    }
  }, 30000)
})

describe('the 529 plan', () => {
  it('fills itself every year out of free cash, and the year ahead already counts it', async () => {
    const { budget } = await import('../src/engine/systems/budget')
    const life = married()
    const kid = baby(life)
    life.career.job!.pay = 120000
    const before = budget(life).free
    expect(perform(life, { t: 'fund', who: kid.id, amount: 6000, every: true })).toBeNull()
    expect(before - budget(life).free).toBeCloseTo(6000, -1)
    const covers = planView(life, kid).covers
    expect(covers).toBeGreaterThan(planView(life, kid, 0).covers)
    advance(life)
    expect(kid.kid!.fund).toBeGreaterThan(5000)
    expect(life.money.sheet!.college).toBe(6000)
    life.pending = []
    expect(perform(life, { t: 'fund', who: kid.id, amount: 0, every: true })).toBeNull()
    expect(kid.kid!.save).toBeUndefined()
  })
  it('puts in nothing in a year that could not cover it, and ends with school', () => {
    const life = married()
    const kid = baby(life)
    kid.kid!.save = 90000
    life.career.job!.pay = 30000
    advance(life)
    expect(life.money.sheet!.college ?? 0).toBeLessThan(20000)
    Object.assign(kid, { age: 30, work: null })
    expect(perform(life, { t: 'fund', who: kid.id, amount: 500, every: true })).not.toBeNull()
    expect(perform(life, { t: 'fund', who: kid.id, amount: 500 })).not.toBeNull()
  })
})
