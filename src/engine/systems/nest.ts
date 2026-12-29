// Living with your parents, being asked to leave, and what happens when there is nowhere to go.
import { RENTALS, carName } from '../data'
import type { Life, Nest, Pending, Person } from '../types'
import { atLeast, judge, whole, type Need, type Standing } from '../req'
import { hash, Rng } from '../rng'
import { bump, clamp, money, parentsOf, say, tell, uid, news } from '../util'
import { firstName, mateOf, payOf, roleName, traitOf } from './people'
import { bare, fixPlace, moveInCost, rent, rentalStanding, rentals, short, sleepAt } from './rentals'
import { charge } from './wallet'

const N = RENTALS.nest
const closest = (life: Life) => [...parentsOf(life)].sort((a, b) => b.rel - a.rel)[0]
const their = (p: Person) => `your ${roleName(p).toLowerCase()}`
const Their = (p: Person) => `Your ${roleName(p).toLowerCase()}`

/** What your parents are like about this, worked out once. Calm parents wait longer. */
function makeNest(life: Life): Nest {
  const rng = new Rng(hash(`${life.seed}|nest`))
  const folks = parentsOf(life)
  const calm = folks.length ? folks.reduce((a, p) => a + traitOf(p).calm, 0) / folks.length : 0
  const style = rng.weighted(Object.keys(N.styles) as (keyof typeof N.styles)[], k => N.styles[k].weight * (k === 'strict' ? 1 - calm * 0.6 : k === 'firm' ? 1 : 1 + calm * 0.5))
  return { style, leave: N.styles[style].leave + rng.normal(0, N.spread) + calm * N.calm, stage: 'home', due: null, rent: 0, asked: 0 }
}
/** The age they start to mean it. School, work, chores and being close all buy time. */
export function patience(life: Life, n: Nest): number {
  const p = closest(life)
  const working = !!life.career.job || !!life.career.part
  const helped = life.memory.flags.helped_home
  return n.leave + (p ? clamp((p.rel - N.relFrom) / N.relPer, -N.relMost, N.relMost) : 0) + (life.edu.current ? N.studying : working ? N.working : N.idle) + (helped !== undefined && life.turn - helped <= 2 ? N.helping : 0) + (n.rent ? N.payingRent : 0) + (life.wealth === 'poor' ? N.poor : life.wealth === 'rich' ? N.rich : 0)
}
const card = (life: Life, step: string, title: string, text: string, options: Pending['options'], why?: string) => life.pending.push({ id: uid(life, 'p'), kind: 'nest', title, text, options, data: { step }, ...(why ? { why } : {}) })

/** Once a year while you live at home as an adult: rent, then a talk, then a date. */
export function nestYear(life: Life) {
  if (life.housing === 'couch') return couchYear(life)
  if (life.housing === 'homeless') return homelessYear(life)
  if (life.housing !== 'parents' || life.age < 18 || life.edu.k12) return
  if (!life.nest || life.nest.stage === 'gone') life.nest = { ...makeNest(life), asked: life.nest?.asked ?? 0 }
  const n = life.nest
  const p = closest(life)
  if (!p) {
    if (n.stage === 'notice') { if (n.due! <= life.turn) outCard(life, 'The house is sold', 'The new owners get the keys on Friday. Your room is a mattress and nine boxes.') }
    else {
      Object.assign(n, { stage: 'notice', due: life.turn + 1 })
      tell(life, 1, 'home', 'The family house is going on the market. You have a year to find somewhere else.')
      news(life, 'familyHouse')
    }
    return
  }
  // Nobody puts you out in the middle of a degree
  if (life.edu.current) { if (n.stage === 'notice') n.due = Math.max(n.due!, life.turn + 1); return }
  if (n.stage === 'notice') {
    if (n.due! <= life.turn) outCard(life, 'The boxes by the door', `${Their(p)} said a date, and today is the date. Your things are in boxes by the door, labeled in careful handwriting.`)
    return
  }
  const limit = patience(life, n)
  const working = !!life.career.job || !!life.career.part
  if (life.age >= limit) return talkCard(life, n, p)
  const asks = N.styles[n.style].rent || ((life.wealth === 'poor' || life.wealth === 'working') && n.style !== 'easy')
  if (asks && working && !n.rent && life.age >= 19 && n.asked < 1 && life.age >= Math.min(limit, 27) - 2.6) {
    n.asked++
    const share = roomShare(life)
    card(life, 'rent', 'An envelope on the fridge', `${Their(p)} has written "RENT" on an envelope and stuck it to the fridge. ${money(share)} a month. "You're grown," ${pronoun(p)} says. "Grown people pay."`, [
      { id: 'pay', label: `Put ${money(share)} in it`, detail: 'Every month. It buys you time here' },
      { id: 'chores', label: 'Offer to cook and fix things instead', detail: 'Works if the two of you are close' },
      { id: 'no', label: 'Say you are saving up to leave', detail: 'They will hold you to it' },
    ])
  }
}
const pronoun = (p: Person) => ({ she: 'she', he: 'he', they: 'they' })[p.pronoun]
const roomShare = (life: Life) => Math.round((rentals(life)[0].rent * N.rentShare * 1.6) / 25) * 25

