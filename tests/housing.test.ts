import { describe, expect, it } from 'vitest'
import { newLife, perform, step, type Life } from '../src/engine'
import { HABITS } from '../src/engine/data'
import { backStanding, couches, mustLeave } from '../src/engine/systems/nest'
import { commuteHours, moveInCost, rentals, rentalStanding, theftOdds, where } from '../src/engine/systems/rentals'
import { birthHood } from '../src/engine/systems/hoods'
import { rentCost } from '../src/engine/systems/money'
import { babySetup, worker } from './helpers'

/** Someone at home with their parents, out of school, with nothing on the table. */
function atHome(age = 22, seed = 11): Life {
  const life = newLife(babySetup(), seed)
  Object.assign(life, { age, turn: age, housing: 'parents', pending: [] })
  life.edu.k12 = null
  life.edu.level = 'hs'
  life.money.cash = 200
  for (const p of life.people) p.age += age
  return life
}
const year = (life: Life) => {
  let guard = 0
  while (life.pending.length && guard++ < 30) life = step(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id }).state
  return step(life, { t: 'age' }).state
}

describe('apartments', () => {
  it('lists the same places for the same year, with something always cheap', () => {
    const life = atHome()
    const list = rentals(life)
    expect(list).toEqual(rentals(structuredClone(life)))
    expect(list.length).toBeGreaterThan(20)
    expect(new Set(list.map(r => r.hood)).size).toBeGreaterThan(2)
    expect(list[0].rent).toBeLessThan(list.at(-1)!.rent * 0.6)
  })
  it('makes cheap ones give something up, and says so', () => {
    for (let seed = 1; seed < 60; seed++) {
      const life = atHome(24, seed)
      for (const r of rentals(life)) {
        if (r.safety < 48 || r.commute > 46 || r.condition < 45 || r.landlord < 32) expect(r.hints.length, `${seed} ${r.id}`).toBeGreaterThan(0)
        expect(r.hints[0].length).toBeGreaterThan(5)
      }
      const [low, high] = [rentals(life).slice(0, 3), rentals(life).slice(-3)]
      const worth = (l: typeof low) => l.reduce((n, r) => n + r.safety - r.commute + r.condition, 0)
      expect(worth(low), String(seed)).toBeLessThan(worth(high) + 40)
    }
  })
  it('charges a deposit, and gives it back when you leave', () => {
    const life = atHome()
    life.money.cash = 20000
    const [a, b] = rentals(life).filter(r => r.landlord >= 50)
    expect(perform(life, { t: 'rent', id: a.id })).toBeNull()
    expect(life.housing).toBe(a.kind)
    expect(life.place?.hood).toBe(a.hood)
    expect(life.money.cash).toBe(20000 - moveInCost(life, a))
    expect(rentCost(life)).toBeCloseTo(a.rent * 12, 0)
    const before = life.money.cash
    perform(life, { t: 'rent', id: b.id })
    expect(life.money.cash).toBe(before - moveInCost(life, b) + a.rent)
  })
  it('says what was missing when you can\'t pay to move in', () => {
    const life = atHome()
    life.money.cash = 10
    const r = rentals(life)[0]
    expect(rentalStanding(life, r).status).toBe('no')
    expect(perform(life, { t: 'rent', id: r.id })).toBeNull()
    expect(life.housing).toBe('parents')
    expect(life.log.at(-1)!.text).toContain('up front')
  })
  it('takes hours out of the week when it is far, and cars off a rough street', () => {
    const life = atHome()
    life.money.cash = 90000
    perform(life, { t: 'housing', value: 'alone' })
    life.career.job = { careerId: 'retail', level: 0, title: 'x', employer: 'x', pool: 'x', pay: 40000, yearsAtLevel: 0, years: 0, startAge: 22, boss: 'A B', stressShift: 0 }
    Object.assign(life.place!, { commute: 20, safety: 90 })
    const [near, safe] = [commuteHours(life), theftOdds(life)]
    Object.assign(life.place!, { commute: 75, safety: 15 })
    expect(commuteHours(life)).toBeGreaterThan(near + 3)
    expect(theftOdds(life)).toBeGreaterThan(safe * 4)
  })
  it('gives every home somewhere to be', () => {
    const life = atHome()
    expect(where(life).safety).toBeGreaterThan(0)
    expect(where(life).hood).toBe(birthHood(life).name)
  })
})

