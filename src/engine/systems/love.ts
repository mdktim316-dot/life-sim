// Dating, engagement, weddings, marriage and divorce. Romance is adults only and stays off the page.
import { LOVE, MEET, PEOPLE, PHRASES, cityById, type MeetScene } from '../data'
import { meets } from '../cond'
import { hash, Rng, stream } from '../rng'
import type { Life, Person } from '../types'
import { big, bump, cityCost, clamp, fresh, money, netWorth, parentsOf, regret, round, say, tell, uid, win, news } from '../util'
import { TIERS, article, doing, findWork, firstName, kidsOf, littleOnes, mateOf, meetPerson, payOf, pronounWord, spouseOf, them, traitOf, joinMoney } from './people'
import { fertile, mateBaby } from './kids'
import { addLoan } from './loans'
import { moveOut } from './homes'

const lines = (life: Life, rng: Rng, key: keyof typeof LOVE.lines, name: string) => fresh(life, rng, LOVE.lines[key]).replaceAll('{name}', name)

// ---- Meeting people ----
/** Someone you could run into this year. The same year always has the same people in it. */
function stranger(life: Life, key: string, pick = false, who?: string[]): Person {
  const rng = new Rng(hash(`${life.seed}|${life.turn}|date|${key}`))
  const pronoun: 'she' | 'he' = life.pronoun === 'she' ? 'he' : life.pronoun === 'he' ? 'she' : rng.pick(['she', 'he'] as const)
  const gap = 3 + Math.max(0, life.age - 24) * 0.22
  const age = Math.round(clamp(life.age + rng.range(-gap, gap * 0.9), Math.max(18, life.age * 0.62), 92))
  const trait = rng.pick(who ? LOVE.traits.filter(t => who.includes(t.id)) : LOVE.traits)
  // You mostly meet people whose lives look something like yours
  const pay = life.career.job?.pay ?? 0
  const circle = Math.max(TIERS.indexOf(life.wealth) - 1, pay > 200000 ? 4 : pay > 110000 ? 3 : pay > 60000 ? 2 : pay > 0 ? 1 : 0, life.edu.current?.level === 'professional' ? 3 : 0)
  const tier = TIERS[clamp(circle + rng.int(-1, 1) + (pick ? 1 : 0), 0, TIERS.length - 1)]
  const work = age >= 66 ? null : age < 22 ? null : findWork(life, tier, age, trait.drive, rng)
  const habit = (['saver', 'even', 'spender'] as const)[rng.weighted([0, 1, 2], i => trait.habit[i])]
  const years = Math.max(0, Math.min(age, 65) - 22)
  const saved = round((work?.pay ?? 30000) * years * LOVE.habits[habit].save * rng.range(0.5, 1.4), 100)
  const schooled = TIERS.indexOf(tier) >= 2
  const debt = round(Math.max(0, (schooled ? rng.range(0, 62000) : rng.range(0, 14000)) * clamp(1 - years / 16, 0, 1) + (habit === 'spender' ? rng.range(0, 15000) : 0)), 100)
  const kids = age > 46 ? 'no' : (['yes', 'open', 'no'] as const)[rng.weighted([0, 1, 2], i => trait.kids[i])]
  const used = new Set(life.people.map(firstName).concat(life.first))
  const first = rng.pick(PEOPLE.first[pronoun].filter(n => !used.has(n)))
  return { id: `d${life.turn}${key}`, role: 'partner', name: `${first} ${rng.pick(PEOPLE.last)}`, pronoun, age, rel: 0, alive: true, trait: trait.id, work, own: { saved, debt, habit, kids, bar: rng.int(34, 76) - (pick ? 10 : 0) } }
}
/** Everyone you could ask out this year. */
export function around(life: Life): Person[] {
  if (life.age < LOVE.dating.minAge || mateOf(life)) return []
  const friend = life.people.some(p => p.alive && p.role === 'friend' && p.rel >= 45)
  const keys = [...Array.from({ length: LOVE.dating.around }, (_, i) => `a${i}`), ...(friend ? ['f0'] : []), ...(life.love.matched === life.turn ? ['m0', 'm1', 'm2'] : [])]
  const seen = new Set<string>()
  return keys.map(k => stranger(life, k, k[0] === 'm')).filter(p => !seen.has(firstName(p)) && seen.add(firstName(p)))
}
export const wasAsked = (life: Life, id: string) => life.love.asked.turn === life.turn && life.love.asked.ids.includes(id)
/** Whether they would say yes, and what they look for. Being short of it by a little makes it a coin toss. */
export function appeal(life: Life, p: Person): { status: 'yes' | 'maybe' | 'no'; odds: number; wants: string; have: number; need: number } {
  const key = traitOf(p).likes
  const have = Math.round(life.stats[key])
  const need = p.own!.bar
  const short = need - have
  const odds = short <= 0 ? 1 : clamp(0.75 - short / 24, 0, 1)
  return { status: short <= 0 ? 'yes' : short <= LOVE.dating.close ? 'maybe' : 'no', odds: short > LOVE.dating.close ? 0 : odds, wants: LOVE.likes[key], have, need }
}
export function askOut(life: Life, id: string): string | null {
  const now = mateOf(life)
  if (now) return `You are with ${firstName(now)}.`
  const p = around(life).find(x => x.id === id)
  if (!p) return 'They have moved on.'
  if (wasAsked(life, id)) return `You already asked ${firstName(p)} this year.`
  life.love.asked = { turn: life.turn, ids: [...(life.love.asked.turn === life.turn ? life.love.asked.ids : []), id] }
  const rng = stream(life, `ask-${id}`)
  if (!rng.chance(appeal(life, p).odds)) {
    say(life, 'people', lines(life, rng, 'saidNo', firstName(p)))
    bump(life, 'happiness', -1)
    return null
  }
  life.money.cash -= Math.min(Math.max(0, life.money.cash), LOVE.dating.date)
  startSeeing(life, p, rng)
  return null
}
export function startSeeing(life: Life, p: Person, rng: Rng, how = lines(life, rng, 'firstDate', firstName(p)), rel = rng.int(54, 66)) {
  life.people.push({ ...p, id: uid(life, 'per'), role: 'partner', rel, since: life.age })
  tell(life, 1, 'good', `${how} We are seeing each other now.`)
  news(life, 'dating', { name: firstName(p) })
  bump(life, 'happiness', 5)
}
export function matchmaker(life: Life): string | null {
  const cost = LOVE.dating.matchmaker
  if (life.age < 21) return 'Matchmakers take clients from 21.'
  if (mateOf(life)) return 'You are already seeing someone.'
  if (life.love.matched === life.turn) return 'You have this year\'s introductions already.'
  if (life.money.cash < cost) return `A matchmaker costs ${money(cost)}. You have ${money(life.money.cash)}.`
  life.money.cash -= cost
  life.love.matched = life.turn
  say(life, 'people', `You paid a matchmaker ${money(cost)} and answered ninety questions honestly. Three introductions came back.`)
  return null
}