function talkCard(life: Life, n: Nest, p: Person) {
  const working = !!life.career.job || !!life.career.part
  const line = { strict: `"I was out at eighteen," ${pronoun(p)} says. "It was good for me."`, firm: `"We love you," ${pronoun(p)} says. "You need to go."`, easy: `"It's time, I think," ${pronoun(p)} says, looking at the table and not at you.`, open: `"We should talk about the room," ${pronoun(p)} says.` }[n.style]
  card(life, 'talk', 'The talk at the kitchen table', `${Their(p)} turns the television off, which never happens. ${line}`, [
    { id: 'leave', label: 'Promise to be out by your next birthday', detail: 'One year to rent, buy or find a couch' },
    { id: 'more', label: 'Ask for two more years', detail: p.rel >= N.askAgain + 12 ? 'You are close. They will likely agree' : 'They may not agree' },
    ...(n.asked < 2 && n.style !== 'strict' ? [{ id: 'deal', label: working ? 'Offer to pay rent and stay' : 'Offer to run the house', detail: working ? `${money(roomShare(life))} a month` : 'Cooking, driving, the gutters' }] : []),
    { id: 'fight', label: 'Say this is your home too', detail: 'It will not go well' },
  ], life.career.job || life.age > 24 ? undefined : 'you are home all day with no job and no school')
}

/** The day you have to be gone, or the day the locks change. */
export function outCard(life: Life, title: string, text: string, why?: string) {
  if (life.pending.some(p => p.kind === 'nest')) return
  const room = rentals(life).find(r => rentalStanding(life, r).status === 'ready') ?? rentals(life)[0]
  const can = rentalStanding(life, room).status === 'ready'
  const pals = couches(life).filter(c => c.standing.status === 'ready').slice(0, 2)
  const mate = mateOf(life)
  const us = mate && life.love.together && payOf(mate) > 20000
  const car = life.garage[0]
  card(life, 'out', title, text, [
    ...(us ? [{ id: 'us', label: `Take what you and ${firstName(mate)} can get`, detail: `A ${short(room)} in ${room.hood}, ${money(room.rent)} a month` }] : []),
    { id: `rent:${room.id}`, label: `Take the ${short(room)} in ${room.hood}`, detail: `${money(moveInCost(life, room))} to move in, ${money(room.rent)} a month`, ...(can ? {} : { disabled: `You need ${money(moveInCost(life, room))}` }) },
    ...pals.map(c => ({ id: `couch:${c.p.id}`, label: `Ask ${firstName(c.p)} for the couch`, detail: 'For a year, at most' })),
    ...(car ? [{ id: 'car', label: `Sleep in the ${carName(car.modelId)}`, detail: 'Private, cold and hard on your back' }] : []),
    { id: 'shelter', label: 'Get in line at the shelter', detail: 'A bed, a locker and lights out at ten' },
  ], why)
}

