import { describe, expect, it } from 'vitest'
import { newLife, type Life, type Person } from '../src/engine'
import { hash, Rng } from '../src/engine/rng'
import { campuses, gradPlaces, pickCollege, pickGrad } from '../src/engine/systems/campus'
import { babySetup } from './helpers'

const kid = (n: number, smarts: number, trait = 'funny') => ({ id: `k${n}`, role: 'child', name: `Kid${n} Hale`, pronoun: n % 2 ? 'she' : 'he', age: 18, rel: 70, alive: true, trait, kid: { fund: 0, stats: { smarts, discipline: smarts, happiness: 70, health: 70, looks: 50 } } }) as unknown as Person
const family = (seed: number, smarts: number, n = 4) => {
  const life: Life = newLife(babySetup({ city: 'indianapolis' }), seed)
  life.people = []
  return Array.from({ length: n }, (_, i) => {
    const p = kid(i, smarts)
    life.people.push(p)
    const got = pickCollege(life, p, smarts, 'middle', new Rng(hash(`${seed}|${i}`)))
    p.kid!.degree = got.name
    p.kid!.college = got.name
    const grad = pickGrad(life, p, 'law', new Rng(hash(`${seed}|${i}|g`)))
    p.kid!.degree = grad
    return { ...got, grad }
  })
}
const FAMILIES = Array.from({ length: 150 }, (_, i) => family(i, 74))

describe('where your kids go to school', () => {
  it('draws on a wide list', () => {
    const all = FAMILIES.flat()
    const count = (names: string[]) => Math.max(...[...new Set(names)].map(n => names.filter(x => x === n).length)) / names.length
    expect(new Set(all.map(k => k.name)).size).toBeGreaterThan(80)
    expect(count(all.map(k => k.name))).toBeLessThan(0.2)
    expect(new Set(all.map(k => k.grad)).size).toBeGreaterThan(25)
    expect(count(all.map(k => k.grad))).toBeLessThan(0.2)
  })
  it('sends siblings to different places, with the odd one following', () => {
    const same = (f: { name: string }[]) => new Set(f.map(k => k.name)).size < f.length
    const share = FAMILIES.filter(same).length / FAMILIES.length
    expect(share).toBeGreaterThan(0.05)
    expect(share).toBeLessThan(0.45)
    expect(FAMILIES.some(f => new Set(f.map(k => k.name)).size === 1)).toBe(false)
  })
  it('only picks a school that would take them', () => {
    const tier = (name: string) => campuses('IN').find(c => c.name === name)!.tier
    for (let i = 0; i < 60; i++) {
      expect(Math.max(...family(i, 66).map(k => tier(k.name)))).toBe(1)
      for (const k of family(i, 90)) expect(tier(k.name)).toBeGreaterThan(0)
    }
    expect(Array.from({ length: 60 }, (_, i) => family(i, 90)).flat().filter(k => k.type === 'ivy').length).toBeGreaterThan(40)
  })
  it('knows more than one place for every graduate program', () => {
    for (const p of ['med', 'law', 'dental', 'vet']) expect(gradPlaces(p).length, p).toBeGreaterThan(20)
  })
})