// ---- Somebody new, in a place that makes sense ----
const sceneKey = (id: string) => `meet_${id}`
export const scenePlace = (s: MeetScene) => MEET.put[s.place] ?? s.place
/** Every way you could meet somebody right now, and have not yet. */
export const scenesOpen = (life: Life, place?: string) => {
  const alone = life.people.some(p => p.role === 'ex' || (p.role === 'spouse' && !p.alive))
  return MEET.scenes.filter(s => (!place || scenePlace(s) === place) && life.memory.seen[sceneKey(s.id)] === undefined && (!s.alone || alone) && meets(life, s.when))
}
export const looksLeft = (life: Life) => MEET.looks - (life.love.out?.turn === life.turn ? life.love.out.n : 0)
const sceneWords = (life: Life, who: Person, text: string) => {
  const [they, them_, their] = who.pronoun === 'she' ? ['she', 'her', 'her'] : who.pronoun === 'he' ? ['he', 'him', 'his'] : ['they', 'them', 'their']
  const friend = life.people.filter(p => p.alive && p.role === 'friend').sort((a, b) => b.rel - a.rel)[0]
  const words: Record<string, string> = { name: who.name, first: firstName(who), friend: friend ? firstName(friend) : 'a friend', employer: life.career.job?.employer ?? 'work', city: cityById(life.city).name, they, them: them_, their }
  return text.replace(/\{(\w+)\}/g, (_, k: string) => { const w = words[k.toLowerCase()]; return k === k.toUpperCase() ? w.toUpperCase() : k[0] === k[0].toUpperCase() ? w[0].toUpperCase() + w.slice(1) : w })
}
/** One of fifty scenes, with somebody in it who fits. Scenes from recent lives wait their turn. */
function meetCard(life: Life, rng: Rng, place?: string): boolean {
  const open = scenesOpen(life, place)
  if (!open.length) return false
  const before = new Set(life.setup.eventsSeen ?? [])
  const fresh_ = open.filter(s => !before.has(sceneKey(s.id)))
  // What is true about you comes first: your school, your work, your kids. Anybody can be in line at the DMV
  const list = fresh_.length ? fresh_ : open
  const scene = rng.weighted(list, s => (s.place === 'city' ? 1 : 2.2))
  life.memory.seen[sceneKey(scene.id)] = life.turn
  const who = stranger(life, `scene-${scene.id}`, false, scene.who)
  const job = who.work ? `${firstName(who)} is ${who.age} and works as ${article(doing(who))}.` : `${firstName(who)} is ${who.age}.`
  life.pending.push({
    id: uid(life, 'p'), kind: 'meet', title: sceneWords(life, who, scene.title), text: `${sceneWords(life, who, scene.text)}\n${job} ${sceneWords(life, who, rng.pick([traitOf(who).line, ...MEET.lines[who.trait]]))}`,
    options: scene.choices.map((c, i) => ({ id: String(i), label: sceneWords(life, who, c.label) })), data: { who: who as unknown as Record<string, unknown>, scene: scene.id },
  })
  return true
}
export function goOut(life: Life, place: string): string | null {
  if (life.age < LOVE.dating.minAge) return 'That can wait until you are 18.'
  if (mateOf(life)) return 'You are already seeing someone.'
  if (looksLeft(life) <= 0) return 'That is enough new people for one year.'
  if (!meetCard(life, stream(life, `out-${place}-${looksLeft(life)}`), place)) return 'You have met everyone there is to meet that way for now.'
  life.love.out = { turn: life.turn, n: MEET.looks - looksLeft(life) + 1 }
  delete life.love.off
  return null
}
export function setDating(life: Life, on: boolean): string | null {
  if (on) delete life.love.off
  else life.love.off = true
  return null
}
/** What you did, and whether it worked. The right thing to say depends on who you are saying it to. */
function resolveMeet(life: Life, who: Person, scene: MeetScene, choice: number, rng: Rng) {
  const c = scene.choices[choice]
  const [a, s] = [MEET.ask, MEET.start]
  if (c.as === 'pass') { say(life, 'choice', sceneWords(life, who, c.text)); return }
  if (c.as === 'friend') {
    meetPerson(life, 'friend', who.pronoun, who.name, who.age, rng.int(s.friend[0], s.friend[1]), { trait: who.trait, ...(who.work !== undefined ? { work: who.work } : {}) })
    say(life, 'people', `${sceneWords(life, who, c.text)} ${firstName(who)} is a friend now.`)
    bump(life, 'happiness', 2)
    return
  }
  const fits = c.likes!.includes(who.trait)
  const look = appeal(life, who)
  const short = Math.max(0, look.need - look.have)
  if (rng.chance(clamp(a.base + (fits ? a.fit : 0) + (short ? -short * a.short : a.match), a.low, a.high))) startSeeing(life, who, rng, sceneWords(life, who, c.text), rng.int(s.range[0], s.range[1]) + (fits ? s.fit : 0))
  else say(life, 'choice', sceneWords(life, who, c.no!))
}

