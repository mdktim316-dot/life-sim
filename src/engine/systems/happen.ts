// What an event does to somebody by name. The text says it happened, so their job, page, history and money change to match.
import { HAPPEN, PEOPLE, careerById } from '../data'
import type { Rng } from '../rng'
import type { Happen, Life, Person } from '../types'
import { clamp, round } from '../util'
import { sendOff, gone } from './contacts'
import { staffGoes } from './crew'
import { moveFolks, sellCar } from './folks'
import { leaveWork, startWork } from './past'
import { findWork, firstName, freshName, nextRung, retire, stepUp, them, traitOf } from './people'

type Ctx = Record<string, string>
const put = (text: string, w: Ctx) => text.replace(/\{(\w+)\}/g, (_, k: string) => w[k] ?? '')
const W = HAPPEN.why

/** The person an event picked. The id is kept with the story, so every part is about the same one. */
export function whoIs(life: Life, who: Happen['who'], ctx: Ctx): Person | undefined {
  const id = ctx[`${who}Id`]
  if (id) return life.people.find(p => p.id === id && p.alive)
  // Cards from an older save only kept the names
  const role = { parent: [ctx.parentRole], friend: ['friend'], sibling: ['sibling'], found: ['sibling'], partner: ['partner', 'fiance', 'spouse'], kid: ['child'], coworker: [], boss: [] }[who] as string[]
  return life.people.find(p => p.alive && role.includes(p.role) && (who === 'parent' || firstName(p) === ctx[who]))
}
/** Whether somebody could be the one a card is about. */
export function fits(p: Person, spot: string): boolean {
  const own = p.work ? !!careerById(p.work.careerId).selfEmployed : false
  switch (spot) {
    case 'works': return !!p.work && !own && !p.kid?.firm
    case 'rises': return !!p.work && nextRung(p) !== null
    case 'plant': return !!p.work && !own && HAPPEN.plant.includes(p.work.careerId)
    case 'retired': return !p.work && p.retired !== undefined
    case 'single': return p.age >= 21 && !p.mate
    default: return true
  }
}
export function tellStory(p: Person, text: string) {
  if (p.story?.at(-1)?.text === text) return
  p.story = [...(p.story ?? []), { age: p.age, text }].slice(-12)
}

