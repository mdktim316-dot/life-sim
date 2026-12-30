import { describe, expect, it } from 'vitest'
import { step, type Life, type Person } from '../src/engine'
import { BUSINESSES } from '../src/engine/data'
import { openStanding, runWord } from '../src/engine/firms'
import { ladder } from '../src/engine/ladder'
import { resultOf } from '../src/engine/result'
import { promotionStanding } from '../src/engine/standing'
import { effortOptions } from '../src/engine/systems/career'
import { doing, spousePay, spouseOf } from '../src/engine/systems/people'
import { retireTalk } from '../src/engine/systems/retireTalk'
import { pack, unpack } from '../src/save/format'
import { grad, worker } from './helpers'

function couple(seed = 5, age = 54): Life {
  const life = worker({ seed })
  life.seed = seed
  life.age = life.turn = age
  life.stats.health = 95
  life.money.cash = 200000
  life.love.together = true
  const mate: Person = { role: 'spouse', name: 'Maya Reed', age, pronoun: 'she', id: 'm', alive: true, rel: 80, trait: 'steady', work: { careerId: 'office', level: 1, pay: 52000 } }
  life.people.push(mate)
  return life
}
/** Goes year by year until the card shows up, the way a player would. */
function toTalk(seed: number): { life: Life; before: boolean } | null {
  let life = couple(seed)
  while (!life.dead && life.age < 76) {
    const card = life.pending[0]
    if (card?.kind === 'retireTalk') return { life, before: !!spouseOf(life)?.work }
    life = step(life, card ? { t: 'choose', option: card.options.find(o => !o.disabled)!.id } : { t: 'age' }).state
    if (!spouseOf(life)) return null
  }
  return null
}

describe('a husband or wife who retires', () => {
  it('always brings it up first, 0 to 5 years ahead, at a different time in every life', () => {
    const leads = new Set<number>()
    const ages = new Set<number>()
    for (let seed = 1; seed <= 200; seed++) {
      const life = couple(seed)
      const mate = spouseOf(life)!
      while (!life.pending.length && mate.age < 80) { mate.age++; life.turn++; retireTalk(life) }
      const { lead, age } = life.pending[0].data as { lead: number; age: number }
      expect(mate.work).toBeTruthy()
      expect(life.pending[0].text).not.toMatch(/\{|undefined|NaN/)
      leads.add(lead)
      ages.add(age)
    }
    expect([...leads].sort()).toEqual([0, 1, 2, 3, 4, 5])
    expect(ages.size).toBeGreaterThan(8)
  })
  it('works until the year you settled on, then says so on a card', () => {
    const seen = new Set<string>()
    for (let seed = 1; seed <= 14; seed++) {
      const found = toTalk(seed)
      if (!found) continue
      expect(found.before).toBe(true)
      for (const { id } of found.life.pending[0].options) {
        const action = { t: 'choose', option: id } as const
        let life = unpack(pack(step(found.life, action).state))
        expect(resultOf(found.life, life, action)!.title).not.toMatch(/\{|NaN/)
        const at = life.memory.flags.retire_at_m
        let told = life.log.some(e => e.big?.id === 'mateRetired')
        expect(told).toBe(id === '0')
        while (!told && !life.dead && life.age < 85 && spouseOf(life)) {
          const card = life.pending[0]
          expect(card?.kind).not.toBe('retireTalk')
          life = step(life, card ? { t: 'choose', option: card.options.find(o => !o.disabled)!.id } : { t: 'age' }).state
          told = life.log.some(e => e.big?.id === 'mateRetired')
        }
        const mate = spouseOf(life)
        if (!told || !mate) continue
        seen.add(id === 'you' || id === '0' ? id : 'later')
        if (id !== 'you' && !life.log.some(e => e.big?.id === 'mateLaidOff')) expect(mate.age).toBe(at)
        expect([doing(mate), spousePay(life)]).toEqual(['Retired', 0])
        expect(life.log.filter(e => e.big?.id === 'mateRetired')).toHaveLength(1)
      }
    }
    expect([...seen].sort()).toEqual(['0', 'later', 'you'])
  }, 60000)
  it('still asks in an old save where they are already past the usual age', () => {
    const life = couple(3, 72)
    retireTalk(life)
    expect(life.pending[0]).toMatchObject({ kind: 'retireTalk', data: { lead: 0 } })
  })
})

describe('an owner has no boss', () => {
  it('never needs a review or a promotion to grow', () => {
    for (const def of BUSINESSES) {
      const life = grad()
      Object.assign(life, { age: 40, turn: 40 })
      life.money.cash = 9e7
      life.career.licenses = ['cpa', 'attorney', 'dentist', 'veterinarian', 'master_electrician']
      life.career.exp = { [def.group]: 20, sales: 20, business: 20 }
      life.career.hard = { [def.group]: 15 }
      life.career.expYears = 20
      life.career.perf = 90
      const { state, error } = step(life, { t: 'startCareer', careerId: def.id })
      expect(error, def.id).toBeFalsy()
      const f = state.career.job!.firm!
      Object.assign(f, { years: 5, rep: 80, places: 2 })
      state.career.perf = 20
      state.career.hard = {}
      expect(promotionStanding(state)).toBeNull()
      expect(openStanding(state, 1, 'cash').status, def.id).toBe('ready')
      const words = JSON.stringify([ladder(state, def.id).map(r => r.rules), openStanding(state, 1, 'cash'), effortOptions(def.id).options.map(o => o.detail)])
      expect(words).not.toMatch(/Performance|Work Harder|review|promot/i)
    }
    expect([95, 60, 45, 30, 0].map(runWord)).toEqual(['Like clockwork', 'Runs well', 'Gets by', 'Slipping', 'Coming apart'])
  })
})