// ---- Getting serious ----
export const yearsWith = (life: Life, p: Person) => life.age - (p.since ?? life.age)
export const yearsMarried = (life: Life, p: Person) => life.age - (p.wed ?? life.age)
/** What somebody would say if you asked right now. */
export function readiness(life: Life, p: Person, step: 'moveIn' | 'propose'): { status: 'yes' | 'maybe' | 'no'; why: string } {
  const s = LOVE.stages
  const name = firstName(p)
  if (step === 'moveIn') return p.rel >= s.moveIn ? { status: 'yes', why: `${name} is ready` } : { status: 'no', why: `Needs closeness of ${s.moveIn}. You are at ${Math.round(p.rel)}` }
  if (yearsWith(life, p) < s.minYears) return { status: 'no', why: 'Give it at least a year' }
  if (p.rel >= s.propose) return { status: 'yes', why: `${name} would say yes` }
  return p.rel >= s.maybe ? { status: 'maybe', why: `Could go either way. ${s.propose} closeness makes it a sure thing. You are at ${Math.round(p.rel)}` } : { status: 'no', why: `Needs closeness of ${s.maybe}. You are at ${Math.round(p.rel)}` }
}
function liveTogether(life: Life) {
  life.love.together = true
  if (['parents', 'roommates', 'couch', 'homeless'].includes(life.housing)) moveOut(life, 'alone')
}
export function moveInWith(life: Life): string | null {
  const p = mateOf(life)
  if (!p || life.love.together) return 'You already live together.'
  if (['campus', 'barracks', 'couch', 'homeless'].includes(life.housing)) return 'Not while you live where you do.'
  const r = readiness(life, p, 'moveIn')
  if (r.status !== 'yes') return `${firstName(p)} is not there yet. ${r.why}.`
  liveTogether(life)
  p.rel = clamp(p.rel + 4, 0, 100)
  tell(life, 1, 'people', lines(life, stream(life, 'movein'), 'together', firstName(p)))
  news(life, 'movedIn', { name: firstName(p) })
  bump(life, 'happiness', 4)
  return null
}
export const ringsFor = (life: Life) => LOVE.rings.filter(r => !r.family || parentsOf(life).some(p => p.rel >= 60))
export function propose(life: Life, ringId: string): string | null {
  const p = mateOf(life)
  const ring = ringsFor(life).find(r => r.id === ringId)
  if (!p || p.role !== 'partner' || !ring) return 'You can\'t do that right now.'
  if (life.money.cash < ring.cost) return `That ring is ${money(ring.cost)}. You have ${money(life.money.cash)}.`
  const flag = `asked_${p.id}`
  if (life.memory.flags[flag] === life.turn) return `You asked ${firstName(p)} this year. Give it time.`
  const r = readiness(life, p, 'propose')
  life.memory.flags[flag] = life.turn
  const rng = stream(life, 'propose')
  if (r.status === 'no' || (r.status === 'maybe' && !rng.chance((p.rel - LOVE.stages.maybe) / (LOVE.stages.propose - LOVE.stages.maybe) * 0.6 + 0.3))) {
    p.rel = clamp(p.rel - (r.status === 'no' ? 9 : 3), 0, 100)
    tell(life, 1, 'bad', `${lines(life, rng, 'no', firstName(p))} You kept the receipt.`)
    bump(life, 'happiness', -6)
    return null
  }
  life.money.cash -= ring.cost
  tell(life, 1, 'good', `${lines(life, rng, 'yes', firstName(p))}${ring.cost ? ` The ring cost ${money(ring.cost)}.` : ring.family ? ' It was your grandmother\'s ring.' : ''}`)
  big(life, { kind: 'wedding', head: 'Engaged', sub: `You and ${firstName(p)}` })
  bump(life, 'happiness', ring.joy)
  engage(life, p, rng)
  return null
}
/** Their parents come into the picture once there is a ring. */
function engage(life: Life, p: Person, rng: Rng) {
  p.role = 'fiance'
  p.rel = clamp(p.rel + 6, 0, 100)
  if (life.people.some(x => x.of === p.id)) return
  const last = p.name.split(' ').slice(1).join(' ')
  for (const [pr, odds] of [['she', 0.92], ['he', 0.8]] as const) {
    const age = p.age + rng.int(22, 36)
    if (age < 88 && rng.chance(odds)) meetPerson(life, 'inlaw', pr, `${rng.pick(PEOPLE.parents[pr])} ${last}`, age, rng.range(38, 64), { of: p.id })
  }
}

