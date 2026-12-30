import { describe, expect, it } from 'vitest'
import { newLife, perform, type Life } from '../src/engine'
import { ECONOMY, EVENTS, balance, eventById, findEvent } from '../src/engine/data'
import { economyYear, fieldMood, fuelPrice, trendOf } from '../src/engine/systems/economy'
import { refreshOpenings } from '../src/engine/systems/career'
import { mortgageRate } from '../src/engine/systems/homes'
import { firstPerson } from '../src/engine/voice'
import { babySetup, worker } from './helpers'

/** A hundred years of nothing but the economy. */
function century(seed: number): Life {
  const life = newLife(babySetup(), seed)
  for (let i = 0; i < 100; i++) { life.turn++; economyYear(life) }
  return life
}
const withTrend = (id: string, o = {}): Life => {
  const life = worker(o)
  life.world.trend = { id, years: 1, left: 3 }
  return life
}

describe('the economy', () => {
  it('has booms, recessions and longer swings, with quiet stretches in between', () => {
    const seen = new Set<string>()
    let slump = 0
    let calm = 0
    for (let seed = 1; seed <= 30; seed++) for (const y of century(seed).world.past) {
      if (y.trend) seen.add(y.trend)
      else calm++
      if (y.phase === 'recession') slump++
    }
    expect(seen.size).toBe(ECONOMY.trends.length)
    expect(slump / 3000).toBeGreaterThan(0.1)
    expect(slump / 3000).toBeLessThan(0.24)
    expect(calm / 3000).toBeGreaterThan(0.4)
  })
  it('still pays people who hold on to stocks', () => {
    const rates = Array.from({ length: 60 }, (_, i) => (century(i + 1).world.past.at(-1)!.stocks / 100) ** (1 / 100) - 1)
    const mean = rates.reduce((a, b) => a + b) / rates.length
    expect(mean).toBeGreaterThan(0.05)
    expect(mean).toBeLessThan(0.085)
  })
  it('makes a housing crash cost homeowners and a housing boom pay them', () => {
    const change: Record<string, number[]> = { homes_hot: [], homes_bust: [] }
    for (let seed = 1; seed <= 40; seed++) {
      const past = century(seed).world.past
      past.forEach((y, i) => { if (i && y.trend && change[y.trend]) change[y.trend].push(y.homes / past[i - 1].homes - 1) })
    }
    const mean = (a: number[]) => a.reduce((x, y) => x + y, 0) / a.length
    expect(mean(change.homes_hot)).toBeGreaterThan(0.03)
    expect(mean(change.homes_bust)).toBeLessThan(-0.05)
  })
  it('reaches jobs, mortgages and gas', () => {
    const calm = worker()
    expect(mortgageRate(withTrend('rates_high'), 30)).toBeGreaterThan(mortgageRate(calm, 30) + 0.015)
    expect(mortgageRate(withTrend('rates_low'), 30)).toBeLessThan(mortgageRate(calm, 30))
    expect(fuelPrice(withTrend('fuel'))).toBeGreaterThan(1.5)
    expect(fieldMood(withTrend('tech_bust'), 'tech').layoff).toBeGreaterThan(2)
    expect(fieldMood(withTrend('tech_bust'), 'teaching')).toEqual({ hire: 1, raise: 1, layoff: 1 })
    expect(trendOf(calm)).toBeNull()
  })
  it('posts fewer jobs in a recession and more in a boom, always 12 to 20', () => {
    const count = (phase: 'boom' | 'recession') => Array.from({ length: 30 }, (_, i) => {
      const life = worker({ seed: i + 1 })
      life.world.phase = phase
      refreshOpenings(life)
      expect(life.career.openings.length).toBeGreaterThanOrEqual(12)
      expect(life.career.openings.length).toBeLessThanOrEqual(20)
      return life.career.openings.length
    }).reduce((a, b) => a + b, 0)
    expect(count('boom')).toBeGreaterThan(count('recession') + 30)
  })
})

