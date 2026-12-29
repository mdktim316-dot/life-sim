import { expect, it } from 'vitest'
import { step, type Life, type Person } from '../src/engine'
import { Rng } from '../src/engine/rng'
import { resultOf } from '../src/engine/result'
import { careTalk } from '../src/engine/systems/careTalk'
import { kidsBill, ownYear, spousePay, spouseOf } from '../src/engine/systems/people'
import { hourly, partOffer, partPay, partTime, partYear, setPart } from '../src/engine/systems/hiring'
import { pack, unpack } from '../src/save/format'
import { worker } from './helpers'

function family() {
  const life = worker()
  life.love.together = true
  const mate: Person = { role: 'spouse', name: 'Maya Reed', age: 30, pronoun: 'she', id: 'm', alive: true, rel: 72, trait: 'kind',
    work: { careerId: 'office', level: 0, pay: 32000 } }
  life.people.push(mate, { ...mate, role: 'child', name: 'Lily Reed', id: 'k', age: 1, work: null })
  return life
}

function talk() {
  const life = family()
  for (let i = 1; i <= 100 && !life.pending.length; i++) {
    life.seed = i
    careTalk(life)
  }
  expect(life.pending[0].kind).toBe('careTalk')
  return life
}

it('keeps the actual book payout and accounts for every dollar', () => {
  const life = worker()
  life.pending = [{ id: 'b', eventId: 'book_out', kind: 'event', title: 'In the window', text: '', options: [{ id: '0', label: 'Buy one' }] }]
  const action = { t: 'choose', option: '0' } as const
  const sources = new Set<string>()
  for (let seed = 1; seed < 25; seed++) {
    life.seed = seed
    const after = step(life, action).state
    const parts = resultOf(life, after, action)!.proceeds!
    expect(parts.reduce((n, p) => n + p.amount, 0)).toBe(after.money.cash - life.money.cash)
    parts.forEach(p => sources.add(p.label))
  }
  expect([...sources].sort()).toEqual(['Book sales', 'Film rights'])
})

it('pays raises between promotions and reports both', () => {
  const seen = new Set<string>()
  for (let seed = 1; seed <= 200; seed++) {
    const life = family()
    life.seed = seed
    ownYear(life, spouseOf(life)!, new Rng(seed))
    if (spousePay(life) > 32000) seen.add(life.log.at(-1)!.big!.id!)
  }
  expect(seen).toEqual(new Set(['mateRaise', 'mateUp']))
})

it('holds a job through a saved career break, then restores it after one year or at kindergarten', () => {
  for (const option of ['school', 'year']) {
    const life = step(talk(), { t: 'choose', option: 'listen' }).state
    expect(kidsBill(life).care).toBeGreaterThan(0)
    const action = { t: 'choose', option } as const
    const next = unpack(pack(step(life, action).state))
    expect(resultOf(life, next, action)?.changes.map(c => c.label)).toContain('Child care a year')
    const mate = spouseOf(next)!
    expect(kidsBill(next).care).toBe(0)
    expect(spousePay(next)).toBe(0)
    for (let i = 1; i <= (option === 'year' ? 1 : 4); i++) {
      expect(mate.work).toBeNull()
      mate.age++
      ownYear(next, mate, new Rng(i))
    }
    expect(mate.work).toEqual(spouseOf(life)!.work)
    expect(next.log.at(-1)?.big?.id).toBe('mateBack')
  }
})

it('can defer, then keep both jobs without being asked every year', () => {
  const life = step(talk(), { t: 'choose', option: 'later' }).state
  life.turn++
  careTalk(life)
  expect(life.pending[0].options.some(o => o.id === 'later')).toBe(false)
  const plan = step(life, { t: 'choose', option: 'numbers' }).state
  expect(plan.pending[0].text).toContain('free cash')
  const kept = step(plan, { t: 'choose', option: 'work' }).state
  expect(spousePay(kept)).toBe(32000)
  kept.turn++
  careTalk(kept)
  expect(kept.pending).toHaveLength(0)
})

function teller(): Life {
  const life = worker({ pay: 32000, careerId: 'retail' })
  life.stats.discipline = 90
  expect(setPart(life, 'teller', 'few')).toBeNull()
  return life
}

it('caps part-time raises and retains them across hour changes only', () => {
  const life = teller()
  for (let i = 0; i < 60; i++) { life.turn++; partYear(life) }
  const p = partTime('teller')!
  expect(hourly(life, p)).toBe(p.rate + 1.5)
  setPart(life, 'teller', 'lots')
  expect(hourly(unpack(pack(life)), p)).toBe(p.rate + 1.5)
  setPart(life, null, 'none')
  expect(hourly(life, p)).toBe(p.rate)
})

it('occasionally offers a genuine step up, with the choice to keep both jobs', () => {
  const life = teller()
  const now = life.career.job!.pay + partPay(life)
  for (let i = 0; i < 300 && !life.pending.length; i++) {
    life.turn++
    partYear(life)
    partOffer(life)
    if (!i) expect(life.pending).toHaveLength(0)
  }
  expect(life.pending[0].kind).toBe('offer')
  const kept = step(life, { t: 'choose', option: 'no' }).state
  expect(kept.career.part).toBe('teller')
  const next = step(life, { t: 'choose', option: 'yes' }).state
  expect(next.career.job!.pay).toBeGreaterThan(now)
  expect(next.career.job!.employer).toBe(life.career.partProgress!.employer)
  expect(next.career.part).toBeNull()
  expect(next.career.partProgress).toBeUndefined()
})