export interface WeddingPrice { cost: number; help: number; gifts: number; you: number }
/** The bill, what your family offers, and what the envelopes bring back. */
export function weddingPrice(life: Life, id: string): WeddingPrice {
  const w = LOVE.weddings.find(x => x.id === id)!
  const cost = round(w.cost * (w.local ? cityCost(life.city) : 1), 100) || w.cost
  const [share, cap] = LOVE.wedding.parents[life.wealth]
  const close = parentsOf(life).some(p => p.rel >= LOVE.wedding.close)
  const help = close && w.id !== 'court' ? round(Math.min(cap, cost * share), 100) : 0
  const gifts = round(w.guests * LOVE.wedding.gift, 50)
  return { cost, help, gifts, you: Math.max(0, cost - help) }
}
export function askPrenup(life: Life): string | null {
  const p = mateOf(life)
  if (!p || p.role !== 'fiance') return 'That comes after the ring and before the wedding.'
  if (life.love.prenup) return 'It is already signed.'
  const cost = LOVE.prenup.cost
  if (life.memory.flags.prenup_no === life.turn) return `${firstName(p)} gave you an answer this year.`
  if (life.money.cash < cost) return `Lawyers for both of you cost ${money(cost)}. You have ${money(life.money.cash)}.`
  const name = firstName(p)
  if (p.rel < 60) {
    life.memory.flags.prenup_no = life.turn
    p.rel = clamp(p.rel - 6, 0, 100)
    say(life, 'people', `You brought up a prenup. ${name} asked which part of forever you were unsure about, and would not sign.`)
    return null
  }
  life.money.cash -= cost
  life.love.prenup = true
  const calm = ['driven', 'blunt', 'steady', 'worrier'].includes(p.trait)
  p.rel = clamp(p.rel + (calm ? -2 : LOVE.prenup.hurt), 0, 100)
  say(life, 'people', calm ? `You and ${name} signed a prenup over sandwiches. ${name} had already made a spreadsheet.` : `${name} signed the prenup and was quiet the whole way home.`)
  return null
}
export function wed(life: Life, id: string): string | null {
  const p = mateOf(life)
  const w = LOVE.weddings.find(x => x.id === id)
  if (!p || p.role !== 'fiance' || !w) return 'You need to be engaged first.'
  const price = weddingPrice(life, id)
  if (id !== 'court' && life.money.cash < price.you) return `Your share is ${money(price.you)}. You have ${money(life.money.cash)}.`
  life.money.cash = Math.max(0, life.money.cash - price.you) + price.gifts
  p.role = 'spouse'
  p.wed = life.age
  p.rel = clamp(p.rel + w.rel, 0, 100)
  life.love.weddings++
  if (!['campus', 'barracks'].includes(life.housing)) liveTogether(life)
  else life.love.together = true
  const { saved, debt } = p.own!
  joinMoney(life, p)
  const name = firstName(p)
  const day = { court: `You married ${name} at city hall on a Friday and had lunch after.`, yard: `You married ${name} under string lights in a backyard. Your uncle ran the grill in a tie.`, away: `You married ${name} in front of twenty people and an ocean.`, hall: `You married ${name} in front of ${w.guests} people, and the band knew one song everybody loved.`, grand: `You married ${name} in front of ${w.guests} people. There were fireworks, and somebody's aunt danced until two.` }[w.id]!
  tell(life, 1, 'good', `${day} It cost you ${money(price.you)}${price.help ? `, with ${money(price.help)} from your family` : ''}${price.gifts > 500 ? `, and the envelopes held ${money(price.gifts)}` : ''}.`)
  big(life, { kind: 'wedding', head: `You and ${name}`, sub: w.name })
  if (saved > 500 || debt > 500) say(life, 'money', `We put our money together. ${name} brought ${money(saved)} in savings${debt > 500 ? ` and ${money(debt)} in debt` : ''}.`)
  bump(life, 'happiness', w.joy)
  bump(life, 'stress', w.guests > 60 ? 4 : 0)
  for (const x of life.people) if (x.alive && x !== p && x.role !== 'ex') x.rel = clamp(x.rel + (w.guests >= 40 ? 3 : w.id === 'away' ? -1 : 0), 0, 100)
  win(life, `Married ${name} at ${life.age}`, 58)
  return null
}

