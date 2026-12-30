import { readFileSync, readdirSync } from 'node:fs'
import { describe, expect, it } from 'vitest'
import { newLife, randomSetup, rollField, step, type Life } from '../src/engine'
import { NEWS } from '../src/engine/data'
import { newsOf } from '../src/engine/result'
import { accident, carsYear } from '../src/engine/systems/cars'
import { around, breakUp } from '../src/engine/systems/love'
import { mateOf } from '../src/engine/systems/people'
import { birthSetup, unpack } from '../src/save/format'
import { babySetup, nextAction, worker } from './helpers'

const last = (life: Life) => { const i = life.log.findLastIndex(e => e.big?.kind === 'news'); return i < 0 ? null : newsOf(life, i) }
const engine = (dir = 'src/engine'): string => readdirSync(dir, { withFileTypes: true }).map(f => (f.isDirectory() ? engine(`${dir}/${f.name}`) : readFileSync(`${dir}/${f.name}`, 'utf8'))).join('\n')

describe('news that stops the year', () => {
  it('tells you when the car is stolen, and what the insurance did about it', () => {
    let seen = 0
    for (let seed = 1; seed < 4000 && seen < 3; seed++) {
      const life = worker({ seed })
      if (!life.garage.length) life.garage = [structuredClone(unpack(readFileSync('tests/fixtures/save-v12.json', 'utf8')).garage[0])]
      const n = life.garage.length
      carsYear(life)
      const card = last(life)
      if (card?.stamp !== 'Stolen') continue
      seen++
      expect(life.garage.length).toBe(n - 1)
      expect(card.tone).toBe('bad')
      expect(card.story.length).toBe(2)
      expect(card.story[0]).toContain('stole')
      expect(card.story[1]).toMatch(/Insurance paid|liability/)
      expect(card.big?.art).toBeTruthy()
      expect(card.next?.page).toBe('shopping')
    }
    expect(seen).toBe(3)
  })
  it('tells you when a crash takes the car, and when it only dents it', () => {
    const garage = unpack(readFileSync('tests/fixtures/save-v12.json', 'utf8')).garage
    for (const [severity, stamp] of [[0.95, 'Totaled'], [0.3, 'Crash']] as const) {
      const life = worker({ seed: 5 })
      life.garage = [structuredClone(garage[0])]
      accident(life, life.garage[0], false, severity)
      expect(last(life)?.stamp).toBe(stamp)
    }
  })
  it('tells you when you start seeing someone, and when it ends', () => {
    const life = worker({ seed: 9 })
    life.age = life.turn = 27
    life.stats = { ...life.stats, happiness: 100, health: 100, smarts: 100, looks: 100, discipline: 100, reputation: 100 }
    life.pending = [{ id: 'm', kind: 'meet', title: 'Someone new', text: '', options: [{ id: 'ask', label: 'Ask' }], data: { who: around(life)[0] as unknown as Record<string, unknown> } }]
    const after = step(life, { t: 'choose', option: 'ask' }).state
    const name = mateOf(after)!.name.split(' ')[0]
    expect(last(after)?.title).toBe(`You and ${name} are dating`)
    breakUp(after, true)
    expect(last(after)).toMatchObject({ title: `${name} broke up with you`, tone: 'bad' })
  })
  it('has words for everything the engine reports, and nothing left over', () => {
    const code = engine()
    for (const id of Object.keys(NEWS.items)) expect(code, id).toMatch(new RegExp(`'${id}'`))
    for (const [, id] of code.matchAll(/news\(life, '(\w+)'/g)) expect(NEWS.items[id], id).toBeTruthy()
  })
  it('fills in every blank, over whole lives, without stopping you every year', () => {
    let years = 0, cards = 0
    for (let seed = 40; seed < 46; seed++) {
      let life = newLife(babySetup({ pronoun: seed % 2 ? 'she' : 'he' }), seed)
      for (let i = 0; i < 4000 && !life.dead; i++) life = step(life, nextAction(life)).state
      years += life.age
      life.log.forEach((e, i) => {
        if (e.big?.kind !== 'news') return
        // The yearly card about your business or your investments is the one that comes every year
        if (!/^(biz|inv)_/.test(e.big.id ?? '')) cards++
        const r = newsOf(life, i)
        expect(`${r.title} ${r.story.join(' ')}`).not.toMatch(/undefined|[{}]/)
        expect(r.story.length).toBeGreaterThan(0)
      })
    }
    expect(cards).toBeGreaterThan(20)
    expect(cards / years).toBeLessThan(0.6)
  }, 60000)
})

describe('who is in a new life', () => {
  it('is female or male, however you roll it', () => {
    const seen = new Set<string>()
    for (let seed = 0; seed < 400; seed++) { seen.add(randomSetup(seed).pronoun); seen.add(rollField(randomSetup(seed), 'pronoun', seed).pronoun) }
    expect([...seen].sort()).toEqual(['he', 'she'])
    expect(birthSetup({ ...babySetup(), pronoun: 'they' }).pronoun).toMatch(/^(she|he)$/)
  })
  it('only ever meets she or he, and you only date the other one', () => {
    for (let seed = 60; seed < 64; seed++) {
      let life = newLife(babySetup({ pronoun: seed % 2 ? 'she' : 'he' }), seed)
      for (let i = 0; i < 4000 && !life.dead; i++) {
        for (const p of around(life)) expect(p.pronoun).toBe(life.pronoun === 'she' ? 'he' : 'she')
        life = step(life, nextAction(life)).state
      }
      expect(life.people.every(p => p.pronoun !== 'they')).toBe(true)
      for (const p of life.people) if (['partner', 'fiance', 'spouse', 'ex'].includes(p.role)) expect(p.pronoun).not.toBe(life.pronoun)
    }
  }, 60000)
  it('keeps everyone in an old save who they are', () => {
    const file = JSON.parse(readFileSync('tests/fixtures/save-v12.json', 'utf8'))
    file.life.pronoun = 'they'
    file.life.people[0].pronoun = 'they'
    const life = unpack(JSON.stringify(file))
    expect(life.pronoun).toBe('they')
    expect(life.people[0].pronoun).toBe('they')
    expect('want' in life.love).toBe(false)
    expect(step(life, nextAction(life)).error).toBeUndefined()
  })
})