describe('living with your parents', () => {
  it('ends at a different age in different lives, and never without a warning', () => {
    const ages: number[] = []
    let forever = 0
    for (let seed = 1; seed <= 60; seed++) {
      let life = atHome(18, seed)
      let warned = 0
      let told = false
      while (life.age < 41 && !life.dead) {
        const card = life.pending.find(p => p.kind === 'nest' && p.data?.step === 'out')
        if (card) told = true
        if (card || life.housing !== 'parents') break
        if (mustLeave(life) || life.pending.some(p => p.data?.step === 'talk')) warned ||= life.age
        life = year(life)
      }
      if (life.dead) continue
      if (life.age >= 41) { forever++; continue }
      // A job in another city or a new school also gets you out of the house
      if (!told) continue
      expect(warned, `seed ${seed}`).toBeGreaterThan(0)
      ages.push(life.age)
    }
    expect(forever).toBeGreaterThan(0)
    expect(forever).toBeLessThan(20)
    expect(new Set(ages).size).toBeGreaterThan(6)
    expect(ages.filter(a => a <= 32).length / ages.length).toBeGreaterThan(0.7)
  }, 60000)
  it('ends in a shelter when there is no money and nobody to ask, and there is a way back', () => {
    let life = atHome(25)
    life.people = life.people.filter(p => p.role === 'mother' || p.role === 'father')
    for (const p of life.people) p.rel = 20
    life.money.cash = 0
    life.nest = { style: 'strict', leave: 19, stage: 'notice', due: 25, rent: 0, asked: 1 }
    life = step(life, { t: 'age' }).state
    const card = life.pending.find(p => p.kind === 'nest')!
    life.pending = [card]
    life.money.cash = 0
    const open = card.options.filter(o => !o.disabled)
    expect(open.map(o => o.id)).toContain('shelter')
    life = step(life, { t: 'choose', option: 'shelter' }).state
    expect(life.housing).toBe('homeless')
    const mood = life.stats.happiness
    const next = year(life)
    expect(next.stats.happiness).toBeLessThan(mood + 3)
    next.pending = []
    next.money.cash = 9000
    const r = rentals(next)[0]
    expect(perform(next, { t: 'rent', id: r.id })).toBeNull()
    expect(['alone', 'roommates']).toContain(next.housing)
    expect(next.log.at(-1)!.text).toContain('You have a key again')
  })
  it('lets a close friend say yes to a couch, once', () => {
    const life = atHome(24)
    life.people.push({ id: 'f1', role: 'friend', name: 'Noor Haddad', pronoun: 'she', age: 25, rel: 80, alive: true, trait: 'kind' })
    expect(couches(life)[0].standing.status).toBe('ready')
    perform(life, { t: 'couch', who: 'f1' })
    expect(life.housing).toBe('couch')
    life.housing = 'homeless'
    life.turn++
    expect(couches(life)[0].standing.status).toBe('no')
  })
  it('takes you back when you are close, and not when you are not', () => {
    const life = atHome(26)
    life.money.cash = 9000
    perform(life, { t: 'housing', value: 'roommates' })
    for (const p of life.people) p.rel = 80
    expect(backStanding(life).status).toBe('ready')
    for (const p of life.people) p.rel = 10
    perform(life, { t: 'housing', value: 'parents' })
    expect(life.housing).toBe('roommates')
  })
})

describe('old choices', () => {
  it('remember when a habit started, and say so when it comes back', () => {
    let life = atHome(30)
    life.memory.flags.did_checkup = life.turn - 1
    life = year(life)
    life = year(life)
    const from = life.memory.flags.h_no_doctor
    expect(from).toBeDefined()
    expect(HABITS.some(h => h.id === 'no_doctor')).toBe(true)
  })
  it('show up in most lives, with the choice behind them', async () => {
    const { playLife } = await import('../sim/bots')
    let lines = 0
    for (let i = 1; i <= 6; i++) for (const e of playLife('accounting', i % 2 ? 'saver' : 'spender', i * 77).log) if (e.why) {
      lines++
      expect(e.why).not.toMatch(/\{|undefined|NaN|\$\d/)
    }
    expect(lines).toBeGreaterThan(5)
  }, 60000)
})

describe('a card about where to sleep', () => {
  it('still works when another card has taken what it offered', () => {
    for (const option of ['car', 'couch:nobody', 'rent:gone']) {
      const life = worker()
      life.housing = 'homeless' as Life['housing']
      life.garage = []
      life.pending = [{ id: 'p1', kind: 'nest', title: 'Tonight', text: 'You need somewhere to sleep.', options: [{ id: option, label: 'Go' }], data: { step: 'out' } }] as unknown as Life['pending']
      expect(perform(life, { t: 'choose', option })).toBeNull()
      expect(life.housing, option).toBe('homeless')
      expect(life.log.at(-1)!.text, option).toContain('shelter')
    }
  })
})