// ---- Endings ----
export function breakUp(life: Life, theirs = false): string | null {
  const p = mateOf(life)
  if (!p || p.role === 'spouse') return p ? 'You are married. That takes a divorce.' : 'You are not seeing anyone.'
  const rng = stream(life, 'breakup')
  tell(life, 1, theirs ? 'bad' : 'people', lines(life, rng, theirs ? 'drift' : 'you', firstName(p)))
  news(life, theirs ? 'dumped' : 'ended', { name: firstName(p) })
  bump(life, 'happiness', theirs ? (p.role === 'fiance' ? -12 : -8) : -5)
  part(life, p)
  return null
}
/** They stop being yours. A long history or a shared kid means you still know each other. */
function part(life: Life, p: Person) {
  const stay = p.role === 'spouse' || kidsOf(life).some(k => k.kid?.other === p.id)
  life.people = life.people.filter(x => !(x.of === p.id && x.role === 'inlaw') && (stay || x !== p))
  if (stay) {
    p.role = 'ex'
    p.rel = clamp(p.rel * 0.6 + 6, 0, 100)
  }
  Object.assign(life.love, { together: false, prenup: false, start: 0, brought: 0, hopes: 'no' })
}
export interface Split { built: number; theirs: number; share: number; fee: number; alimony: number; years: number }
/** Who leaves with what. Built is everything that grew while you were married. */
export function splitFor(life: Life, wayId: string, swing = 0): Split {
  const p = spouseOf(life)!
  const way = LOVE.divorce.ways.find(w => w.id === wayId)!
  const { love } = life
  const built = Math.max(0, netWorth(life) - love.start - love.brought)
  const [mine, other] = [life.career.job?.pay ?? 0, payOf(p)]
  const earned = mine + other > 0 ? other / (mine + other) : 0.5
  const share = clamp((love.prenup ? earned : way.share) + (love.prenup ? 0 : swing), 0, 1)
  const debt = life.money.loans.filter(l => l.whose === p.id).reduce((a, l) => a + l.balance, 0)
  const theirs = Math.round(Math.max(0, Math.max(0, love.brought) + built * share + debt))
  const a = LOVE.alimony
  const wedYears = yearsMarried(life, p)
  const [hi, lo] = [Math.max(mine, other), Math.min(mine, other)]
  const alimony = !love.prenup && wedYears >= a.years && hi > lo * a.gap ? Math.round((hi - lo) * a.share) * (mine > other ? 1 : -1) : 0
  return { built, theirs, share, fee: way.cost, alimony, years: Math.max(1, Math.round(wedYears * a.length)) }
}
/** Hands over money from wherever it is. Moving it in a divorce is not taxed. */
function handOver(life: Life, amount: number, name: string) {
  const m = life.money
  let left = amount
  const cash = Math.min(Math.max(0, m.cash - 1000), left)
  m.cash -= cash
  left -= cash
  if (left > 1 && m.brokerage > 0) {
    const n = Math.min(m.brokerage, left)
    m.basis -= m.basis * (n / m.brokerage)
    m.brokerage -= n
    left -= n
  }
  for (const key of ['k401', 'roth'] as const) {
    const n = Math.min(m[key], Math.max(0, left))
    if (key === 'roth' && m.roth > 0) m.rothBasis -= m.rothBasis * (n / m.roth)
    m[key] -= n
    left -= n
  }
  if (left > 500) {
    addLoan(life, 'personal', `Settlement with ${name}`, left, 0.05, 120)
    say(life, 'money', `Most of it was tied up, so ${money(left)} became a ten-year settlement.`)
  }
}
export function divorce(life: Life, wayId: string, custody: 'mine' | 'half' | 'theirs', theirs = false): string | null {
  const p = spouseOf(life)
  const way = LOVE.divorce.ways.find(w => w.id === wayId)
  if (!p || !way) return 'You are not married.'
  const rng = stream(life, 'divorce')
  const name = firstName(p)
  const kids = littleOnes(life).filter(k => k.kid)
  const swing = way.swing ? (rng.chance(0.5) ? -way.swing : way.swing) : 0
  const s = splitFor(life, wayId, swing)
  life.money.loans = life.money.loans.filter(l => l.whose !== p.id)
  handOver(life, s.theirs + s.fee, name)
  // Asking for most of the time takes being close to them. Otherwise it comes out even
  const bond = kids.length ? kids.reduce((a, k) => a + k.rel, 0) / kids.length : 0
  const got = custody === 'mine' && bond < LOVE.custody.close ? 'half' : custody
  for (const k of kids) {
    k.kid!.custody = k.kid!.other === p.id ? got : 'full'
    k.kid!.split = life.turn
    k.rel = clamp(k.rel + way.kids + (got === 'theirs' ? -5 : 0), 0, 100)
    k.kid!.stats.happiness = clamp(k.kid!.stats.happiness - 12, 0, 100)
  }
  const years = yearsMarried(life, p)
  tell(life, 1, 'bad', `You and ${name} divorced after ${years < 1 ? 'less than a year' : `${years} year${years === 1 ? '' : 's'}`}. ${name} left with ${money(s.theirs)}, and the lawyers cost ${money(s.fee)}.${way.swing ? (swing > 0 ? ' The judge did not see it your way.' : ' The judge saw it your way.') : ''}`)
  news(life, 'divorced', { name })
  if (kids.length) say(life, 'people', got === 'mine' ? 'The kids live with you most of the time.' : got === 'half' ? `The kids split their weeks down the middle.${custody === 'mine' ? ' You asked for more, and the court wanted to see you closer to them first.' : ''}` : `The kids live with ${name}. You get every other weekend and Wednesdays.`)
  if (s.alimony) {
    life.love.alimony = { yearly: s.alimony, until: life.age + s.years }
    say(life, 'money', s.alimony > 0 ? `You owe ${name} ${money(s.alimony)} a year for ${s.years} years.` : `${name} owes you ${money(-s.alimony)} a year for ${s.years} years.`)
  }
  p.rel = clamp(p.rel + way.rel, 0, 100)
  bump(life, 'happiness', theirs ? -13 : -8)
  bump(life, 'stress', way.stress)
  regret(life, `The marriage to ${name}`, Math.min(44, 20 + years))
  part(life, p)
  return null
}

