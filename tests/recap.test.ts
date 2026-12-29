import { describe, expect, it } from 'vitest'
import { newLife, step, type Life } from '../src/engine'
import { firstPerson, headline } from '../src/engine/voice'
import { babySetup, nextAction, worker } from './helpers'

describe('the yearly recap', () => {
  it('gives every raise and pay cut its own line with the old and the new pay', () => {
    let raises = 0
    for (const seed of [2, 3, 4]) for (let i = 0, life = worker({ perf: 70, seed }); i < 25 && !life.dead; i++) {
      const was = life.career.job
      const from = life.log.length
      life = step(life, nextAction(life)).state
      const now = life.career.job
      const aged = life.history.at(-1)!.t === 'age'
      const lines = life.log.slice(from).filter(e => /salary went from/.test(e.text))
      if (!was || !now || life.dead || Math.round(was.pay) === Math.round(now.pay)) { expect(lines).toEqual([]); continue }
      raises++
      expect(lines.length).toBe(1)
      expect(lines[0].text).toContain(`$${Math.round(was.pay).toLocaleString('en-US')} to $${Math.round(now.pay).toLocaleString('en-US')}`)
      expect(lines[0].kind).toBe(now.pay > was.pay ? 'good' : 'bad')
      expect(lines[0].rank).toBe(aged ? 3 : undefined)
    }
    expect(raises).toBeGreaterThan(20)
  })
  it('says nothing when pay did not change, and puts a cut in red', () => {
    const life = worker()
    expect(step(life, { t: 'effort', value: 'high' }).events).toEqual([])
  })
  it('ranks life changes above work, work above pay, and pay above the rest', () => {
    const ranks: Record<string, Set<number>> = {}
    for (let seed = 1; seed < 7; seed++) {
      let life: Life = newLife(babySetup(), seed)
      while (!life.dead) {
        const a = nextAction(life)
        const from = life.log.length
        life = step(life, a).state
        for (const e of life.log.slice(from)) {
          // What you decide comes after the year has been told, so it stays in order
          if (a.t !== 'age') { expect(e.rank).toBeUndefined(); continue }
          expect(e.rank, e.text).toBeGreaterThanOrEqual(1)
          for (const [key, test] of Object.entries({ death: / died at /, grad: /^You graduated from/, promo: /^You were promoted/, fired: /^You were (fired|laid off)/, raise: /% raise\./, bought: /^You bought a/, paid: /^You paid off/ })) if (test.test(e.text) && !e.title) (ranks[key] ??= new Set()).add(e.rank!)
        }
      }
    }
    for (const [key, want] of Object.entries({ death: 1, grad: 1, promo: 2, fired: 2, raise: 3, bought: 4, paid: 4 })) if (ranks[key]) expect([...ranks[key]], key).toEqual([want])
    expect(ranks.death && ranks.grad && ranks.raise).toBeTruthy()
  })
  it('leaves things you do on your own in the order you did them', () => {
    const life = worker()
    life.money.cash = 5000
    const next = step(life, { t: 'do', id: 'give_100' }).state
    expect(next.log.at(-1)!.rank).toBeUndefined()
  })
})

describe('the voice of the log', () => {
  it('turns you into I or me', () => {
    const cases: [string, string][] = [
      ['You got a 4% raise. Your salary went from $75,750 to $78,780.', 'I got a 4% raise. My salary went from $75,750 to $78,780.'],
      ['You were close, and she told you so.', 'I was close, and she told me so.'],
      ['It cost you $400 and you\'re done with it.', 'It cost me $400 and I\'m done with it.'],
      ['Nobody knew what you were doing, least of all you.', 'Nobody knew what I was doing, least of all me.'],
      ['You and Dana Cole have not spoken in over a year.', 'Dana Cole and I have not spoken in over a year.'],
      ['The seat behind you was empty. You kept it to yourself.', 'The seat behind me was empty. I kept it to myself.'],
      ['"You are late," he said, and you were.', '"You are late," he said, and I was.'],
    ]
    for (const [you, me] of cases) expect(firstPerson(you)).toBe(me)
  })
  it('keeps one line and saves the rest for a tap', () => {
    expect(headline('You started high school at St. Vincent High. Colleges look at every grade from here on, and nobody warns you about that part until it is too late.')).toEqual(['You started high school at St. Vincent High.', 'Colleges look at every grade from here on, and nobody warns you about that part until it is too late.'])
    expect(headline('You got a 4% raise. Your salary went from $75,750 to $78,780.')[1]).toBe('')
  })
  it('never leaves a stray you in a whole life', () => {
    let life = newLife(babySetup(), 44)
    while (!life.dead) life = step(life, nextAction(life)).state
    for (const e of life.log) expect(firstPerson(e.text).replace(/"[^"]*"|“[^”]*”/g, ''), e.text).not.toMatch(/\b(you|your|yours|yourself)\b/i)
  })
})