export function resolveNest(life: Life, option: string, data: Record<string, unknown>) {
  const n = life.nest
  const p = closest(life)
  const warm = (by: number) => { for (const x of parentsOf(life)) x.rel = clamp(x.rel + by, 0, 100) }
  if (data.step === 'rent' && n && p) {
    if (option === 'pay') {
      n.rent = roomShare(life)
      warm(3)
      say(life, 'choice', `You put ${money(n.rent)} in the envelope. ${Their(p)} did not count it in front of you.`)
    } else if (option === 'chores') {
      const ok = p.rel >= N.askAgain
      if (ok) { life.memory.flags.helped_home = life.turn; warm(4) } else { n.rent = roomShare(life); warm(-2) }
      say(life, 'choice', ok ? `You cook four nights a week now. ${Their(p)} took the envelope down and kept the magnet.` : `${Their(p)} said thank you, that would be nice, and left the envelope where it was. You pay ${money(n.rent)} a month.`)
    } else {
      n.leave = Math.min(n.leave, life.age + 0.5 - (patience(life, n) - n.leave))
      say(life, 'choice', `"Good," said ${their(p)}. "When?" You will be having that conversation again soon.`)
    }
  } else if (data.step === 'talk' && n && p) {
    if (option === 'more' && p.rel >= N.askAgain) {
      Object.assign(n, { stage: 'notice', due: life.turn + 2 })
      say(life, 'choice', `${Their(p)} thought about it all through dinner and then said, "Two years. I'm writing it down."`)
    } else if (option === 'deal' && p.rel >= N.askAgain - 10) {
      n.asked = 2
      n.leave += 2.4
      if (life.career.job || life.career.part) n.rent = Math.max(n.rent, roomShare(life))
      life.memory.flags.helped_home = life.turn
      warm(3)
      say(life, 'choice', n.rent ? `You pay ${money(n.rent)} a month and you do the gutters. Nobody has said the word "leave" since.` : 'You do the cooking, the driving and the gutters. Nobody has said the word "leave" since.')
    } else {
      Object.assign(n, { stage: 'notice', due: life.turn + 1 })
      if (option === 'fight') { warm(-12); bump(life, 'stress', 7) } else if (option === 'leave') warm(2)
      say(life, option === 'leave' ? 'choice' : 'bad', option === 'leave' ? `You shook on it, which felt strange. You have until you are ${life.age + 1} to find a place.` : option === 'fight' ? `It got loud, and the neighbors turned their porch light on. You have until you are ${life.age + 1}.` : `They heard you out and said no. You have until you are ${life.age + 1} to find a place.`)
    }
  } else if (option.startsWith('rent:') && !rent(life, option.slice(5))) fixPlace(life)
  else if (option === 'us') {
    const r = rentals(life).find(x => x.kind === 'alone') ?? rentals(life)[0]
    life.housing = r.kind
    life.place = bare(r)
    charge(life, r.rent)
    say(life, 'home', `The two of you took a ${short(r)} in ${r.hood}. The first month went where it would fit.`)
  } else if (option.startsWith('couch:') && !askCouch(life, option.slice(6))) fixPlace(life)
  else {
    // Another card this year can take the car, the friend or the room before you get to this one
    const car = option === 'car' ? life.garage[0] : undefined
    sleepAt(life, car ? 'car' : 'shelter')
    bump(life, 'happiness', -9)
    bump(life, 'stress', 10)
    say(life, 'bad', car ? `You sleep in the ${carName(car.modelId)} now. You park near a gym, because the gym has showers.` : 'You sleep at a shelter now. You keep your papers in your shoes and your phone under you.')
  }
  fixPlace(life)
}

