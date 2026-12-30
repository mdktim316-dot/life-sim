import { describe, expect, it } from 'vitest'
import { newLife, randomSetup, step, type Life } from '../src/engine'
import { EVENTS, LOVE, MEET, findEvent } from '../src/engine/data'
import { appeal, looksLeft, scenesOpen } from '../src/engine/systems/love'
import { mateOf } from '../src/engine/systems/people'
import { apart } from '../scripts/stakes'
import { grad, nextAction, worker } from './helpers'

const pass = (life: Life) => { const card = life.pending[0]; const s = MEET.scenes.find(x => x.id === card.data?.scene); return s ? { t: 'choose' as const, option: String(s.choices.findIndex(c => c.as === 'pass') >= 0 ? s.choices.findIndex(c => c.as === 'pass') : 2) } : nextAction(life) }

describe('meeting someone', () => {
  it('has at least 40 ways, in every part of a life', () => {
    expect(MEET.scenes.length).toBeGreaterThanOrEqual(40)
    for (const p of MEET.places) expect(MEET.scenes.filter(s => (MEET.put[s.place] ?? s.place) === p.id).length, p.id).toBeGreaterThan(5)
    const labels = MEET.scenes.flatMap(s => s.choices.map(c => c.label))
    expect(new Set(labels).size).toBe(labels.length)
  })
  it('turns up by itself at most twice, and never the same scene twice', () => {
    for (let seed = 1; seed <= 12; seed++) {
      let life = grad({}, seed)
      const scenes: string[] = []
      while (!life.dead && life.age < 80) {
        const card = life.pending[0]
        if (card?.kind === 'meet') scenes.push(card.data!.scene as string)
        life = step(life, card ? pass(life) : { t: 'age' }).state
      }
      expect(scenes.length).toBeLessThanOrEqual(MEET.auto.most)
      expect(new Set(scenes).size).toBe(scenes.length)
    }
  })
  it('never turns up when dating is off, and going out turns it on', () => {
    for (let seed = 1; seed <= 6; seed++) {
      let life = step(grad({}, seed), { t: 'dating', on: false }).state
      expect(life.love.off).toBe(true)
      expect(EVENTS.some(e => e.when.partner?.includes('none'))).toBe(true)
      while (!life.dead && life.age < 60) {
        expect(life.pending[0]?.kind).not.toBe('meet')
        expect(findEvent(life.pending[0]?.eventId)?.when.partner?.includes('none') ?? false).toBe(false)
        life = step(life, nextAction(life)).state
      }
    }
    const life = step(step(worker(), { t: 'dating', on: false }).state, { t: 'goOut', place: 'city' }).state
    expect(life.love.off).toBeUndefined()
    expect(life.pending[0].kind).toBe('meet')
  })
  it('lets you look twice a year, only for adults who are single', () => {
    let life = worker()
    for (let n = 0; n < MEET.looks; n++) {
      life = step(life, { t: 'goOut', place: 'city' }).state
      life = step(life, pass(life)).state
    }
    expect(looksLeft(life)).toBe(0)
    expect(step(life, { t: 'goOut', place: 'city' }).error).toBeTruthy()
    const kid = worker()
    kid.age = 17
    expect(step(kid, { t: 'goOut', place: 'city' }).error).toBeTruthy()
  })
  it('puts every scene in front of somebody it fits, with every word filled in', () => {
    const done = new Set<string>()
    for (let seed = 1; seed <= 40 && done.size < 30; seed++) {
      const life = worker({ seed })
      life.age = life.turn = 24 + (seed % 40)
      life.people.push({ id: 'f', role: 'friend', name: 'Omar Reyes', pronoun: 'he', age: 30, rel: 70, alive: true, trait: 'funny' })
      for (const place of MEET.places) {
        if (!scenesOpen(life, place.id).length) continue
        const next = step(life, { t: 'goOut', place: place.id }).state
        const card = next.pending[0]
        const who = card.data!.who as { trait: string; pronoun: string }
        const scene = MEET.scenes.find(s => s.id === card.data!.scene)!
        done.add(scene.id)
        expect(scene.who).toContain(who.trait)
        expect(who.pronoun).not.toBe(life.pronoun)
        expect(card.title + card.text + JSON.stringify(card.options)).not.toMatch(/[{}](?!")(?=[a-zA-Z])|undefined/)
        for (const o of card.options) {
          const after = step(next, { t: 'choose', option: o.id }).state
          expect(after.log.length).toBeGreaterThan(next.log.length)
          if (scene.choices[Number(o.id)].as === 'friend') expect(after.people.filter(p => p.role === 'friend').length).toBe(2)
          if (scene.choices[Number(o.id)].as === 'pass') expect(mateOf(after)).toBeFalsy()
        }
      }
    }
    expect(done.size).toBeGreaterThan(20)
  })
  it('works more often when the way you ask suits who they are', () => {
    let fit = 0, not = 0, fitN = 0, notN = 0
    for (let seed = 1; seed <= 260; seed++) {
      const next = step(worker({ seed }), { t: 'goOut', place: 'city' }).state
      const card = next.pending[0]
      const scene = MEET.scenes.find(s => s.id === card.data!.scene)!
      const who = card.data!.who as unknown as Parameters<typeof appeal>[1]
      scene.choices.forEach((c, i) => {
        if (c.as !== 'ask') return
        const yes = mateOf(step(next, { t: 'choose', option: String(i) }).state) ? 1 : 0
        if (c.likes!.includes(who.trait)) { fit += yes; fitN++ } else { not += yes; notN++ }
      })
    }
    expect(fit / fitN).toBeGreaterThan(not / notN + 0.1)
  })
})

describe('growing up', () => {
  it('stops two or three times before 11, and only for something that shapes a life', () => {
    for (let seed = 1; seed <= 40; seed++) {
      let life = newLife(randomSetup(seed * 77), seed * 77)
      let cards = 0
      while (life.age < 11 && !life.dead) {
        const card = life.pending[0]
        if (card && life.age <= 10) { cards++; expect(findEvent(card.eventId)?.shapes, card.title).toBe(true) }
        life = step(life, nextAction(life)).state
      }
      expect(cards).toBeLessThanOrEqual(3)
    }
  })
})

describe('pop-ups', () => {
  it('have choices that lead somewhere different', () => {
    for (const e of EVENTS) if (e.choices) expect(apart(e), e.id).toBeGreaterThanOrEqual(4)
  })
  it('have three ways to bring up every big talk', () => {
    for (const list of Object.values(LOVE.cards)) expect(new Set(list).size).toBeGreaterThanOrEqual(3)
  })
})