/** Plays one story from its first part, always picking the option with this number, or the first one open. */
function story(first: string, pick: number, change: (life: Life) => void = () => {}, seed = 5) {
  const life = worker({ seed })
  life.age = life.turn = 40
  life.money.cash = 400000
  life.memory.scheduled.push({ event: first, turn: 41, ctx: {} })
  life.people.push({ id: 'pal', role: 'friend', name: 'Noor Haddad', pronoun: 'she', age: 40, rel: 80, alive: true, trait: 'kind' })
  const name = eventById(first).story!.name
  const parts: number[] = []
  change(life)
  for (let i = 0; i < 26 && !life.dead; i++) {
    perform(life, { t: 'age' })
    while (life.pending.length) {
      const card = life.pending[0]
      const part = card.eventId ? eventById(card.eventId).story : undefined
      if (part?.name === name) parts.push(part.part)
      const option = (part?.name === name ? card.options[pick] : undefined) ?? card.options[0]
      expect(perform(life, { t: 'choose', option: option.disabled ? card.options.find(o => !o.disabled)!.id : option.id })).toBeNull()
    }
  }
  return { life, parts }
}

describe('the long stories', () => {
  const starts = EVENTS.filter(e => e.story?.part === 1)
  it('are at least fourteen, and each one runs for years', () => {
    expect(new Set(starts.map(e => e.story!.name)).size).toBeGreaterThanOrEqual(14)
    for (const e of starts.filter(x => ['A close match', 'The car in the barn', 'The company on the napkin', 'The same story twice'].includes(x.story!.name))) {
      const { parts } = story(e.id, 0, life => { for (const p of life.people) if (['mother', 'father'].includes(p.role)) p.age = 68 })
      expect(parts.length, e.id).toBeGreaterThanOrEqual(3)
      expect(parts, e.id).toEqual([...parts].sort((a, b) => a - b))
    }
  })
  it('put the car in your garage if you see it through', () => {
    expect(story('barn_1', 0).parts).toContain(2)
    const other = Array.from({ length: 6 }, (_, i) => story('barn_1', 1, l => { l.memory.scheduled = [{ event: 'barn_5', turn: 41, ctx: { oldCarId: 'mustang65/coupe/1967', oldCar: '1967 Ford Mustang Coupe' } }] }, i + 1).life)
    for (const l of other) expect([...l.garage, ...l.pastCars].some(c => c.modelId.startsWith('mustang65'))).toBe(true)
  })
  it('bring someone new into the family', () => {
    const { life } = story('match_1', 0)
    expect(life.people.filter(p => p.role === 'sibling').length).toBeGreaterThan(worker().people.filter(p => p.role === 'sibling').length)
  })
  it('skip to the end when the person it is about is gone', () => {
    const { parts } = story('same_1', 0, life => {
      life.memory.scheduled = [{ event: 'same_3', turn: 41, ctx: { parent: 'your mother', parentRole: 'mother' } }]
      for (const p of life.people) if (p.role === 'mother') p.alive = false
    })
    expect(parts).toEqual([5])
  })
  it('give each life a few of them, and the next life different ones', () => {
    const told = (seed: number, eventsSeen: string[]) => {
      const life = worker({ seed })
      life.setup.eventsSeen = eventsSeen
      life.age = life.turn = 30
      while (!life.dead && life.age < 60) {
        while (life.pending.length) perform(life, { t: 'choose', option: life.pending[0].options.find(o => !o.disabled)!.id })
        perform(life, { t: 'age' })
      }
      return Object.keys(life.memory.seen).filter(id => findEvent(id)?.story?.part === 1)
    }
    for (let seed = 1; seed <= 8; seed++) {
      const mine = told(seed, [])
      expect(mine.length).toBeLessThanOrEqual(balance(worker()).events.stories)
      const next = told(seed + 20, starts.filter(e => mine.includes(e.id)).map(e => e.id))
      expect(next.some(id => mine.includes(id))).toBe(false)
    }
  })
})

describe('the way it is told', () => {
  it('keeps "thank you" and counts the narrator in', () => {
    expect(firstPerson('He said thank you, twice. A thank-you card came.')).toBe('He said thank you, twice. A thank-you card came.')
    expect(firstPerson('Neither of you slept. The two of you ate toast.')).toBe('Neither of us slept. The two of us ate toast.')
  })
})