export function happen(life: Life, list: Happen[], ctx: Ctx, rng: Rng, amount: (a: string) => number) {
  for (const h of list) {
    if (h.who === 'coworker' || h.who === 'boss') { atWork(life, h, ctx, rng); continue }
    const p = whoIs(life, h.who, ctx)
    if (p) toPerson(life, p, h, ctx, rng, amount)
  }
}
function toPerson(life: Life, p: Person, h: Happen, ctx: Ctx, rng: Rng, amount: (a: string) => number) {
  const why = h.why ? put(h.why, ctx) : ''
  const say = (text: string, w: Ctx = {}) => tellStory(p, put(text, { ...ctx, them: them(p)[1], ...w }))
  if (h.note) say(h.note)
  switch (h.did) {
    case 'laidoff':
    case 'quit':
      leaveWork(life, p, why || W[h.did])
      if (h.pay && p.was) p.back = h.pay
      return
    case 'back': {
      // They found something by the end of the same year
      const was = p.was ?? p.work ?? findWork(life, 'working', p.age, traitOf(p).drive, rng)
      return startWork(life, p, { ...was, pay: round(was.pay * (h.pay ?? 0.97), 100) }, rng, W.laidoff, h.mine ? life.career.job?.employer : undefined)
    }
    case 'job': {
      const was = p.work ?? p.was ?? p.atHome?.job ?? findWork(life, 'working', p.age, traitOf(p).drive, rng)
      const base = p.pension ? p.pension / 0.4 : was.pay
      return startWork(life, p, { careerId: h.career ?? was.careerId, level: h.career ? 0 : was.level, pay: round(base * (h.pay ?? 1), 100), ...(h.title ? { title: put(h.title, ctx) } : was.title && !h.career ? { title: was.title } : {}) }, rng, why || W.back, h.at)
    }
    case 'lead': {
      // In charge of something now: the top half of their own ladder
      const was = p.work ?? p.was ?? findWork(life, 'middle', p.age, traitOf(p).drive, rng)
      const def = careerById(was.careerId)
      const w = { ...was, level: Math.max(was.level, Math.min(def.levels.length - 1, Math.max(1, def.levels.length - 2))) }
      if (w.level > was.level) { w.level--; const q = { ...p, work: w }; stepUp(life, q, rng) }
      return startWork(life, p, w, rng, W.back)
    }
    case 'tried':
      startWork(life, p, { careerId: h.career!, level: 0, pay: round((p.work ?? p.was)!.pay * 0.4, 100), title: h.title }, rng, why || W.back)
      return leaveWorkFor(life, p)
    case 'up':
      if (nextRung(p) !== null) stepUp(life, p, rng)
      return
    case 'raise':
      if (p.work) p.work.pay = round(p.work.pay * h.pay!, 100)
      return
    case 'retire':
      if (p.work) leaveWork(life, p, W.retire)
      if (!p.kid) retire(p)
      return
    case 'wed': {
      const pr = rng.weighted(['she', 'he'] as const, x => (x === p.pronoun ? 0.08 : 1))
      p.mate = `${h.mate ? put(h.mate, ctx) : freshName(life, pr, rng)} ${rng.pick(PEOPLE.last)}`
      return say(HAPPEN.notes.wed, { mate: p.mate })
    }
    case 'split': {
      const both = life.people.filter(x => x.alive && ['mother', 'father'].includes(x.role))
      for (const x of both) { const other = both.find(y => y !== x); if (other) tellStory(x, put(HAPPEN.notes.split, { other: firstName(other) })) }
      if (life.folks) life.folks.apart = true
      return
    }
    case 'home':
      if (p.role === 'mother' || p.role === 'father') moveFolks(life, h.way ?? 'down', rng)
      return
    case 'car': return sellCar(life)
    case 'money': {
      const by = amount(h.cash!)
      if (life.folks) life.folks.saved = Math.max(0, Math.round(life.folks.saved + by))
      if (p.estate !== undefined) p.estate = Math.max(0, Math.round(p.estate + by))
      return
    }
    case 'ill':
      if (!h.note) say(HAPPEN.notes.ill)
      if (h.bad) p.frail = true
      return
    default: return
  }
}
/** A business that closed the same year. The old line of work is what they go back to. */
function leaveWorkFor(life: Life, p: Person) {
  const before = p.past!.work.at(-2)
  const pay = p.work!.pay
  leaveWork(life, p, W.closed)
  if (before) {
    const def = careerById(before.careerId)
    const level = clamp(def.levels.findIndex(l => l.title === before.steps.at(-1)!.title), 0, def.levels.length - 1)
    p.was = { careerId: before.careerId, level, pay: before.end ?? pay, ...(def.levels[level].title === before.steps.at(-1)!.title ? {} : { title: before.steps.at(-1)!.title }) }
  }
}
function atWork(life: Life, h: Happen, ctx: Ctx, rng: Rng) {
  if (h.who === 'coworker' && ctx.staffId) { if (h.did === 'left') staffGoes(life, ctx.staffId); return }
  const c = h.who === 'boss' ? life.contacts.find(x => x.name === ctx.boss) : life.contacts.find(x => x.id === ctx.coworkerId)
  if (!c) return
  const mine = life.career.job?.employer
  if (h.did === 'left') { if (c.now) sendOff(life, c, {}, rng) }
  else if (h.did === 'own') sendOff(life, c, { title: h.title, at: 'a place of their own' }, rng)
  else if (h.did === 'out') sendOff(life, c, { title: 'Between jobs', at: 'nowhere right now' }, rng)
  else if (h.did === 'lead') sendOff(life, c, { title: 'Head of the office', at: ctx.client || 'a good company', pay: 1.3 }, rng)
  else if (h.did === 'vp') sendOff(life, c, { title: 'Vice president', pay: 1.5, stays: true }, rng)
  else if (h.did === 'mine' && mine) sendOff(life, c, { title: careerById(c.careerId).levels[Math.max(0, (life.career.job!.level) - 2)]?.title ?? c.title, at: mine }, rng)
  else if (h.did === 'retire') gone(life, c)
}