// ---- The year ----
export function setHopes(life: Life, value: Life['love']['hopes']): string | null {
  const p = mateOf(life)
  if (!p?.own || !life.love.together) return 'That is a conversation for two people who live together.'
  const name = firstName(p)
  if (value === 'yes' && p.own.kids === 'no') {
    p.rel = clamp(p.rel - 4, 0, 100)
    say(life, 'people', fresh(life, stream(life, 'kidsno'), PHRASES.kidsNo).replaceAll('{name}', name))
    return null
  }
  if (value !== life.love.hopes) say(life, 'people', value === 'yes' ? `You and ${name} decided to try for a baby.` : value === 'open' ? `You and ${name} agreed to let it happen if it happens.` : `You told ${name} you wanted to wait on kids.`)
  life.love.hopes = value
  return null
}
export function loveYear(life: Life) {
  const { love } = life
  const p = mateOf(life)
  if (love.alimony && life.age > love.alimony.until) {
    say(life, 'money', love.alimony.yearly > 0 ? 'You sent the last alimony check.' : 'The last alimony check came.')
    love.alimony = null
  }
  if (life.age < LOVE.dating.minAge) return
  const rng = stream(life, 'love')
  if (!p) {
    // Once or twice in a life somebody just turns up. After that, or if you said not now, you go and find them
    const { auto } = MEET
    const flags = life.memory.flags
    if (love.off || life.age > auto.last || life.pending.length || (flags.met_n ?? 0) >= auto.most || life.turn - (flags.met_at ?? -99) < auto.gap) return
    const odds = auto.odds.reduce((v, [from, share]) => (life.age >= from ? share : v), 0)
    if (!rng.chance(odds) || !meetCard(life, rng)) return
    flags.met_n = (flags.met_n ?? 0) + 1
    flags.met_at = life.turn
    return
  }
  const name = firstName(p)
  const flags = life.memory.flags
  const s = LOVE.stages
  const talk = (key: keyof typeof LOVE.cards) => fresh(life, rng, LOVE.cards[key]).replaceAll('{name}', name).replaceAll('{years}', String(yearsWith(life, p)))
  if (p.role !== 'spouse' && p.rel < 22) {
    breakUp(life, true)
    return
  }
  if (p.role === 'spouse' && p.rel < s.leave) {
    const kids = littleOnes(life).some(k => k.kid?.other === p.id)
    life.pending.push({
      id: uid(life, 'p'), kind: 'split', title: `${name} wants a divorce`, text: talk('split'),
      options: LOVE.divorce.ways.map(w => ({ id: w.id, label: w.name, detail: `${w.detail}. Lawyers ${money(w.cost)}` })), data: { kids },
    })
    return
  }
  const gap = (key: string, years: number) => life.turn - (flags[key] ?? -99) >= years
  if (p.role === 'spouse' && p.rel < s.warn && gap('love_warn', 4)) {
    flags.love_warn = life.turn
    life.pending.push({
      id: uid(life, 'p'), kind: 'warn', title: `${name} is worried about you two`, text: talk('warn'),
      options: [{ id: 'go', label: 'Go to counseling', detail: money(2400), ...(life.money.cash < 2400 ? { disabled: 'You need $2,400' } : {}) }, { id: 'promise', label: 'Clear your Friday nights for them' }, { id: 'fine', label: 'Say you are both just tired' }],
    })
    return
  }
  if (p.role === 'partner' && p.rel >= 60 && yearsWith(life, p) >= 2 && gap('love_commit', 3) && !life.pending.length) {
    flags.love_commit = life.turn
    // Sometimes the question goes the other way
    if (p.rel >= 74 && rng.chance(0.55)) life.pending.push({
      id: uid(life, 'p'), kind: 'commit', title: `${name} has a question`, text: talk('asked'),
      options: [{ id: 'yes', label: 'Say yes' }, { id: 'later', label: 'Say not yet' }],
    })
    else life.pending.push({
      id: uid(life, 'p'), kind: 'commit', title: `${name} wants to know where this is going`, text: talk('where'),
      options: [{ id: 'marry', label: `Propose to ${name}`, detail: 'No ring, right there in the car' }, ...(love.together || ['campus', 'barracks', 'couch', 'homeless'].includes(life.housing) ? [] : [{ id: 'move', label: 'Ask to move in together' }]), { id: 'later', label: 'Say you need more time' }, { id: 'end', label: 'Be honest that it is not going there' }],
    })
    return
  }
  if (love.together && p.own?.kids === 'yes' && love.hopes === 'no' && !kidsOf(life).length && fertile(life, p) && p.age >= 27 && gap('love_kids', 4) && !life.pending.length) {
    flags.love_kids = life.turn
    life.pending.push({
      id: uid(life, 'p'), kind: 'kids', title: `${name} wants to talk about kids`, text: talk('kids'),
      options: [{ id: 'yes', label: 'Say you want that too' }, { id: 'open', label: 'Say you would not mind if it happened' }, { id: 'wait', label: 'Say not yet' }, { id: 'no', label: 'Say you do not want kids' }],
    })
    return
  }
  if (love.together && love.hopes !== 'no') mateBaby(life, p, rng)
}

