import { describe, expect, it } from 'vitest'
import { AGENTS, DEALERS, FIELDS, LADDERS } from '../src/engine/data'
import { chanceAt, internBoard } from '../src/engine/systems/intern'
import { homeListings } from '../src/engine/systems/homes'
import { listings } from '../src/engine/systems/dealers'
import { openingStanding, refreshOpenings } from '../src/engine/systems/career'
import { CAR_WAYS, CITY_WAYS, HOME_WAYS, carsThatFit, citiesBy, homesThatFit, internList, internWays, jobsThatFit, sortBy, whySame, type Way } from '../src/ui/sorts'
import type { Life } from '../src/engine'
import { grad } from './helpers'
import { newLife } from '../src/engine/create'
import { babySetup } from './helpers'

const student = (major: string, network = 70, gpa = 3.9, seed = 5): Life => {
  const life = newLife(babySetup(), seed)
  life.age = life.turn = 20
  life.edu.k12 = null
  life.edu.network = network
  life.edu.level = 'some'
  life.edu.current = { ...grad().edu.current, programId: 'in_state', schoolName: 'Purdue University', level: 'bachelor', major, credits: 60, gpaSum: gpa * 2, gpaYears: 2, yearlyCost: 20000, familyShare: 20000 } as Life['edu']['current']
  return life
}
const ids = (l: { id: string }[]) => l.map(x => x.id).join()

describe('internships', () => {
  const life = student('accounting')
  const all = internList(life)
  const ways = internWays(life)
  it('every choice gives a different list, even for somebody who qualifies for nearly all of them', () => {
    expect(all.filter(s => chanceAt(life, s.t).odds >= 1).length).toBeGreaterThan(all.length / 2)
    const [fit, chance, pay] = (['fit', 'chance', 'pay'] as const).map(k => ids(sortBy(all, ways[k])))
    expect(chance).not.toBe(pay)
    expect(fit).not.toBe(pay)
    expect(fit).not.toBe(chance)
  })
  it('best chance goes by the real odds and best pay by pay, across the whole board', () => {
    const l = student('accounting', 22, 3.1)
    const list = internList(l)
    const odds = sortBy(list, internWays(l).chance).map(s => chanceAt(l, s.t).odds)
    expect(odds).toEqual([...odds].sort((a, b) => b - a))
    expect(new Set(odds).size).toBeGreaterThan(1)
    const pay = sortBy(list, internWays(l).pay).map(s => s.pay)
    expect(pay).toEqual([...pay].sort((a, b) => b - a))
  })
  it('has something on the board for every kind of major', () => {
    for (const major of ['accounting', 'english', 'aerospace', 'nursing']) {
      expect(Object.values(internBoard(student(major))).flat().length).toBeGreaterThan(0)
    }
  })
  it('says why when a sort leaves the list alone', () => {
    const one: Way<{ id: string; n: number; m: number }> = { label: 'Best pay', value: [x => x.n] }
    const two: Way<{ id: string; n: number; m: number }> = { label: 'Best chance', value: [x => x.m] }
    expect(whySame([{ id: 'a', n: 2, m: 2 }, { id: 'b', n: 1, m: 1 }], one, two)).toBe('Best pay and best chance give the same order here.')
    expect(whySame([{ id: 'a', n: 1, m: 2 }, { id: 'b', n: 1, m: 1 }], one, two)).toContain('even on best pay')
    expect(whySame([{ id: 'a', n: 1, m: 2 }, { id: 'b', n: 2, m: 1 }], one, two)).toBe('')
  })
})
describe('homes, cars and cities', () => {
  const life = grad()
  life.money.cash = 60000
  const differs = <T extends { id: string }>(lists: T[][], ways: Record<string, Way<T>>) => {
    for (const a of Object.keys(ways)) for (const b of Object.keys(ways)) if (a < b) expect(lists.some(l => ids(sortBy(l, ways[a])) !== ids(sortBy(l, ways[b]))), `${a} and ${b}`).toBe(true)
  }
  const homes = AGENTS.map(a => homeListings(life, a.id))
  const cars = DEALERS.map(d => listings(life, d.id))
  it('every home sort moves the list', () => differs(homes, HOME_WAYS))
  it('every car sort moves the list', () => differs(cars, CAR_WAYS))
  it('every city sort moves the list', () => {
    const all = (Object.keys(CITY_WAYS) as (keyof typeof CITY_WAYS)[]).map(k => ids(citiesBy(k)))
    expect(new Set(all).size).toBe(all.length)
  })
  it('price and neighborhood filters leave out what does not fit', () => {
    const list = homes.find(l => new Set(l.map(x => x.hood)).size > 1)!
    const mid = [...list].sort((a, b) => a.price - b.price)[Math.floor(list.length / 2)].price
    expect(homesThatFit(life, list, String(mid), 'any').length).toBeLessThan(list.length)
    expect(homesThatFit(life, list, 'any', list[0].hood).every(l => l.hood === list[0].hood)).toBe(true)
    expect(homes.some(l => homesThatFit(life, l, 'can', 'any').length < l.length)).toBe(true)
    expect(cars.some(l => carsThatFit(life, l, 'cash').length < l.length)).toBe(true)
    expect(cars.some(l => carsThatFit(life, l, '20000').length < l.length)).toBe(true)
  })
})
describe('jobs', () => {
  it('each filter takes something off the board', () => {
    const life = grad()
    refreshOpenings(life)
    const all = life.career.openings.map(o => ({ o, s: openingStanding(life, o) }))
    const none = { ok: false, field: '', pay: 0 }
    expect(jobsThatFit(all, none)).toHaveLength(all.length)
    expect(jobsThatFit(all, { ...none, ok: true }).length).toBeLessThan(all.length)
    expect(jobsThatFit(all, { ...none, pay: 80000 }).length).toBeLessThan(all.length)
    const field = FIELDS.find(f => all.some(({ o }) => LADDERS[o.careerId].field === f.id))!.id
    expect(jobsThatFit(all, { ...none, field }).length).toBeLessThan(all.length)
  })
})
