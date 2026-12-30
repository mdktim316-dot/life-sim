import { readFileSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { advanceYear } from '../src/engine/advance'
import { meets } from '../src/engine/cond'
import { newLife } from '../src/engine/create'
import { EVENTS, HAPPEN, LOVE, careerById, findEvent } from '../src/engine/data'
import { fire, resolveEvent } from '../src/engine/systems/events'
import { folksYear, folksHood, parentIn, parentsNow } from '../src/engine/systems/folks'
import { happen } from '../src/engine/systems/happen'
import { doing, meetPerson } from '../src/engine/systems/people'
import { startWork } from '../src/engine/systems/past'
import { entryStanding } from '../src/engine/standing'
import { where } from '../src/engine/systems/rentals'
import { emptyClaims } from '../scripts/claims'
import { upgrade } from '../src/save/format'
import { Rng } from '../src/engine/rng'
import type { GameEvent, Life, Person } from '../src/engine/types'
import { babySetup } from './helpers'

const mom = (life: Life) => life.people.find(p => p.role === 'mother')!
const steady = (life: Life, p: Person, careerId = 'corporate_finance', level = 1) => { startWork(life, p, { careerId, level, pay: 70000 }, new Rng(1), 'test'); return p }
/** One event, with an outcome picked, about a mother with a job. */
function play(id: string, option: number, outcome: number, setUp: (life: Life) => void = () => {}) {
  const life = newLife(babySetup({ wealth: 'middle' }), 11)
  life.age = life.turn = 12
  life.people = life.people.filter(p => p.role === 'mother')
  steady(life, mom(life))
  setUp(life)
  const e = structuredClone(findEvent(id)!) as GameEvent
  const list = (e.choices ? e.choices[option] : e).outcomes!
  const o = { ...list[outcome], p: 1 }
  const ctx = { parentRole: 'mother', parentId: mom(life).id, friend: life.people.find(p => p.role === 'friend')?.name.split(' ')[0] ?? '', friendId: life.people.find(p => p.role === 'friend')?.id ?? '' }
  if (e.start) happen(life, e.start, ctx, new Rng(2), () => 0)
  if (o.fx?.who) happen(life, o.fx.who, ctx, new Rng(3), () => 0)
  return life
}

describe('events change the person they name', () => {
  it('a layoff that ends in the spring leaves her in a new job at a new place, for a little less', () => {
    const life = play('laid_off', 0, 0)
    const m = mom(life)
    expect(m.work!.pay).toBeLessThan(70000)
    expect(doing(m)).not.toBe('Between jobs')
    const [before, now] = m.past!.work.slice(-2)
    expect(before).toMatchObject({ to: m.age, end: 70000, why: HAPPEN.why.laidoff })
    expect(now).toMatchObject({ from: m.age, to: null })
    expect(now.at).not.toBe(before.at)
  })
  it('a layoff that took most of a year shows between jobs until the next year', () => {
    const life = play('laid_off_early', 0, 1)
    expect(doing(mom(life))).toBe('Between jobs')
    for (let i = 0; i < 2 && !mom(life).work; i++) advanceYear(life)
    expect(mom(life).work).toBeTruthy()
  })
  it('a promotion is the next real title on her own ladder', () => {
    const life = play('better_job', 0, 0)
    expect(doing(mom(life))).toBe(careerById('corporate_finance').levels[2].title)
    expect(mom(life).work!.pay).toBeGreaterThan(70000)
  })
  it('a parent with no job cannot be laid off, and one at the top cannot be promoted', () => {
    const life = newLife(babySetup({ wealth: 'middle' }), 11)
    life.age = life.turn = 12
    for (const p of parentsNow(life)) { p.was = p.work ?? undefined; p.work = null; delete p.atHome }
    expect(meets(life, findEvent('laid_off')!.when)).toBe(false)
    expect(meets(life, findEvent('better_job')!.when)).toBe(false)
    steady(life, mom(life))
    expect(meets(life, findEvent('laid_off')!.when)).toBe(true)
    mom(life).work!.level = careerById('corporate_finance').levels.length - 1
    expect(meets(life, findEvent('better_job')!.when)).toBe(false)
  })
  it('a friend who marries at an event is married on their page', () => {
    const life = play('friend_wedding', 0, 0, l => { l.age = 28; steady(l, meetPerson(l, 'friend', 'he', 'Ben Ortiz', 28, 80)) })
    const f = life.people.find(p => p.role === 'friend')!
    expect(f.mate).toBeTruthy()
    expect(f.story!.at(-1)!.text).toContain('Married')
  })
  it('the same person is picked all the way through the game itself', () => {
    const life = newLife(babySetup({ wealth: 'working' }), 21)
    life.age = life.turn = 10
    for (const p of parentsNow(life)) steady(life, p)
    const n = parentsNow(life).map(p => p.past!.work.length)
    fire(life, findEvent('laid_off')!)
    resolveEvent(life, 'laid_off', '0', life.pending.at(-1)!.ctx!)
    expect(parentsNow(life).map(p => p.past!.work.length)).not.toEqual(n)
  })
  it('no event claims a change it does not make, and the check catches one that does', () => {
    expect(emptyClaims(EVENTS, HAPPEN)).toEqual([])
    const bad = { id: 'x', text: 'Your mother got laid off on Tuesday.', outcomes: [{ text: 'It was a long year.' }] }
    expect(emptyClaims([bad], HAPPEN)).toHaveLength(1)
    expect(emptyClaims([{ ...bad, start: [{ who: 'parent', did: 'laidoff' }] }], HAPPEN)).toHaveLength(0)
  })
})

describe('parents have normal careers', () => {
  const lives = Array.from({ length: 24 }, (_, i) => {
    const life = newLife(babySetup({ wealth: (['poor', 'working', 'middle', 'upper', 'rich'] as const)[i % 5] }), 900 + i)
    const start = parentsNow(life).map(p => ({ p, pay: p.work?.pay ?? 0, idle: p.work === null && !p.atHome, out: 0, most: 0 }))
    for (let y = 0; y < 18 && !life.dead; y++) {
      life.pending = []
      advanceYear(life)
      for (const s of start) { s.out = doing(s.p) === 'Between jobs' ? s.out + 1 : 0; s.most = Math.max(s.most, s.out) }
    }
    return { life, start }
  })
  it('nobody starts between jobs or stays there past two years', () => {
    for (const { start } of lives) for (const s of start) { expect(s.idle).toBe(false); expect(s.most).toBeLessThanOrEqual(2) }
  })
  it('almost everybody who worked the whole time got raises, and every title shows its pay', () => {
    const worked = lives.flatMap(l => l.start).filter(s => s.pay && s.p.alive && s.p.work && s.p.past!.work.every(j => j.why !== HAPPEN.why.laidoff))
    expect(worked.filter(s => s.p.work!.pay > s.pay).length / worked.length).toBeGreaterThan(0.9)
    for (const s of worked) for (const j of s.p.past!.work) for (const x of j.steps) expect(x.pay).toBeGreaterThan(5000)
  })
  it('starts each family inside the level that was picked, and moves it slowly', () => {
    for (const { life } of lives) expect(life.folks!.home.hood).toBeTruthy()
    const life = newLife(babySetup({ wealth: 'upper' }), 5)
    for (const p of parentsNow(life)) { p.was = p.work ?? undefined; p.work = null; p.out = p.age }
    folksYear(life)
    expect(life.wealth).toBe('upper')
  })
  it('spreads jobs evenly, so no kind of work is common', () => {
    for (const row of LOVE.work) expect(new Set(Object.values(row.careers)).size).toBe(1)
  })
  it('lives in the neighborhood the family home is in', () => {
    const life = newLife(babySetup({ wealth: 'middle' }), 77)
    expect(where(life).hood).toBe(life.folks!.home.hood)
    expect(folksHood(life).name).toBe(life.folks!.home.hood)
  })
})

describe('a parent in the field', () => {
  it('lowers the bar for network and grades, and nothing else', () => {
    const life = newLife(babySetup({ wealth: 'middle' }), 11)
    for (const p of parentsNow(life)) { p.past!.work = []; steady(life, p, 'chef', 0); p.past!.work = p.past!.work.slice(-1) }
    const banking = careerById('investment_banking')
    const read = () => entryStanding(life, banking, 0).needs
    const before = read()
    steady(life, mom(life), 'investment_banking', 1)
    mom(life).rel = 60
    expect(parentIn(life, 'investment_banking')).toBe(mom(life))
    const after = read()
    expect(after.some(n => n.label === 'Family')).toBe(true)
    const need = (l: typeof before, k: string) => l.find(n => n.label === k)?.need
    expect(Number(need(after, 'GPA'))).toBeLessThan(Number(need(before, 'GPA')))
    for (const k of ['Education', 'Degree', 'Major']) expect(need(after, k)).toBe(need(before, k))
  })
})

describe('old saves', () => {
  it('gives a parent stuck between jobs work or a retirement, keeps what is on the page, and does not move the family', () => {
    const raw = JSON.parse(readFileSync('tests/fixtures/save-v36.json', 'utf8'))
    const life = raw.life ?? raw
    const p = life.people.find((x: Person) => x.role === 'mother' && x.alive)
    Object.assign(p, { age: 50, work: null })
    delete p.was
    if (p.past) for (const s of p.past.work) { s.from = Math.min(s.from, 40); s.to = 44; s.why ??= 'Laid off' }
    const kept = structuredClone(p.past?.work ?? []) as { at: string; from: number; to: number }[]
    const wealth = life.wealth
    const now = upgrade(life)
    const m = now.people.find(x => x.id === p.id)!
    expect(doing(m)).not.toBe('Between jobs')
    expect(m.work!.pay).toBeGreaterThan(5000)
    kept.forEach((s, i) => expect(m.past!.work[i]).toMatchObject({ at: s.at, from: s.from, to: s.to }))
    for (const s of m.past!.work) for (const x of s.steps) expect(x.pay).toBeGreaterThan(0)
    expect(now.wealth).toBe(wealth)
    expect(now.folks!.home.name).toBeTruthy()
  })
})