// ---- Somebody's couch ----
export interface Couch { p: Person; standing: Standing }
export const couches = (life: Life): Couch[] => life.people.filter(p => p.alive && ((p.role === 'friend' && p.age >= 18) || (p.role === 'sibling' && p.age >= 20 && p.work))).map(p => ({ p, standing: judge(couchNeeds(life, p)) })).sort((a, b) => b.p.rel - a.p.rel)
function couchNeeds(life: Life, p: Person): Need[] {
  const last = life.memory.flags[`couch_${p.id}`]
  const tired = last !== undefined && life.turn - last < 6
  return [atLeast('Closeness', p.role === 'sibling' ? 42 : 48, p.rel, 0, whole, 'Time together builds it'), ...(tired ? [{ label: 'Room for you', need: 'Yes', have: 'You already stayed there', ok: false, close: false, gap: 0 }] : [])]
}
export function askCouch(life: Life, who: string): string | null {
  const c = couches(life).find(x => x.p.id === who)
  if (!c) return 'They are not someone you can ask.'
  if (life.age < 18) return 'You live with your family until you are 18.'
  if (life.housing === 'barracks' || life.housing === 'campus') return 'You have a bed already.'
  const name = firstName(c.p)
  if (c.standing.status !== 'ready') {
    c.p.rel = clamp(c.p.rel - 3, 0, 100)
    say(life, 'bad', `You asked ${name} for a place to stay. ${name} looked at the floor and said it was not a good time.`)
    return null
  }
  life.memory.flags[`couch_${c.p.id}`] = life.turn
  sleepAt(life, 'couch', c.p.id)
  c.p.rel = clamp(c.p.rel - 4, 0, 100)
  say(life, 'home', `${name} cleared a shelf for you in the bathroom. The couch is four inches shorter than you are.`)
  return null
}
function couchYear(life: Life) {
  const p = life.people.find(x => x.id === life.place?.who && x.alive)
  if (!p) return outCard(life, 'Folding the blankets', 'The couch is not yours to sleep on anymore. You fold the blankets and put them on the arm.')
  p.rel = clamp(p.rel - 9, 0, 100)
  const name = firstName(p)
  outCard(life, 'Folding the blankets', p.rel >= 45 ? `It has been a year. ${name} has not said anything, and ${name} has started closing the bedroom door.` : `"So," says ${name}, and you both know the rest of the sentence. It has been a year.`)
}
/** A year without an address. The numbers are in rentals.json, the feeling is in the events. */
function homelessYear(life: Life) {
  const need = moveInCost(life, rentals(life)[0])
  const since = life.turn - (life.memory.flags.homeless_since ?? life.turn)
  const gap = Math.max(0, need - life.money.cash)
  const lines = life.place?.size === 'car'
    ? ['You spent the year sleeping in the back seat with a towel in the window.', 'You learned which lots tow and which ones only say they do.', 'Another winter in the car. You know the heater by its sounds.']
    : ['You spent the year in line: for a bed, for a shower, for a phone charger.', 'You had the same bunk eleven weeks running, and it felt like something.', 'Another year of lights out at ten. You still set an alarm.']
  tell(life, 1, 'bad', `${lines[Math.min(since > 0 ? since - 1 : 0, lines.length - 1)]} ${gap > 0 ? `A room takes ${money(need)} to move into. You are ${money(gap)} short.` : !need ? 'The housing program will pay to move you in somewhere.' : `You have the ${money(need)} a room takes to move into.`}`)
}
export function sleep(life: Life, at: 'shelter' | 'car'): string | null {
  if (life.housing !== 'homeless') return 'You have somewhere to sleep.'
  if (at === 'car' && !life.garage.length) return 'You do not have a car to sleep in.'
  if (life.place?.size === at) return 'That is where you sleep now.'
  sleepAt(life, at)
  say(life, 'home', at === 'car' ? `You moved into the ${carName(life.garage[0].modelId)}. It is quieter, and nobody checks a list.` : 'You got a bed at the shelter. It is warm, and somebody snores in every key.')
  return null
}

// ---- Going back ----
/** Whether your parents would have you back. */
export function backStanding(life: Life): Standing {
  const p = closest(life)
  const lost = life.housing === 'homeless' || life.housing === 'couch'
  const n = life.nest ?? makeNest(life)
  const needs: Need[] = [atLeast('Closeness', lost ? N.takeBack - 14 : N.takeBack, p?.rel ?? 0, 0, whole, 'Call home more')]
  if (!lost && n.style !== 'open') needs.push({ label: 'A good reason', need: 'Under 31, or nowhere to go', have: `${life.age} with a place to live`, ok: life.age <= 30, close: false, gap: 0 })
  return judge(needs)
}
export function goHome(life: Life): string | null {
  if (!parentsOf(life).length) return 'That is not an option anymore.'
  const p = closest(life)
  const s = backStanding(life)
  if (s.status !== 'ready') {
    say(life, 'bad', `You asked to move back home. ${Their(p)} was quiet for a while and then said no.`)
    return null
  }
  for (const h of life.homes) if (h.use === 'live') h.use = 'empty'
  life.housing = 'parents'
  fixPlace(life)
  const n = makeNest(life)
  life.nest = n.style === 'open' ? { ...n, asked: 1 } : { ...n, asked: 1, stage: 'notice', due: life.turn + N.backYears }
  say(life, 'home', n.style === 'open' ? `You moved back in with your parents. ${Their(p)} had already made the bed.` : `You moved back in with your parents. "Two years," said ${their(p)}, holding the door.`)
  return null
}
/** Rent went unpaid too long, or the house is gone. Family first, then a room if you can pay for one, then a hard choice. */
export function nowhere(life: Life, title: string, text: string, why?: string) {
  if (parentsOf(life).length && backStanding({ ...life, housing: 'homeless' }).status === 'ready' && life.age <= 45 && !life.love.together) {
    life.housing = 'homeless'
    goHome(life)
    return
  }
  life.housing = 'homeless'
  life.memory.flags.slept_out ??= life.age
  sleepAt(life, 'shelter')
  outCard(life, title, text, why)
}
/** Months until a deadline, for the reminder on the main screen. */
export const mustLeave = (life: Life): number | null => (life.housing === 'parents' && life.nest?.stage === 'notice' ? life.age + Math.max(0, life.nest.due! - life.turn) : null)