export function resolveLove(life: Life, kind: string, option: string, data: Record<string, unknown>) {
  const p = mateOf(life)
  const rng = stream(life, `love-${kind}`)
  if (kind === 'meet') {
    const who = data.who as Person
    const scene = MEET.scenes.find(x => x.id === data.scene)
    if (scene) resolveMeet(life, who, scene, Number(option), rng)
    else if (option === 'ask') startSeeing(life, who, rng)
    else say(life, 'choice', `You told ${firstName(who)} it was nice to meet ${them(who)[1]}, and meant it.`)
    return
  }
  if (!p) return
  const name = firstName(p)
  const close = (by: number) => { p.rel = clamp(p.rel + by, 0, 100) }
  if (kind === 'split') {
    divorce(life, option, 'half', true)
    return
  }
  if (kind === 'warn') {
    if (option === 'go') {
      life.money.cash -= 2400
      close(20)
      say(life, 'choice', `You and ${name} went every Thursday for a year. The first month was mostly silence. The last one was mostly not.`)
    } else if (option === 'promise') {
      close(9)
      bump(life, 'stress', 2)
      say(life, 'choice', `You blocked off Friday nights. ${name} noticed the ones you kept.`)
    } else {
      close(-5)
      say(life, 'choice', `You said you were both just tired. ${name} looked at you for a second and turned off the lamp.`)
    }
    return
  }
  if (kind === 'kids') {
    if (option === 'yes' || option === 'open') {
      life.love.hopes = option
      close(option === 'yes' ? 9 : 3)
      say(life, 'choice', option === 'yes' ? `You told ${name} you wanted that too. You missed your exit.` : `You told ${name} you would not mind if it happened. That was enough for now.`)
    } else {
      close(option === 'no' ? -15 : -3)
      say(life, 'choice', option === 'no' ? `You told ${name} you do not want kids. ${name} said thank you for being honest, and did not say much else.` : `You told ${name} not yet. ${name} nodded and turned up the radio.`)
    }
    return
  }
  // Where is this going?
  if (option === 'yes' || option === 'marry') {
    tell(life, 1, 'good', option === 'yes' ? `${name} asked you to marry ${them(p)[1]}, and you said yes. The note cards are in a drawer now.` : `You proposed to ${name} at a red light. The car behind you honked, and ${name} said yes.`)
    big(life, { kind: 'wedding', head: 'Engaged', sub: `You and ${name}` })
    bump(life, 'happiness', 6)
    engage(life, p, rng)
  } else if (option === 'move') {
    liveTogether(life)
    close(5)
    tell(life, 1, 'people', lines(life, rng, 'together', name))
    news(life, 'movedIn', { name })
    bump(life, 'happiness', 4)
  } else if (option === 'later') {
    close(-8)
    say(life, 'choice', `You told ${name} you needed more time. ${name} said okay in a voice that was not okay.`)
  } else breakUp(life)
}
/** What death does to a marriage: the insurance pays, and half the bed is empty. */
export function widowed(life: Life, p: Person) {
  const pay = Math.round((p.was?.pay ?? payOf(p)) * LOVE.widow.insurance)
  if (p.role === 'spouse') {
    bump(life, 'happiness', -14)
    bump(life, 'stress', 10)
    if (pay > 0) {
      life.money.cash += pay
      tell(life, 4, 'money', `${firstName(p)}'s life insurance paid ${money(pay)}. You did not open the envelope for a week.`)
    }
    for (const l of life.money.loans) if (l.whose === p.id) delete l.whose
  }
  Object.assign(life.love, { together: false, prenup: false, start: 0, brought: 0, hopes: 'no' })
}
export const mateWord = (p: Person) => pronounWord(p, p.role === 'spouse' ? 'wife' : p.role === 'fiance' ? 'fiancée' : 'girlfriend', p.role === 'spouse' ? 'husband' : p.role === 'fiance' ? 'fiancé' : 'boyfriend', p.role === 'spouse' ? 'spouse' : 'partner')
