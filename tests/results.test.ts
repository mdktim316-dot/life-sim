import { describe, expect, it } from 'vitest'
import { newLife, randomSetup, step, type Action, type Life } from '../src/engine'
import { hash, Rng } from '../src/engine/rng'
import { refusal, resultOf, settingLine, type Result } from '../src/engine/result'
import { findListing, listings } from '../src/engine/systems/dealers'
import { moves } from './mash'
import { grad, worker } from './helpers'

const odd = /undefined|NaN|[{}]|\.\.|  /
const words = (r: Result) => [r.stamp, r.title, r.why ?? '', ...r.story, ...r.changes.flatMap(c => [c.label, c.from, c.to, c.by]), ...r.needs.flatMap(n => [n.label, n.need, n.have, n.tip ?? ''])].filter(Boolean).join(' | ')

describe('every action', () => {
  it('ends with a clear answer', () => {
    const answered = new Set<string>()
    const silent = new Set<string>()
    const unlogged = new Set<string>()
    for (let seed = 1; seed <= 16; seed++) {
      const rng = new Rng(hash(`answers|${seed}`))
      let life = newLife(randomSetup(seed), seed)
      const act = (a: Action) => {
        const r = step(life, a)
        if (r.error) {
          const no = refusal(life, a, r.error)
          expect(no.story.length + no.needs.length, `${a.t}: ${r.error}`).toBeGreaterThan(0)
          expect(words(no), a.t).not.toMatch(odd)
          return
        }
        const [was, now] = [life, r.state]
        life = now
        if (a.t === 'age' || now.dead) return
        const said = resultOf(was, now, a)
        const line = said ? null : settingLine(now, a)
        if (said) expect(words(said), a.t).not.toMatch(odd)
        if (said && !said.story.length && a.t !== 'inspect') unlogged.add(a.t === 'choose' ? `card: ${was.pending[0].kind} ${said.pick}` : a.t)
        if (said?.tone === 'bad' && a.t !== 'choose') expect(said.needs.length + (said.why?.length ?? 0), a.t).toBeGreaterThan(0)
        if (line) expect(line, a.t).not.toMatch(odd)
        if (said || line || now.pending.length > was.pending.length || (a.t === 'choose' && now.pending[0] && now.pending[0].id !== was.pending[0].id)) answered.add(a.t)
        else if (JSON.stringify({ ...was, history: 0 }) !== JSON.stringify({ ...now, history: 0 })) silent.add(a.t)
      }
      while (!life.dead) {
        for (let i = 0; i < 4 && !life.dead; i++) {
          let guard = 0
          while (life.pending.length && guard++ < 40) act({ t: 'choose', option: rng.pick(life.pending[0].options.filter(o => !o.disabled)).id })
          if (i < 3) act(rng.pick(moves(life, rng)))
        }
        if (life.age === 24 || life.age === 40) life.money.cash += 150000
        act({ t: 'age' })
      }
    }
    expect([...silent]).toEqual([])
    // And the log keeps a line of every one
    expect([...unlogged]).toEqual([])
    // Enough of them went through for that to mean something
    expect(answered.size).toBeGreaterThan(45)
  })
})

describe('a loan', () => {
  const lot = (life: Life) => listings(life, 'new').sort((a, b) => a.price - b.price)
  const apply = (life: Life, listing: string) => {
    const a: Action = { t: 'buyCar', listing, pay: 'loan', down: 0, months: 60, tradeIn: null }
    const r = step(life, a)
    return { r, said: resultOf(life, r.state, a)! }
  }
  it('says yes with the payment and the reason', () => {
    const life = worker({ pay: 120000 })
    life.credit = 760
    const { r, said } = apply(life, lot(life)[0].id)
    expect(r.state.garage).toHaveLength(1)
    expect(said).toMatchObject({ tone: 'good', stamp: 'Loan approved', needs: [] })
    expect(said.changes.map(c => c.label)).toContain('Loan payments a month')
    expect(said.why).toContain('760')
    expect(said.big?.kind).toBe('car')
  })
  it('says no with what was missing, and the log remembers', () => {
    const life = grad()
    const l = lot(life).at(-1)!
    const { r, said } = apply(life, l.id)
    expect(r.error).toBeUndefined()
    expect(r.state.garage).toHaveLength(0)
    expect(findListing(r.state, l.id)).toBeTruthy()
    expect(said).toMatchObject({ tone: 'bad', stamp: 'Loan denied', stay: 'Keep looking' })
    expect(said.needs.length).toBeGreaterThan(0)
    expect(r.state.log.at(-1)!.text).toContain('turned you down')
  })
})
